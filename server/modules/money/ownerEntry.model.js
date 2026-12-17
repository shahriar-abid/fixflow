const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// One line of an owner's history in one building. Like the building fund,
// the balance is not stored: it is the sum of all amounts.
const ownerEntrySchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: 'User', required: true },
    building: { type: ObjectId, ref: 'Building', required: true },
    // whole taka: + rent in, - withdrawal out
    amount: { type: Number, required: true },
    kind: { type: String, enum: ['rent', 'withdrawal'], required: true },
    text: { type: String, required: true },
    by: { type: ObjectId, ref: 'User', required: true },
    at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ownerEntrySchema.index({ owner: 1, building: 1 });

module.exports = mongoose.model('OwnerEntry', ownerEntrySchema);
