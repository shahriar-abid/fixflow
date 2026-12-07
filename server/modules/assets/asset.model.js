const mongoose = require('mongoose');
const { ASSET_TYPES, ASSET_STATUSES } = require('../../shared/constants');

const { ObjectId } = mongoose.Schema.Types;

// Member-3
const assetSchema = new mongoose.Schema(
  {
    // e.g. AST-0001
    code: { type: String, required: true, unique: true },
    building: { type: ObjectId, ref: 'Building', required: true },
    // null = the asset is in a common area
    flat: { type: ObjectId, ref: 'Flat', default: null },

    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, enum: ASSET_TYPES, required: true },
    // e.g. "Roof" or "Master bedroom"
    location: { type: String, trim: true, maxlength: 120 },
    model: { type: String, trim: true, maxlength: 80 },

    installDate: { type: Date, default: null },
    warrantyEnd: { type: Date, default: null },
    // the vendor it was bought from
    supplier: { type: ObjectId, ref: 'User', default: null },

    serviceIntervalDays: { type: Number, min: 1, default: null },
    lastServiceDate: { type: Date, default: null },

    status: { type: String, enum: ASSET_STATUSES, default: 'Working' },
  },
  { timestamps: true }
);

assetSchema.index({ building: 1, code: 1 });

module.exports = mongoose.model('Asset', assetSchema);
