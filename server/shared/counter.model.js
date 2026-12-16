const mongoose = require('mongoose');

// Gives out running numbers: 1, 2, 3 ...
// Used for readable codes like "FX-1047" (requests). Other modules can use
// their own name, e.g. nextNumber('workOrder').
//
// One document per name:  { name: 'request', seq: 47 }
const counterSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

// $inc adds 1 inside MongoDB in one step, so two requests submitted at the
// same moment can never get the same number.
// upsert: true creates the counter the first time it is used (it starts at 0,
// so the first number handed out is 1).
async function nextNumber(name) {
  const counter = await Counter.findOneAndUpdate(
    { name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return counter.seq;
}

module.exports = { Counter, nextNumber };
