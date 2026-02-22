import mongoose from 'mongoose';
import { UserModel } from '../db/models';

const LEGACY_DB_URI = process.env.LEGACY_MONGODB_URI!;
const LEGACY_DB_NAME = 'solkahbot';
const LEGACY_COLLECTION_NAME = 'vxuser';

interface LegacyUser {
  _id: mongoose.Types.ObjectId;
  id: number;
}

async function fixTimestamps() {
  console.log('🔧 Timestamp Fix Tool\n');
  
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
    
    // Get all legacy users with their ObjectIds
    const legacyUserSchema = new mongoose.Schema({
      id: Number
    }, { collection: LEGACY_COLLECTION_NAME });
    
    const LegacyUserModel = legacyConn.model<LegacyUser>('LegacyUser', legacyUserSchema);
    
    console.log('📥 Fetching legacy users with timestamps...');
    const legacyUsers = await LegacyUserModel.find({}).lean();
    console.log(`✅ Found ${legacyUsers.length} legacy users\n`);
    
    // Create a map of chatId -> registeredAt
    console.log('🗺️  Creating timestamp map...');
    const timestampMap = new Map<number, Date>();
    
    for (const user of legacyUsers) {
      const timestamp = user._id.getTimestamp();
      timestampMap.set(user.id, timestamp);
    }
    
    console.log(`✅ Created map with ${timestampMap.size} timestamps\n`);
    
    // Update users in batches
    console.log('📝 Updating user timestamps...');
    const BATCH_SIZE = 500;
    let updated = 0;
    
    const chatIds = Array.from(timestampMap.keys());
    
    for (let i = 0; i < chatIds.length; i += BATCH_SIZE) {
      const batch = chatIds.slice(i, i + BATCH_SIZE);
      const batchNum = Math.floor(i / BATCH_SIZE) + 1;
      const totalBatches = Math.ceil(chatIds.length / BATCH_SIZE);
      
      console.log(`📦 Processing batch ${batchNum}/${totalBatches}...`);
      
      // Build bulk operations
      const bulkOps = batch.map(chatId => ({
        updateOne: {
          filter: { chatId },
          update: { $set: { registeredAt: timestampMap.get(chatId) } }
        }
      }));
      
      const result = await UserModel.bulkWrite(bulkOps);
      updated += result.modifiedCount;
      
      console.log(`✅ Updated ${result.modifiedCount} users (${updated} total)\n`);
    }
    
    console.log('📊 TIMESTAMP FIX COMPLETE');
    console.log('========================');
    console.log(`Total users updated: ${updated}`);
    
    await legacyConn.close();
    await mongoose.connection.close();
    
    console.log('\n✅ Fix completed successfully');
    process.exit(0);
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

fixTimestamps();
