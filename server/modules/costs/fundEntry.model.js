const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;
const FUND_ENTRY_KINDS = ['openingBalance', 'vendorPayment', 'visitFee', 'expense', 'repairBill', 'serviceCharge', 'rent', 'withdrawal'];

// Member-4: one line of a building fund's history.
// The balance is not stored anywhere: it is the sum of all amounts.
const fundEntrySchema = new mongoose.Schema(
  {
    building: { type: ObjectId, ref: 'Building', required: true },
    // whole taka: + money in, - money out
    amount: { type: Number, required: true },
    kind: { type: String, enum: FUND_ENTRY_KINDS, required: true },
    // the name shown in the history, e.g. "Guard salary"
    text: { type: String, required: true, trim: true, maxlength: 150 },
    details: { type: String, trim: true, maxlength: 300 },
    // for a vendor payment: which job and which vendor
    request: { type: ObjectId, ref: 'Request', default: null },
    vendor: { type: ObjectId, ref: 'User', default: null },
    by: { type: ObjectId, ref: 'User', required: true },
    at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

fundEntrySchema.index({ building: 1, at: -1 });

module.exports = mongoose.model('FundEntry', fundEntrySchema);
