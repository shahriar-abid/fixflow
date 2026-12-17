const mongoose = require('mongoose');
const { QUOTE_STATUSES } = require('../../shared/constants');

const { ObjectId } = mongoose.Schema.Types;

// Member-4
const quoteSchema = new mongoose.Schema(
  {
    // e.g. QT-0031
    code: { type: String, required: true, unique: true },
    request: { type: ObjectId, ref: 'Request', required: true },
    vendor: { type: ObjectId, ref: 'User', required: true },
    technician: { type: ObjectId, ref: 'User', required: true },

    diagnosis: { type: String, required: true, trim: true, maxlength: 500 },
    // whole taka. The visit fee is paid even if the quote is rejected.
    visitFee: { type: Number, required: true, min: 0 },
    labour: { type: Number, required: true, min: 0 },
    parts: { type: Number, required: true, min: 0 },

    status: { type: String, enum: QUOTE_STATUSES, default: 'Pending' },

    // Set when the quote is rejected: false = the vendor still has to get the visit fee.
    // Empty = nothing to pay.
    visitFeePaid: { type: Boolean },

    // every price put on the table, oldest first. The last one is the current price.
    offers: [
      {
        by: { type: ObjectId, ref: 'User', required: true },
        amount: { type: Number, required: true, min: 0 },
        note: { type: String, trim: true, maxlength: 300 },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// all quotes of one job, for the side by side view
quoteSchema.index({ request: 1, createdAt: 1 });

module.exports = mongoose.model('Quote', quoteSchema);
