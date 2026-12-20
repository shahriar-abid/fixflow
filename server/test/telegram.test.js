const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

// a made-up token turns Telegram on; fetch is replaced below, so nothing is really sent
process.env.TELEGRAM_BOT_TOKEN = 'test-token';
process.env.CLIENT_URL = 'http://fixflow.test';
process.env.JWT_SECRET = 'test-secret';

const jwt = require('jsonwebtoken');

const { startDb, stopDb, clearDb } = require('./db');
const { addUser, createBuilding } = require('./people');
const Request = require('../modules/requests/request.model');
const { notify } = require('../modules/notifications/notification.service');
const { checkForMessages } = require('../modules/telegram/telegram.service');

const realFetch = global.fetch;
let updates = []; // what the bot "receives"
let sent = []; // what the bot "sends"
let updateId = 0;

before(startDb);
after(async () => {
  global.fetch = realFetch;
  await stopDb();
});

beforeEach(async () => {
  await clearDb();
  updates = [];
  sent = [];
  global.fetch = async (url, options) => {
    if (!url.startsWith('https://api.telegram.org/')) return realFetch(url, options);
    if (url.endsWith('/getUpdates')) return { json: async () => ({ ok: true, result: updates }) };
    sent.push(JSON.parse(options.body));
    return { json: async () => ({ ok: true, result: {} }) };
  };
});

// one message to the bot; returns the text of its answer
async function writeToBot(chatId, text) {
  updates = [{ update_id: ++updateId, message: { chat: { id: chatId }, text } }];
  sent = [];
  await checkForMessages();
  assert.equal(sent.length, 1);
  assert.equal(String(sent[0].chat_id), String(chatId));
  return sent[0].text;
}

function addRequest(home, user, code, status, title) {
  return Request.create({
    code, status, title, reportedBy: user._id, building: home.building._id, scope: 'flat', flat: home.flat._id,
    category: 'Plumbing', priority: 'Low', description: 'Kitchen', billTo: 'occupant',
  });
}

test('/start with the code connects the account', async () => {
  const rahim = await addUser('rahim', 'resident', { telegramCode: 'A1B2C3', telegramCodeExpires: new Date(Date.now() + 60000) });
  assert.match(await writeToBot(77, '/start A1B2C3'), /^FixFlow is connected\./);
  assert.equal((await rahim.constructor.findById(rahim._id)).telegramChatId, '77');
});

test('/status lists only the open requests of that resident', async () => {
  const home = await createBuilding();
  const rahim = await addUser('rahim', 'resident', { telegramChatId: '77' });
  const tania = await addUser('tania', 'resident', { telegramChatId: '88' });
  await addRequest(home, rahim, 'FX-1', 'In Progress', 'Kitchen pipe leaking');
  await addRequest(home, rahim, 'FX-2', 'Completed', 'Old tap');
  await addRequest(home, tania, 'FX-3', 'Submitted', 'Fan stopped');

  const answer = await writeToBot(77, '/status');
  assert.match(answer, /FX-1 · Kitchen pipe leaking · In Progress/);
  assert.doesNotMatch(answer, /FX-2|FX-3/);
  assert.match(answer, /http:\/\/fixflow\.test\/resident\/requests$/);
});

test('/status explains when there is nothing to list', async () => {
  assert.match(await writeToBot(99, '/status'), /Connect Telegram/);

  await addUser('rahim', 'resident', { telegramChatId: '77' });
  assert.equal(await writeToBot(77, '/status'), 'You have no open requests.');

  await addUser('volt', 'vendor', { telegramChatId: '88' });
  assert.match(await writeToBot(88, '/status'), /for residents/);
});

test('a message about a request ends with a link to it on that role\'s page', async () => {
  const home = await createBuilding();
  const rahim = await addUser('rahim', 'resident', { telegramChatId: '77' });
  const volt = await addUser('volt', 'vendor', { telegramChatId: '88' });
  const nusrat = await addUser('nusrat', 'owner', { telegramChatId: '99' });
  const request = await addRequest(home, rahim, 'FX-1', 'Submitted', 'Fan stopped');

  await notify(rahim._id, 'Approved.', request._id);
  await notify(volt._id, 'New job.', request._id);
  await notify(nusrat._id, 'A quote.', request._id); // owners have no request page
  await notify(rahim._id, 'New notice.');

  assert.deepEqual(sent.map((message) => message.text), [
    `Approved.\nhttp://fixflow.test/resident/requests/${request._id}`,
    `New job.\nhttp://fixflow.test/vendor/requests/${request._id}`,
    'A quote.',
    'New notice.',
  ]);
});

test('residents, managers, vendors and technicians can connect; admins and owners cannot', async () => {
  const server = require('../app').listen(0);
  try {
    for (const role of ['resident', 'manager', 'vendor', 'technician', 'owner', 'admin']) {
      const user = await addUser(role, role);
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
      const res = await fetch(`http://127.0.0.1:${server.address().port}/api/telegram/link`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(res.status, ['owner', 'admin'].includes(role) ? 403 : 200, role);
    }
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
