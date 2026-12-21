const test = require('node:test');
const assert = require('node:assert/strict');
const { forecastWindows, coordinates, checkWeather } = require('./weather_api');

const now = Date.parse('2026-12-15T22:35:00+06:00');

function forecast() {
  const midnight = Date.parse('2026-12-15T00:00:00+06:00') / 1000;
  return Array.from({ length: 3 }, (_, day) => ({
    hour: Array.from({ length: 24 }, (_, i) => ({
      time_epoch: midnight + (day * 24 + i) * 3600,
      temp_c: 39.9, gust_kph: 59.9, precip_mm: 9.9, condition: { code: 1000 },
    })),
  }));
}

test('use exactly 48 hours, ignoring earlier and later extremes', () => {
  const days = forecast();
  days[0].hour[21].temp_c = 45;
  days[2].hour[22].gust_kph = 90;
  days[2].hour[21].precip_mm = 10;
  const result = forecastWindows(days, now);
  assert.deepEqual(result.events.map(e => e.condition), ['Heavy rain']);
  assert.equal(result.maxHeat, 39.9);
  assert.equal(result.maxWind, 59.9);
  assert.equal(result.maxRain, 10);
});

test('mild weather produces no alert and incomplete or invalid hours are rejected', () => {
  const days = forecast();
  assert.deepEqual(forecastWindows(days, now).events, []);
  assert.throws(() => forecastWindows(days.slice(0, 2), now), /Incomplete/);
  days[1].hour[5].precip_mm = null;
  assert.throws(() => forecastWindows(days, now), /Invalid/);
  days[1].hour.splice(5, 1);
  assert.throws(() => forecastWindows(days, now), /Invalid/);
});

test('multiple conditions can trigger at once at the exact project thresholds', () => {
  const days = forecast();
  Object.assign(days[0].hour[22], { temp_c: 40, precip_mm: 10, gust_kph: 60, condition: { code: 1276 } });
  const result = forecastWindows(days, now);
  assert.deepEqual(result.events.map(e => e.condition), ['Heavy rain', 'Thunderstorm', 'Strong wind', 'Extreme heat']);
});

test('rain codes group by Dhaka date across midnight', () => {
  const days = forecast();
  days[0].hour[22].condition.code = 1192;
  days[0].hour[23].condition.code = 1195;
  days[1].hour[0].condition.code = 1246;
  const { events } = forecastWindows(days, now);
  assert.equal(events.length, 2);
  assert.equal(events[0].forecastDay, '2026-12-15');
  assert.equal(events[0].startsAt.toISOString(), '2026-12-15T16:00:00.000Z');
  assert.equal(events[0].endsAt.toISOString(), '2026-12-15T18:00:00.000Z');
  assert.equal(events[1].forecastDay, '2026-12-16');
});

test('use saved coordinates first and skip unknown locations', () => {
  const location = { area: 'Gulshan', address: 'Dhaka' };
  assert.equal(coordinates(location).approximate, true);
  assert.deepEqual(coordinates({ ...location, latitude: 0, longitude: 1 }), { latitude: 0, longitude: 1 });
  assert.equal(coordinates({ area: 'Unknown' }), null);
});

test('a missing key and provider failures do not expose credentials', async (t) => {
  const building = { latitude: 23.7, longitude: 90.4 };
  const originalEnv = process.env;
  t.after(() => { process.env = originalEnv; });
  process.env = { ...originalEnv, NODE_ENV: 'test', DEMO_MODE: 'true', WEATHER_API_KEY: '' };
  const log = t.mock.method(console, 'error', () => {});
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: { code: 2007, message: 'secret' } }, { status: 403 }));

  await assert.rejects(checkWeather(building), { statusCode: 503 });
  assert.equal(fetchMock.mock.callCount(), 0);
  process.env.WEATHER_API_KEY = 'secret';
  await assert.rejects(checkWeather(building), { statusCode: 502, message: 'WeatherAPI is unavailable. Try again later or use Demo Weather.' });
  const url = new URL(fetchMock.mock.calls[0].arguments[0]);
  assert.equal(url.origin + url.pathname, 'https://api.weatherapi.com/v1/forecast.json');
  assert.equal(url.searchParams.get('q'), '23.7,90.4');
  assert.equal(url.searchParams.get('days'), '3');
  assert.equal(url.searchParams.get('key'), 'secret');
  assert.match(log.mock.calls[0].arguments.join(' '), /403 .*2007/);

  process.env.DEMO_MODE = 'false';
  fetchMock.mock.mockImplementation(async () => { throw new TypeError('fetch failed secret', { cause: { code: 'ECONNRESET' } }); });
  await assert.rejects(checkWeather(building), { message: 'WeatherAPI is unavailable. Try again later.' });
  assert.match(log.mock.calls[1].arguments.join(' '), /fetch failed .*ECONNRESET/);
  for (const call of log.mock.calls) assert.doesNotMatch(call.arguments.join(' '), /secret/);
});
