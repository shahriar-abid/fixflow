const Building = require('./modules/buildings/building.model');
const Asset = require('./modules/assets/asset.model');
const Request = require('./modules/requests/request.model');
const Inspection = require('./modules/inspections/inspection.model');
const { notify } = require('./modules/notifications/notification.service');
const { COMMON_AREAS } = require('./shared/constants');
const AppError = require('./shared/AppError');
const { isDemoMode } = require('./shared/demoMode');

const HOUR = 3600000;

// a forecast hour at or above one of these makes an alert
const RAIN_MM = 10;
const WIND_KMH = 60;
const HEAT_C = 40;

const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dhaka' });
const rules = {
  'Heavy rain': {
    matches: h => h.rain >= RAIN_MM || [1192, 1195, 1246].includes(h.code),
    areas: [['Roof', 'Roof drains and leaks', 'Plumbing'], ['Parking', 'Parking drainage', 'Plumbing']],
    equipment: /pump|drain|water tank|basement|roof/i,
  },
  'Thunderstorm': {
    matches: h => [1087, 1273, 1276, 1279, 1282].includes(h.code),
    areas: [['Lobby', 'Common electrical panels', 'Electrical'], ['Gate', 'Entrance lights', 'Electrical']],
    equipment: /generator|cctv|panel|camera|alarm|light|lift|electrical/i,
  },
  'Strong wind': {
    matches: h => h.wind >= WIND_KMH,
    areas: [['Roof', 'Rooftop fixtures', 'Structural'], ['Gate', 'Gate and outdoor fittings', 'Structural']],
    equipment: /roof|outdoor|gate|camera|cctv|window|balcony|sign|\bAC\b/i,
  },
  'Extreme heat': {
    matches: h => h.heat >= HEAT_C,
    areas: [['Lobby', 'Common ventilation', 'HVAC'], ['Generator', 'Generator room ventilation', 'Electrical']],
    equipment: /\bAC\b|fan|generator|panel|cooling|HVAC|heater/i,
  },
};

function coordinates(building) {
  const { latitude, longitude } = building;
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) return { latitude, longitude };
  // no saved coordinates: the middle of the area is close enough
  if (/dhaka/i.test(building.address)) {
    if (building.area === 'Dhanmondi') return { latitude: 23.746, longitude: 90.376, approximate: true };
    if (building.area === 'Gulshan') return { latitude: 23.792, longitude: 90.407, approximate: true };
  }
  return null;
}

async function checklist(building, condition) {
  const rule = rules[condition];
  const [assets, repairs] = await Promise.all([
    Asset.find({ building, status: { $ne: 'Retired' } }).populate('flat', 'no').lean(),
    Request.find({ building, status: { $nin: ['Cancelled', 'Rejected'] }, title: { $not: /^\[Demo weather\]/ } })
      .sort({ createdAt: -1 }).select('asset scope area title category').lean(),
  ]);
  const items = new Map();
  for (const [area, label, category] of rule.areas) {
    if (area === 'Generator' && !assets.some(a => a.type === area) && !repairs.some(r => r.area === area)) continue;
    items.set(area, { area, label, category, previousJobs: 0 });
  }
  const categories = { AC: 'HVAC', Pump: 'Plumbing', Lift: 'Lift', Appliance: 'Appliance', 'Water heater': 'Appliance' };
  for (const a of assets) {
    if (!rule.equipment.test([a.name, a.type, a.location].join(' '))) continue;
    const area = [a.location, a.type].find(value => COMMON_AREAS.includes(value)) || 'Other';
    const place = [a.flat && 'Flat ' + a.flat.no, a.location].filter(Boolean).join(', ');
    items.set(String(a._id), {
      asset: a._id, area, category: categories[a.type] || 'Electrical',
      label: [a.code, a.name, place].filter(Boolean).join(' - '), previousJobs: 0,
    });
  }
  for (const repair of repairs) {
    const key = repair.asset ? String(repair.asset) : repair.area;
    if (!items.has(key) && !repair.asset && repair.scope === 'common' && key &&
        rule.equipment.test([key, repair.title, repair.category].join(' '))) {
      items.set(key, { area: key, label: key + ' - previous repair', category: repair.category, previousJobs: 0 });
    }
    const item = items.get(key);
    if (item) {
      item.previousJobs++;
      item.lastIssue ||= repair.title;
    }
  }
  return [...items.values()].sort((a, b) => b.previousJobs - a.previousJobs);
}

