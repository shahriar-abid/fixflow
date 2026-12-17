const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// who rents a flat and for how much; needed when the occupant is not the owner
const tenancySchema = new mongoose.Schema(
  {
    flat: { type: ObjectId, ref: 'Flat', required: true },
    building: { type: ObjectId, ref: 'Building', required: true },
    tenant: { type: ObjectId, ref: 'User', required: true },
    // whole taka a month
    rent: { type: Number, required: true, min: 1 },
    since: { type: Date, required: true },
    // null while the tenant lives there
    endedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// one current tenancy per flat
tenancySchema.index({ flat: 1 }, { unique: true, partialFilterExpression: { endedAt: null } });

module.exports = mongoose.model('Tenancy', tenancySchema);
