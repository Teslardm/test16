import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || '';

if (!MONGODB_URI) {
  console.error('⚠️  MONGODB_URI environment variable is not defined');
}

let isConnected = false;

export async function connectToDatabase() {
  if (!MONGODB_URI) {
    console.error('❌ Cannot connect to MongoDB: MONGODB_URI not set');
    console.log('📝 Please check your Replit Secrets and ensure MONGODB_URI is set correctly');
    return false;
  }

  if (isConnected) {
    return true;
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 10000,
    });
    isConnected = true;
    console.log('✅ Connected to MongoDB');
    return true;
  } catch (error: any) {
    console.error('❌ MongoDB connection error:', error.message);
    
    if (error.message.includes('ENOTFOUND') || error.message.includes('querySrv')) {
      console.error('📝 MongoDB connection failed: Invalid MongoDB URI or network issue');
      console.error('   Please verify your MongoDB Atlas cluster is:');
      console.error('   1. Created and running');
      console.error('   2. Network access is configured (IP whitelist includes 0.0.0.0/0 for Replit)');
      console.error('   3. Connection string is correct and includes username/password');
      console.error('   Example format: mongodb+srv://username:password@cluster.mongodb.net/dbname');
    }
    
    return false;
  }
}

export { mongoose };