function forecastWindows(days, now = Date.now()) {
  // WeatherAPI returns calendar days. Keep the current hour and the next 47.
  const start = Math.floor(now / HOUR) * HOUR;
  const hourly = days?.flatMap(day => day.hour || [])
    .filter(h => h.time_epoch * 1000 >= start).slice(0, 48);
  if (hourly?.length !== 48) throw new Error('Incomplete forecast');
  const windows = new Map();
  const hours = hourly.map((hour, i) => {
    const { temp_c: heat, gust_kph: wind, precip_mm: rain, time_epoch } = hour;
    const code = hour.condition?.code;
    const at = new Date(time_epoch * 1000);
    if (![heat, wind, rain, code, time_epoch].every(Number.isFinite) || +at !== start + i * HOUR) {
      throw new Error('Invalid hourly data');
    }
    for (const [condition, rule] of Object.entries(rules)) {
      if (!rule.matches({ heat, wind, rain, code })) continue;
      const forecastDay = calendar.format(at);
      const key = condition + forecastDay;
      const event = windows.get(key) || { condition, forecastDay, startsAt: at };
      event.endsAt = new Date(+at + HOUR);
      windows.set(key, event);
    }
    return { heat, wind, rain };
  });
  return {
    events: [...windows.values()],
    maxHeat: Math.max(...hours.map(h => h.heat)),
    maxRain: Math.max(...hours.map(h => h.rain)),
    maxWind: Math.max(...hours.map(h => h.wind)),
  };
}

async function createAlert(building, event, demo = false) {
  const key = { building: building._id, condition: event.condition, forecastDay: event.forecastDay, demo };
  if (!demo) {
    const existing = await Inspection.findOneAndUpdate(key, { $set: { startsAt: event.startsAt, endsAt: event.endsAt } });
    if (existing) return existing;
  }
  const items = await checklist(building._id, event.condition);
  try {
    const alert = await Inspection.create({ ...key, ...event, items });
    if (!demo && building.manager) {
      await notify(building.manager, event.condition + ' forecast for ' + event.forecastDay + '. Assign inspectors in Weather.');
    }
    return alert;
  } catch (error) {
    if (!demo && error.code === 11000) return Inspection.findOne(key);
    throw error;
  }
}

async function simulate(building, condition) {
  if (typeof condition !== 'string' || !Object.hasOwn(rules, condition)) throw new AppError(400, 'Choose a weather condition');
  const startsAt = new Date(Date.now() + HOUR);
  return createAlert(building, { condition, startsAt, endsAt: new Date(+startsAt + HOUR), forecastDay: calendar.format(startsAt) }, true);
}

async function checkWeather(building) {
  const point = coordinates(building);
  if (!point) throw new AppError(400, 'Save the building coordinates first.');
  const key = process.env.WEATHER_API_KEY?.trim();
  if (!key) throw new AppError(503, 'WeatherAPI is not configured. Set WEATHER_API_KEY on the server.');
  const query = new URLSearchParams({ key, q: point.latitude + ',' + point.longitude, days: 3 });
  let result;
  try {
    const response = await fetch('https://api.weatherapi.com/v1/forecast.json?' + query, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const code = body?.error?.code;
      throw new Error('HTTP ' + response.status + (Number.isInteger(code) ? ' (WeatherAPI code ' + code + ')' : ''));
    }
    result = forecastWindows((await response.json()).forecast?.forecastday);
  } catch (err) {
    console.error('WeatherAPI failed:', err.message.replaceAll(key, '[redacted]'), err.cause?.code || '');
    throw new AppError(502, 'WeatherAPI is unavailable. Try again later' + (isDemoMode() ? ' or use Demo Weather.' : '.'));
  }
  const { events, ...metrics } = result;
  const alerts = [];
  for (const event of events) alerts.push(await createAlert(building, event));
  const forecast = { ...metrics, checkedAt: new Date(), alerts: [...new Set(events.map(e => e.condition))] };
  await Building.updateOne({ _id: building._id }, { forecast });
  return alerts;
}

function startWeatherChecks() {
  async function run() {
    try {
      await Inspection.init();
      for (const building of await Building.find()) {
        if (!coordinates(building)) continue;
        try { await checkWeather(building); }
        catch (err) { console.error('Weather check', building.name, err.message); }
      }
    } catch (err) {
      console.error('Weather scheduler', err.message);
    } finally {
      setTimeout(run, 3 * HOUR).unref();
    }
  }
  run();
}

module.exports = { startWeatherChecks, coordinates, simulate, checkWeather, forecastWindows, conditions: Object.keys(rules) };
