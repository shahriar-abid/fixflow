const AppError = require('../../shared/AppError');
const Notification = require('./notification.model');

const LIST_LIMIT = 30;

function notify(userId, text, requestId = null) {
  return Notification.create({ to: userId, text, request: requestId });
}

async function notifyMany(userIds, text, requestId = null) {
  for (const userId of userIds) {
    await notify(userId, text, requestId);
  }
}

function listMine(userId) {
  return Notification.find({ to: userId }).sort({ createdAt: -1 }).limit(LIST_LIMIT).populate('request', 'code');
}

async function markRead(userId, id) {
  const notification = await Notification.findById(id);
  if (!notification) throw new AppError(404, 'Notification not found');
  if (!notification.to.equals(userId)) throw new AppError(403, 'This notification is not yours');

  notification.read = true;
  return notification.save();
}

module.exports = { notify, notifyMany, listMine, markRead };
