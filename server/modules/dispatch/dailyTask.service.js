const { scheduled } = require('../inspections/inspection.service');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const AppError = require('../../shared/AppError');
const { REQUEST_STATUS } = require('../../shared/constants');
const User = require('../auth/user.model');
const Request = require('../requests/request.model');

const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, GOOGLE_TOKEN_KEY } = process.env;
const key = Buffer.from(GOOGLE_TOKEN_KEY || '', 'base64');
const configured = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET && GOOGLE_REDIRECT_URI && key.length === 32);
const eventsUrl = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const kinds = ['inspection', 'repair'];
const removed = [REQUEST_STATUS.CANCELLED, REQUEST_STATUS.REJECTED];
const syncing = new Map();

function assignedJobs(technician) {
  return Request.find({ technician })
    .select('code title status priority technician asset building flat scope area floor inspectionVisit repairVisit')
    .populate('building', 'name address')
    .populate('flat', 'no');
}

function encrypt(token) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(token), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
}

function decrypt(token) {
  const value = Buffer.from(token, 'base64');
  const cipher = crypto.createDecipheriv('aes-256-gcm', key, value.subarray(0, 12));
  cipher.setAuthTag(value.subarray(12, 28));
  return Buffer.concat([cipher.update(value.subarray(28)), cipher.final()]).toString();
}

async function getTasks(technician) {
  const user = await User.findById(technician._id).select('+googleCalendarToken');
  const connected = configured && Boolean(user.googleCalendarToken);
  const requests = await assignedJobs(technician._id);
  const visits = [];
  let pending = false;
  for (const job of requests) {
    for (const kind of kinds) {
      const visit = job[`${kind}Visit`];
      if (!visit?.at || removed.includes(job.status)) {
        if (visit?.calendarEventId) pending = true;
        continue;
      }
      if (visit.endAt > new Date() && !visit.calendarSynced) pending = true;
      visits.push({
        request: job._id, asset: job.asset, code: job.code, title: job.title, priority: job.priority, status: job.status,
        kind, at: visit.at, endAt: visit.endAt, location: locationOf(job),
        synced: connected && Boolean(visit.calendarSynced),
      });
    }
  }
  visits.sort((a, b) => a.at - b.at);
  return { visits, weather: await scheduled(technician), configured, connected, pending: connected && pending };
}

function locationOf(job) {
  const place = job.scope === 'flat' ? `Flat ${job.flat?.no}` : [job.area, job.floor && `Floor ${job.floor}`].filter(Boolean).join(', ');
  return [job.building?.name, place, job.building?.address].filter(Boolean).join(' · ');
}

function connect(technician) {
  if (!configured) throw new AppError(503, 'Google Calendar is not configured');
  const state = crypto.randomBytes(32).toString('hex');
  const cookie = jwt.sign({ technician: technician._id, state }, key, { expiresIn: '10m' });
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: 'code',
    access_type: 'offline',
    prompt: 'select_account consent',
    scope: 'https://www.googleapis.com/auth/calendar.events.owned',
    state,
  });
  return { cookie, url: `https://accounts.google.com/o/oauth2/v2/auth?${params}` };
}

async function getToken(params) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, ...params }),
    signal: AbortSignal.timeout(10000),
  });
  return response.json();
}

async function finishConnection(cookie, { code, state }) {
  const session = jwt.verify(cookie, key);
  if (!configured || session.state !== state || !code || typeof code !== 'string') return false;
  const tokens = await getToken({ code, grant_type: 'authorization_code', redirect_uri: GOOGLE_REDIRECT_URI });
  if (!tokens.refresh_token) return false;
  const result = await User.updateOne(
    { _id: session.technician, isActive: true, role: 'technician', googleCalendarToken: null },
    { $set: { googleCalendarToken: encrypt(tokens.refresh_token) } }
  );
  if (!result.modifiedCount) return false;
  syncCalendar(session.technician, 'sync').catch(() => console.warn('Initial Google Calendar sync pending'));
  return true;
}

