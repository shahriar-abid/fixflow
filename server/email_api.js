const { randomUUID } = require('node:crypto');
const AppError = require('./shared/AppError');
const { isDemoMode } = require('./shared/demoMode');
const mongoose = require('mongoose');
const { setTimeout: delay } = require('node:timers/promises');
const Asset = require('./modules/assets/asset.model');
const { nextServiceDue } = require('./modules/assets/asset.service');
const User = require('./modules/auth/user.model');
const Part = require('./modules/parts/part.model');
const Request = require('./modules/requests/request.model');
const { nextNumber } = require('./shared/counter.model');
const { REQUEST_STATUS, COMMON_AREAS } = require('./shared/constants');

const EmailLog = mongoose.model('EmailLog', new mongoose.Schema({
  _id: String, // Daily date key or unique manual send key
  building: mongoose.Types.ObjectId,
  manager: mongoose.Types.ObjectId,
  to: String,
  subject: String,
  status: String,
  resendId: String,
  error: String,
}, { timestamps: true }));

const DAY = 86400000;
const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' });
const day = date => calendar.format(date);
const daysUntil = (today, date) => (Date.parse(day(date)) - Date.parse(today)) / DAY;

async function serviceRequest(asset, manager, date) {
  const key = { asset: asset._id, preventiveDue: new Date(day(date)) };
  const existing = await Request.findOne(key).select('code status');
  if (existing) return { request: existing, created: false };

  const categories = {
    AC: 'HVAC', Lift: 'Lift', Pump: 'Plumbing', Generator: 'Electrical',
    CCTV: 'Electrical', 'Water heater': 'Appliance', Appliance: 'Appliance',
  };
  const area = [asset.location, asset.type].find(value => COMMON_AREAS.includes(value));
  try {
    const request = await Request.create({
      ...key,
      code: `FX-${1000 + await nextNumber('request')}`,
      building: asset.building,
      reportedBy: manager._id,
      scope: asset.flat ? 'flat' : 'common',
      flat: asset.flat,
      area: asset.flat ? undefined : area || 'Other',
      billTo: asset.flat ? 'occupant' : 'fund',
      category: categories[asset.type] || 'Other',
      priority: 'Medium',
      title: `Preventive maintenance: ${asset.name}`,
      description: `Scheduled service for ${asset.code} due ${day(date)}. Location: ${asset.location || 'See asset record'}.`,
      status: REQUEST_STATUS.SUBMITTED,
      statusHistory: [{ status: REQUEST_STATUS.SUBMITTED, note: 'Automatically submitted for manager approval' }],
    });
    return { request, created: true };
  } catch (err) {
    if (err.code !== 11000 || !err.keyPattern?.preventiveDue) throw err;
    return { request: await Request.findOne(key), created: false };
  }
}

async function report(manager, today) {
  await Request.init();
  let created = 0;
  const building = manager.building;
  const assets = await Asset.find({ building, status: { $ne: 'Retired' } }).lean();
  const parts = await Part.find({ building, $expr: { $lte: ['$stock', '$minStock'] } })
    .select('partId name stock minStock').lean();
  const overdue = [], dueToday = [], upcoming = [], warranties = [];

  for (const asset of assets) {
    const label = `${asset.code} - ${asset.name}`;
    if (asset.warrantyEnd) {
      const left = daysUntil(today, asset.warrantyEnd);
      if (left >= 0 && left <= 30) warranties.push(`${label}: expires ${day(asset.warrantyEnd)}`);
    }
    const date = nextServiceDue(asset);
    if (!date) continue;
    const left = daysUntil(today, date);
    const line = `${label}: due ${day(date)}`;
    if (left <= 0) {
      const { request, created: isNew } = await serviceRequest(asset, manager, date);
      if (isNew) created++;
      if (request.status === REQUEST_STATUS.COMPLETED) continue;
      const group = left < 0 ? overdue : dueToday;
      group.push(`${line} (${request.code}, ${request.status})`);
    } else if (left <= 30) {
      upcoming.push(line);
    }
  }

  const sections = {
    'Overdue preventive maintenance': overdue,
    'Service due today': dueToday,
    'Upcoming service (next 30 days)': upcoming,
    'Warranties ending within 30 days': warranties,
    'Low stock': parts.map(p => `${p.partId} - ${p.name}: ${p.stock} left, minimum ${p.minStock}`),
  };
  const text = Object.entries(sections).filter(([, items]) => items.length)
    .map(([heading, items]) => [heading, ...items].join('\n')).join('\n\n');
  return { text, created };
}

