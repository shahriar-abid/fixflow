const mongoose = require('mongoose');

const buildingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    area: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    // monthly amount per flat, whole taka
    serviceCharge: { type: Number, default: 0, min: 0 },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // public Telegram channel for common-area news, e.g. "@green_view_residence"
    telegramChannel: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Building', buildingSchema);
