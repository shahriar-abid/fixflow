const mongoose = require('mongoose');
const { ASSET_TYPES, MOVE_IN_CONDITIONS, NEW_ITEM_STATUSES } = require('../../shared/constants');

const { ObjectId } = mongoose.Schema.Types;
const photo = { url: String, publicId: String };

// the condition of a flat's appliances on the day a resident moved in, kept for later disputes
const moveInCheckSchema = new mongoose.Schema(
  {
    flat: { type: ObjectId, ref: 'Flat', required: true },
    by: { type: ObjectId, ref: 'User', required: true },

    // one row per appliance of the flat. The name is copied, so a later change does not touch it
    items: [
      {
        asset: { type: ObjectId, ref: 'Asset', required: true },
        name: { type: String, required: true },
        condition: { type: String, enum: MOVE_IN_CONDITIONS, required: true },
        photo,
      },
    ],

    // appliances the resident found that were not on the list
    newItems: [
      {
        name: { type: String, required: true, trim: true, maxlength: 80 },
        type: { type: String, enum: ASSET_TYPES, required: true },
        photo,
        status: { type: String, enum: NEW_ITEM_STATUSES, default: 'Pending' },
      },
    ],
  },
  { timestamps: true }
);

// a resident does the check of a flat once
moveInCheckSchema.index({ flat: 1, by: 1 }, { unique: true });

module.exports = mongoose.model('MoveInCheck', moveInCheckSchema);
