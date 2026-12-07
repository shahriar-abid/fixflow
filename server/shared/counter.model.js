const mongoose = require('mongoose');

// running numbers for codes like FX-1047, one document per name
const counterSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

// $inc adds 1 inside MongoDB, so two requests at the same moment
// cannot get the same number. upsert creates the counter on first use.
async function nextNumber(name) {
  const counter = await Counter.findOneAndUpdate(
    { name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return counter.seq;
}

module.exports = { Counter, nextNumber };