async function eventRequest(token, method, id, data) {
  const response = await fetch(id ? `${eventsUrl}/${encodeURIComponent(id)}` : eventsUrl, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  });
  if (response.ok) return true;
  if (method === 'POST' && response.status === 409) return eventRequest(token, 'PATCH', data.id, { ...data, id: undefined });
  if (method !== 'POST' && [404, 410].includes(response.status)) return method === 'DELETE';
  throw new AppError(502, 'Google Calendar did not save the change. Try syncing again.');
}

async function syncVisit(job, kind, token, mode) {
  const field = `${kind}Visit`;
  const visit = job[field];
  if (!visit) return;
  const filter = {
    _id: job._id,
    technician: job.technician,
    [`${field}.at`]: visit.at || null,
    [`${field}.endAt`]: { $in: [visit.endAt || null, null] },
  };
  const eventId = visit.calendarEventId;
  if (!visit.at || removed.includes(job.status) || mode === 'disconnect') {
    if (!eventId) return;
    await eventRequest(token, 'DELETE', eventId);
    await Request.updateOne(filter, { $unset: { [`${field}.calendarEventId`]: 1, [`${field}.calendarSynced`]: 1 } }, { timestamps: false });
    return;
  }
  if (visit.endAt <= new Date() || (visit.calendarSynced && mode === 'auto')) return;

  const event = {
    summary: `${kind === 'repair' ? 'Repair' : 'Inspection'} · ${job.title} (${job.code})`,
    location: locationOf(job),
    description: `FixFlow · ${job.priority} priority\n${process.env.CLIENT_URL}/technician/requests/${job._id}`,
    start: { dateTime: visit.at.toISOString(), timeZone: 'Asia/Dhaka' },
    end: { dateTime: visit.endAt.toISOString(), timeZone: 'Asia/Dhaka' },
  };
  let id = eventId;
  if (!id || !(await eventRequest(token, 'PATCH', id, event))) {
    id = crypto.randomBytes(16).toString('hex');
    const saved = await Request.updateOne(filter, {
      $set: { [`${field}.calendarEventId`]: id, [`${field}.calendarSynced`]: false },
    }, { timestamps: false });
    if (!saved.matchedCount) return;
    const created = await eventRequest(token, 'POST', null, { ...event, id });
    if (!created) throw new AppError(502, 'Could not create a calendar event. Try syncing again.');
  }
  await Request.updateOne(filter, { $set: { [`${field}.calendarSynced`]: true } }, { timestamps: false });
}

async function syncVisits(technician, mode) {
  const user = await User.findById(technician).select('+googleCalendarToken');
  if (!configured || !user?.googleCalendarToken) {
    if (mode === 'auto') return;
    throw new AppError(409, 'Connect Google Calendar first');
  }
  const refresh = decrypt(user.googleCalendarToken);
  const tokens = await getToken({ grant_type: 'refresh_token', refresh_token: refresh });
  if (tokens.error === 'invalid_grant') {
    await User.updateOne({ _id: technician }, { $unset: { googleCalendarToken: 1 } });
    throw new AppError(409, 'Reconnect Google Calendar to resume syncing');
  }
  if (!tokens.access_token) throw new AppError(502, 'Google Calendar is temporarily unavailable');
  const requests = await assignedJobs(technician);
  let failed = false;
  for (const job of requests) {
    for (const kind of kinds) {
      try {
        await syncVisit(job, kind, tokens.access_token, mode);
      } catch {
        failed = true;
      }
    }
  }
  if (failed) throw new AppError(502, 'Some visits could not sync. Please try again.');
  if (mode === 'disconnect') {
    await User.updateOne({ _id: technician }, { $unset: { googleCalendarToken: 1 } });
    await fetch('https://oauth2.googleapis.com/revoke', {
      method: 'POST', body: new URLSearchParams({ token: refresh }), signal: AbortSignal.timeout(8000),
    }).catch(() => {});
  }
}

function syncCalendar(technician, mode = 'auto') {
  const id = String(technician);
  const previous = syncing.get(id) || Promise.resolve();
  const run = previous.catch(() => {}).then(() => syncVisits(id, mode)).finally(() => {
    if (syncing.get(id) === run) syncing.delete(id);
  });
  syncing.set(id, run);
  return run;
}

module.exports = { getTasks, connect, finishConnection, syncCalendar };
