const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;
// Added: waits for the next monthly bill. Billed: part of a monthly bill, paid with it
const REPAIR_BILL_STATUSES = ['Unpaid', 'Added', 'Billed', 'Paid'];
// repair: the final bill of a finished repair. visitFee: a rejected quote, only the visit is paid
const REPAIR_BILL_KINDS = ['repair', 'visitFee'];

// what the occupant or the owner owes for one repair job in a flat
const repairBillSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    request: { type: ObjectId, ref: 'Request', required: true },
    kind: { type: String, enum: REPAIR_BILL_KINDS, default: 'repair' },
    // one bill per quote: a redo has a new quote, so it gets a new bill
    quote: { type: ObjectId, ref: 'Quote', required: true, unique: true },
    building: { type: ObjectId, ref: 'Building', required: true },
    flat: { type: ObjectId, ref: 'Flat', required: true },
    payer: { type: ObjectId, ref: 'User', required: true },
    // whole taka
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: REPAIR_BILL_STATUSES, default: 'Unpaid' },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

repairBillSchema.index({ payer: 1, createdAt: -1 });

module.exports = mongoose.model('RepairBill', repairBillSchema);
