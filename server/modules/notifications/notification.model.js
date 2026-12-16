const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// written only through notify() in notification.service.js
const notificationSchema = new mongoose.Schema(
  {
    to: { type: ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true },
    // the request it is about, if any
    request: { type: ObjectId, ref: 'Request', default: null },
    read: { type: Boolean, default: false },
    sentToTelegram: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// the bell loads one user's notifications, newest first
notificationSchema.index({ to: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
