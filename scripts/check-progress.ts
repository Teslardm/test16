import mongoose from 'mongoose';
import { UserModel } from '../db/models';

async function checkProgress() {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('✅ Connected to database\n');
    
    const totalUsers = await UserModel.countDocuments();
    const usersAtStep0 = await UserModel.countDocuments({ step: 0 });
    
    const LEGACY_USER_COUNT = 6499;
    const progressPercent = Math.min(100, ((totalUsers / LEGACY_USER_COUNT) * 100));
    const remaining = Math.max(0, LEGACY_USER_COUNT - totalUsers);
    
    console.log('📊 MIGRATION PROGRESS');
    console.log('====================');
    console.log(`Total users in database: ${totalUsers}`);
    console.log(`Users at step 0 (imported): ${usersAtStep0}`);
    console.log(`Progress: ${progressPercent.toFixed(1)}%`);
    console.log(`Remaining to import: ${remaining} users`);
    
    if (totalUsers > LEGACY_USER_COUNT) {
      const newSignups = totalUsers - LEGACY_USER_COUNT;
      console.log(`\n✨ Plus ${newSignups} new signups since migration!`);
    }
    
    await mongoose.connection.close();
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkProgress();
