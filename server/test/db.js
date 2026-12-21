// an in-memory MongoDB for the tests, so they never touch Atlas
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

let replSet;

// a replica set, because dispatch and the work log use transactions
async function startDb() {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
}

async function stopDb() {
  await mongoose.disconnect();
  await replSet.stop();
}

// empty every collection between tests
async function clearDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

module.exports = { startDb, stopDb, clearDb };
