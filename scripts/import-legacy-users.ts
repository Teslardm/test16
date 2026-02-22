import mongoose from 'mongoose';
import { UserModel } from '../db/models';
import { bot } from '../bot/telegram';
import { WELCOME_MESSAGES } from '../prompts/messages';

const LEGACY_DB_URI = process.env.LEGACY_MONGODB_URI!;
const LEGACY_DB_NAME = 'solkahbot';
const LEGACY_COLLECTION_NAME = 'vxuser';

// Throttle settings to respect Telegram rate limits
const MESSAGES_PER_MINUTE = 20;
const MESSAGE_DELAY = (60 * 1000) / MESSAGES_PER_MINUTE; // ~3 seconds per message

interface LegacyUser {
  _id: mongoose.Types.ObjectId;
  id: number; // Telegram chatId
}

interface MigrationStats {
  total: number;
  imported: number;
  skipped: number;
  messagesSuccess: number;
  messagesFailed: number;
  failedChatIds: number[];
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function sendWelcomeMessage(chatId: number): Promise<boolean> {
  try {
    // Get user's first name if possible
    let firstName = 'champion';
    try {
      const chat = await bot.telegram.getChat(chatId);
      firstName = (chat as any).first_name || 'champion';
    } catch {
      // If we can't get the name, use default
    }
    
    const welcomeText = WELCOME_MESSAGES.join_request(firstName);
    await bot.telegram.sendMessage(chatId, welcomeText, {
      parse_mode: 'HTML'
    });
    console.log(`✅ Welcome message sent to ${chatId}`);
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to send welcome to ${chatId}:`, error.message);
    return false;
  }
}

async function sendThrottledWelcomes(chatIds: number[]): Promise<{ success: number; failed: number; failedIds: number[] }> {
  console.log(`\n📤 Sending welcome messages to ${chatIds.length} users (throttled at ${MESSAGES_PER_MINUTE}/min)...`);
  
  let success = 0;
  let failed = 0;
  const failedIds: number[] = [];
  
  for (let i = 0; i < chatIds.length; i++) {
    const chatId = chatIds[i];
    console.log(`[${i + 1}/${chatIds.length}] Sending to ${chatId}...`);
    
    const sent = await sendWelcomeMessage(chatId);
    
    if (sent) {
      success++;
    } else {
      failed++;
      failedIds.push(chatId);
    }
    
    // Wait before next message (except for last one)
    if (i < chatIds.length - 1) {
      await sleep(MESSAGE_DELAY);
    }
  }
  
  return { success, failed, failedIds };
}

async function importLegacyUsers(dryRun: boolean = false, skipMessages: boolean = false): Promise<MigrationStats> {
  const stats: MigrationStats = {
    total: 0,
    imported: 0,
    skipped: 0,
    messagesSuccess: 0,
    messagesFailed: 0,
    failedChatIds: []
  };

  console.log('🔌 Connecting to legacy database...');
  
  // Create separate connection for legacy DB
  const legacyConn = await mongoose.createConnection(LEGACY_DB_URI, {
    dbName: LEGACY_DB_NAME
  }).asPromise();
  
  console.log('✅ Connected to legacy database');
  
  // Define legacy schema
  const legacyUserSchema = new mongoose.Schema({
    id: Number
  }, { collection: LEGACY_COLLECTION_NAME });
  
  const LegacyUserModel = legacyConn.model<LegacyUser>('LegacyUser', legacyUserSchema);
  
  // Fetch all legacy users
  console.log(`📥 Fetching users from ${LEGACY_COLLECTION_NAME}...`);
  const legacyUsers = await LegacyUserModel.find({}).lean();
  stats.total = legacyUsers.length;
  
  console.log(`📊 Found ${stats.total} users in legacy database`);
  
  if (dryRun) {
    console.log('\n🔍 DRY RUN MODE - No changes will be made');
    console.log(`Would import ${stats.total} users`);
    
    // Sample users
    const sample = legacyUsers.slice(0, 5);
    console.log('\nSample users:');
    sample.forEach(user => {
      console.log(`  - ChatId: ${user.id}`);
    });
    
    // Estimate time if sending messages
    if (!skipMessages) {
      const estimatedMinutes = Math.ceil(stats.total / MESSAGES_PER_MINUTE);
      const estimatedHours = Math.floor(estimatedMinutes / 60);
      const remainingMinutes = estimatedMinutes % 60;
      console.log(`\n⏱️  Estimated time to send welcome messages: ${estimatedHours}h ${remainingMinutes}m`);
      console.log(`   Tip: Use --skip-messages flag to import without sending welcomes`);
    }
    
    await legacyConn.close();
    return stats;
  }
  
  // Import users in batches for better performance
  console.log('\n📝 Importing users to current database...');
  const BATCH_SIZE = 100;
  const importedChatIds: number[] = [];
  const failedImports: number[] = [];
  
  for (let i = 0; i < legacyUsers.length; i += BATCH_SIZE) {
    const batch = legacyUsers.slice(i, i + BATCH_SIZE);
    console.log(`\nProcessing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(legacyUsers.length / BATCH_SIZE)}...`);
    
    for (const legacyUser of batch) {
      const chatId = legacyUser.id;
      
      try {
        // Extract timestamp from MongoDB ObjectId (preserves original registration date)
        const registeredAt = legacyUser._id.getTimestamp();
        
        // Use upsert with $setOnInsert to avoid overwriting existing users
        const result = await UserModel.updateOne(
          { chatId },
          {
            $setOnInsert: {
              chatId,
              step: 0,
              onboardingPhase: 0,
              registeredAt,
              captureAccount: null,
              captureDeposit: null,
              hasCompletedOnboarding: false
            }
          },
          { upsert: true }
        );
        
        if (result.upsertedCount > 0) {
          console.log(`✅ Imported user ${chatId}`);
          stats.imported++;
          importedChatIds.push(chatId);
        } else {
          console.log(`⏭️  User ${chatId} already exists - skipping`);
          stats.skipped++;
        }
        
      } catch (error: any) {
        console.error(`❌ Failed to import user ${chatId}:`, error.message);
        failedImports.push(chatId);
      }
    }
  }
  
  console.log(`\n✅ Import complete: ${stats.imported} imported, ${stats.skipped} skipped`);
  
  if (failedImports.length > 0) {
    console.log(`\n⚠️  Failed to import ${failedImports.length} users:`);
    failedImports.slice(0, 10).forEach(id => console.log(`  - ${id}`));
    if (failedImports.length > 10) {
      console.log(`  ... and ${failedImports.length - 10} more`);
    }
  }
  
  // Send welcome messages to newly imported users (unless skipped)
  if (!skipMessages && importedChatIds.length > 0) {
    console.log(`\n⚠️  IMPORTANT: This will send ${importedChatIds.length} welcome messages`);
    console.log(`   Estimated time: ~${Math.ceil(importedChatIds.length / MESSAGES_PER_MINUTE)} minutes`);
    console.log(`   Starting in 5 seconds... (Press Ctrl+C to cancel)`);
    
    await sleep(5000);
    
    const welcomeResults = await sendThrottledWelcomes(importedChatIds);
    stats.messagesSuccess = welcomeResults.success;
    stats.messagesFailed = welcomeResults.failed;
    stats.failedChatIds = welcomeResults.failedIds;
    
    // Mark users who successfully received welcome message
    if (welcomeResults.success > 0) {
      console.log(`\n📝 Updating user records for successful deliveries...`);
      const successfulIds = importedChatIds.filter(id => !welcomeResults.failedIds.includes(id));
      await UserModel.updateMany(
        { chatId: { $in: successfulIds } },
        { $set: { step: 1 } }
      );
      console.log(`✅ Updated ${successfulIds.length} users to step 1`);
    }
  } else if (skipMessages) {
    console.log(`\n⏭️  Skipping welcome messages (--skip-messages flag)`);
    console.log(`   Use Mass DM feature in admin panel to send welcomes later`);
  }
  
  await legacyConn.close();
  return stats;
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const skipMessages = args.includes('--skip-messages');
  
  console.log('🚀 Legacy User Import Tool');
  console.log('========================\n');
  
  if (!LEGACY_DB_URI) {
    console.error('❌ LEGACY_MONGODB_URI environment variable not set');
    process.exit(1);
  }
  
  try {
    // Connect to current database
    console.log('🔌 Connecting to current database...');
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('✅ Connected to current database\n');
    
    const stats = await importLegacyUsers(dryRun, skipMessages);
    
    console.log('\n📊 MIGRATION SUMMARY');
    console.log('===================');
    console.log(`Total legacy users: ${stats.total}`);
    console.log(`Imported: ${stats.imported}`);
    console.log(`Skipped (already exist): ${stats.skipped}`);
    
    if (!dryRun && !skipMessages && stats.imported > 0) {
      console.log(`\nWelcome messages sent: ${stats.messagesSuccess}`);
      console.log(`Welcome messages failed: ${stats.messagesFailed}`);
      
      if (stats.failedChatIds.length > 0) {
        console.log(`\n⚠️  Failed chat IDs (${stats.failedChatIds.length}):`);
        stats.failedChatIds.slice(0, 20).forEach(id => console.log(`  - ${id}`));
        if (stats.failedChatIds.length > 20) {
          console.log(`  ... and ${stats.failedChatIds.length - 20} more`);
        }
      }
    }
    
    await mongoose.connection.close();
    console.log('\n✅ Migration completed successfully');
    process.exit(0);
    
  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

main();
