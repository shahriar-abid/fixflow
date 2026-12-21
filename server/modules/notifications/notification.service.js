const AppError = require('../../shared/AppError');
const { TELEGRAM_ROLES } = require('../../shared/constants');
const User = require('../auth/user.model');
const { sendMessage } = require('../telegram/telegram.service');
const Notification = require('./notification.model');

const LIST_LIMIT = 30;

// the Telegram text: the notification, and a link when it is about a request
function telegramText(user, text, requestId) {
  if (!requestId || !TELEGRAM_ROLES.includes(user.role)) return text;
  return `${text}\n${process.env.CLIENT_URL}/${user.role}/requests/${requestId}`;
}

// saves the notification, then copies it to the user's Telegram if they linked it
async function notify(userId, text, requestId = null, session = null) {
  const notification = await new Notification({ to: userId, text, request: requestId }).save({ session });

  const user = await User.findById(userId);
  if (user && user.telegramChatId) {
    // sendMessage never throws, so a Telegram problem cannot block the action
    const sent = await sendMessage(user.telegramChatId, telegramText(user, text, requestId));
    if (sent) {
      notification.sentToTelegram = true;
      await notification.save();
    }
  }

  return notification;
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
