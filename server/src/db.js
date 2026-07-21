const mongoose = require('mongoose');

let memoryServer = null;

async function connectDb() {
  const uri = process.env.MONGODB_URI;

  if (uri) {
    await mongoose.connect(uri);
    console.log('MongoDB connected:', uri);
    return;
  }

  // Local/dev fallback when a real MongoDB is not available.
  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const memoryUri = memoryServer.getUri('shortform');
  await mongoose.connect(memoryUri);
  console.log('MongoDB Memory Server connected');
}

async function disconnectDb() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDb, disconnectDb };
