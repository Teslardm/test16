import mongoose from 'mongoose';
import { UserModel } from '../db/models';

const LEGACY_DB_URI = process.env.LEGACY_MONGODB_URI!;
const LEGACY_DB_NAME = 'solkahbot';
const LEGACY_COLLECTION_NAME = 'vxuser';

interface LegacyUser {
  _id: mongoose.Types.ObjectId;
  id: number;
}

async function fastImport() {
  console.log('🚀 Fast Import Tool - Optimized for bulk operations\n');
  
  if (!LEGACY_DB_URI) {
    console.error('❌ LEGACY_MONGODB_URI not set');
    process.exit(1);
  }

  try {
    // Connect to current database
    console.log('🔌 Connecting to current database...');
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('✅ Connected\n');
    
    // Connect to legacy database
    console.log('🔌 Connecting to legacy database...');
    const legacyConn = await mongoose.createConnection(LEGACY_DB_URI, {
      dbName: LEGACY_DB_NAME
    }).asPromise();
    console.log('✅ Connected\n');
    
    // Get all legacy users
    const legacyUserSchema = new mongoose.Schema({
      id: Number
    }, { collection: LEGACY_COLLECTION_NAME });
    
    const LegacyUserModel = legacyConn.model<LegacyUser>('LegacyUser', legacyUserSchema);
    
    console.log('📥 Fetching all legacy users...');
    const legacyUsers = await LegacyUserModel.find({}).lean();
    console.log(`✅ Found ${legacyUsers.length} legacy users\n`);
    
    // Get existing chatIds to skip them
    console.log('🔍 Checking existing users...');
    const existingUsers = await UserModel.find({}, { chatId: 1 }).lean();
    const existingChatIds = new Set(existingUsers.map(u => u.chatId));
    console.log(`✅ Found ${existingChatIds.size} existing users\n`);
    
    // Filter out existing users
    const newUsers = legacyUsers.filter(u => !existingChatIds.has(u.id));
    console.log(`📝 ${newUsers.length} new users to import\n`);
    
    if (newUsers.length === 0) {
      console.log('✅ All users already imported!');
      await legacyConn.close();
      await mongoose.connection.close();
      process.exit(0);
    }
    
    // Bulk insert in batches
    const BATCH_SIZE = 500;
    let imported = 0;
    
    for (let i = 0; i < newUsers.length; i += BATCH_SIZE) {
      const batch = newUsers.slice(i, i + BATCH_SIZE);
      const batchNum = Math.floor(i / BATCH_SIZE) + 1;
      const totalBatches = Math.ceil(newUsers.length / BATCH_SIZE);
      
      console.log(`📦 Processing batch ${batchNum}/${totalBatches} (${batch.length} users)...`);
      
      const usersToInsert = batch.map(legacyUser => {
        // Extract timestamp from MongoDB ObjectId (first 4 bytes are Unix timestamp)
        const registeredAt = legacyUser._id.getTimestamp();
        
        return {
          chatId: legacyUser.id,
          step: 0,
          onboardingPhase: 0,
          registeredAt,
          captureAccount: null,
          captureDeposit: null,
          hasCompletedOnboarding: false
        };
      });
      
      try {
        await UserModel.insertMany(usersToInsert, { ordered: false });
        imported += batch.length;
        console.log(`✅ Batch ${batchNum} complete (${imported}/${newUsers.length})\n`);
      } catch (error: any) {
        // Count successful inserts even if some failed
        if (error.writeErrors) {
          const successful = batch.length - error.writeErrors.length;
          imported += successful;
          console.log(`⚠️  Batch ${batchNum}: ${successful} imported, ${error.writeErrors.length} duplicates\n`);
        } else {
          console.error(`❌ Batch ${batchNum} error:`, error.message);
        }
      }
    }
    
    console.log('\n📊 IMPORT COMPLETE');
    console.log('==================');
    console.log(`Imported: ${imported} users`);
    console.log(`Total in database: ${existingChatIds.size + imported}`);
    console.log(`Progress: ${(((existingChatIds.size + imported) / legacyUsers.length) * 100).toFixed(1)}%`);
    
    await legacyConn.close();
    await mongoose.connection.close();
    
    console.log('\n✅ Migration completed successfully');
    process.exit(0);
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

fastImport();
