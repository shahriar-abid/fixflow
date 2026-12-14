const crypto = require('crypto');

const AppError = require('../../shared/AppError');
const User = require('../auth/user.model');
const Building = require('../buildings/building.model');

const CODE_MINUTES = 10;

// Telegram is off when the token is missing; everything else still works
function isEnabled() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

// one Bot API call, e.g. callTelegram('sendMessage', { chat_id, text })
async function callTelegram(method, body) {
  const url = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.description);
  return data.result;
}

// a failed message must never break the action that caused it, so this logs and returns false
async function sendMessage(chatId, text) {
  if (!isEnabled()) return false;
  try {
    await callTelegram('sendMessage', { chat_id: chatId, text });
    return true;
  } catch (err) {
    console.error('Telegram sendMessage failed:', err.message);
    return false;
  }
}

// the bot must be an admin of the channel to post in it
async function postToBuildingChannel(buildingId, text) {
  const building = await Building.findById(buildingId);
  if (!building || !building.telegramChannel) return false;
  return sendMessage(building.telegramChannel, text);
}

// a 6-character code valid for 10 minutes, and the bot link that carries it
async function createLink(user) {
  if (!isEnabled()) throw new AppError(409, 'Telegram is not set up on this server');

  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  await User.findByIdAndUpdate(user._id, {
    telegramCode: code,
    telegramCodeExpires: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
  });

  return { url: `https://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=${code}` };
}

async function getStatus(user) {
  const fresh = await User.findById(user._id);
  return { enabled: isEnabled(), linked: Boolean(fresh.telegramChatId) };
}

async function unlink(user) {
  await User.findByIdAndUpdate(user._id, {
    $unset: { telegramChatId: 1, telegramCode: 1, telegramCodeExpires: 1 },
  });
}

// "/start A1B2C3": link the user whose code it is
async function handleStart(chatId, code) {
  if (!code) {
    await sendMessage(chatId, 'Open FixFlow, go to your profile and tap "Connect Telegram".');
    return;
  }

  const user = await User.findOne({ telegramCode: code, telegramCodeExpires: { $gt: new Date() } });
  if (!user) {
    await sendMessage(chatId, 'This link has expired. Tap "Connect Telegram" in FixFlow again.');
    return;
  }

  user.telegramChatId = String(chatId);
  user.telegramCode = undefined;
  user.telegramCodeExpires = undefined;
  await user.save();
  await sendMessage(chatId, 'FixFlow is connected.');
}

// the update_id after the last one we handled; Telegram drops older updates
let offset = 0;
// a slow check must not overlap the next one
let checking = false;

// runs every 5 seconds from server.js
async function checkForStartMessages() {
  if (!isEnabled() || checking) return;
  checking = true;
  try {
    const updates = await callTelegram('getUpdates', { offset, timeout: 0 });
    for (const update of updates) {
      offset = update.update_id + 1;
      // channel posts and other updates have no message
      const message = update.message;
      if (message && message.text && message.text.startsWith('/start')) {
        // "/start A1B2C3" -> "A1B2C3"
        const code = message.text.split(' ')[1];
        await handleStart(message.chat.id, code);
      }
    }
  } catch (err) {
    console.error('Telegram getUpdates failed:', err.message);
  } finally {
    checking = false;
  }
}

module.exports = { sendMessage, postToBuildingChannel, createLink, getStatus, unlink, checkForStartMessages };
