const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// an owner asks for the rent collected for them
const withdrawalSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: 'User', required: true },
    building: { type: ObjectId, ref: 'Building', required: true },
    // whole taka
    amount: { type: Number, required: true, min: 1 },
    bankDetails: { type: String, required: true, trim: true, maxlength: 300 },
    status: { type: String, enum: ['Pending', 'Disbursed', 'Declined'], default: 'Pending' },
    // the bank's reference number, or why it was declined
    reference: { type: String, trim: true },
    declineReason: { type: String, trim: true },
    answeredBy: { type: ObjectId, ref: 'User', default: null },
    answeredAt: { type: Date },
  },
  { timestamps: true }
);

withdrawalSchema.index({ building: 1, status: 1 });

module.exports = mongoose.model('Withdrawal', withdrawalSchema);
