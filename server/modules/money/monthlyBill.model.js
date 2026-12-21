const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// one flat's bill for one month
const monthlyBillSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    building: { type: ObjectId, ref: 'Building', required: true },
    flat: { type: ObjectId, ref: 'Flat', required: true },
    // e.g. "2026-12"
    month: { type: String, required: true },
    payer: { type: ObjectId, ref: 'User', required: true },
    // the flat's owner on that day, who gets the rent
    owner: { type: ObjectId, ref: 'User', required: true },

    // whole taka
    serviceCharge: { type: Number, required: true, min: 0 },
    rent: { type: Number, default: 0, min: 0 },
    repairBills: [{ type: ObjectId, ref: 'RepairBill' }],
    total: { type: Number, required: true, min: 1 },

    status: { type: String, enum: ['Unpaid', 'Paid'], default: 'Unpaid' },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

// a flat is billed once a month, however often the manager clicks
monthlyBillSchema.index({ flat: 1, month: 1 }, { unique: true });
monthlyBillSchema.index({ payer: 1, createdAt: -1 });

module.exports = mongoose.model('MonthlyBill', monthlyBillSchema);