async function resend(path, options = {}) {
  const response = await fetch('https://api.resend.com/emails' + path, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(`Resend ${response.status}: ${result.message}`);
    error.status = response.status;
    error.code = result.name;
    throw error;
  }
  return result;
}

async function sendReport(manager, today, text, manual = false) {
  const id = manual ? `manual-${randomUUID()}` : `daily-${manager.building}-${manager._id}-${today}`;
  const demo = isDemoMode() && manager.email === 'farhana@fixflow.test';
  const to = (demo && process.env.RESEND_TEST_TO) || manager.email;
  const subject = `FixFlow maintenance report - ${today}`;
  // On restart, retry failed or interrupted sends with the same Resend key.
  const fields = { building: manager.building, manager: manager._id, to, subject, status: 'sending' };
  try {
    await EmailLog.create({ _id: id, ...fields });
  } catch (err) {
    if (err.code !== 11000) throw err;
    const retry = await EmailLog.updateOne({
      _id: id,
      $or: [
        { status: 'failed' },
        { status: 'sending', updatedAt: { $lt: new Date(Date.now() - 120000) } },
      ],
    }, { $set: fields, $unset: { error: 1 } });
    if (!retry.modifiedCount) return;
  }

  let result;
  try {
    const from = process.env.RESEND_FROM || 'onboarding@resend.dev';
    if (to.endsWith('.test')) throw new Error('Set RESEND_TEST_TO for the demo manager');
    result = await resend('', {
      method: 'POST',
      headers: { 'Idempotency-Key': id },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    if (!result.id) throw new Error('Missing Resend message ID');
  } catch (err) {
    await EmailLog.updateOne({ _id: id }, { status: 'failed', error: err.message });
    throw err;
  }
  await EmailLog.updateOne({ _id: id }, { status: 'sent', resendId: result.id });
}

// A successful POST only confirms acceptance. Ask Resend for the actual outcome.
let deliveryPaused = false;
async function refreshDelivery() {
  if (deliveryPaused || process.env.RESEND_TRACK_DELIVERY === 'false') return;
  const pending = await EmailLog.find({
    status: { $in: ['sent', 'queued', 'delivery_delayed', 'scheduled'] },
    createdAt: { $gt: new Date(Date.now() - 7 * DAY) },
  }).lean();
  for (const log of pending) {
    try {
      const { last_event } = await resend('/' + log.resendId);
      if (last_event && last_event !== log.status) {
        await EmailLog.updateOne({ _id: log._id, status: log.status }, { status: last_event });
      }
    } catch (err) {
      if (err.status === 401 && err.code === 'restricted_api_key') {
        deliveryPaused = true;
        console.warn('FixFlow: Resend key is send-only. Delivery checks paused until restart. Email sending remains enabled.');
        return;
      }
      console.error('FixFlow delivery check:', err.message);
    }
    await delay(550);
  }
}

async function runManualCheck(manager) {
  if (!manager.building) throw new AppError(400, 'Your account has no assigned building.');
  const today = day(new Date());
  const { text, created } = await report(manager, today);
  if (!text) return { created, email: 'empty' };
  if (!process.env.RESEND_API_KEY) return { created, email: 'disabled' };
  try {
    await sendReport(manager, today, text, true);
    return { created, email: 'sent' };
  } catch (err) {
    console.error('Manual maintenance email failed:', err.message);
    return { created, email: 'failed' };
  }
}

async function runDailyCheck(now = new Date()) {
  const today = day(now);
  const managers = await User.find({ role: 'manager', isActive: true, building: { $ne: null } })
    .select('building email').lean();
  for (const manager of managers) {
    try {
      const { text } = await report(manager, today);
      if (text && process.env.RESEND_API_KEY) {
        await sendReport(manager, today, text);
        await delay(550);
      }
    } catch (err) {
      console.error('FixFlow daily check for building', manager.building, err.message);
    }
  }
}

function startDailyCheck() {
  if (!process.env.RESEND_API_KEY) console.warn('FixFlow email disabled: RESEND_API_KEY missing');
  let nextCheck = 0;
  async function tick() {
    try {
      const now = new Date();
      if (now.getTime() >= nextCheck) {
        await runDailyCheck(now);
        nextCheck = now.getTime() + DAY;
      }
      if (process.env.RESEND_API_KEY) await refreshDelivery();
    } catch (err) {
      console.error('FixFlow scheduler:', err.message);
    } finally {
      setTimeout(tick, 60000).unref();
    }
  }
  tick();
}

module.exports = { runManualCheck, startDailyCheck, runDailyCheck, refreshDelivery };
