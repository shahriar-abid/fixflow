const test = require('node:test');
const assert = require('node:assert/strict');
const { forecastWindows, coordinates } = require('./weather_api');

const forecast = {
  time: ['2026-12-15T22:00', '2026-12-15T23:00', '2026-12-16T00:00'],
  temperature_2m: [34, 35, 39.9],
  wind_gusts_10m: [20, 25, 59.9],
  rain: [0, 4, 9.9],
  weather_code: [0, 1, 2],
};

test('mild weather produces no alert and missing measurements are rejected', () => {
  assert.deepEqual(forecastWindows(forecast).events, []);
  assert.throws(() => forecastWindows({ ...forecast, rain: [null, 1, 2] }));
  assert.throws(() => forecastWindows({ ...forecast, time: [] }));
});

test('multiple conditions can trigger at once at the exact project thresholds', () => {
  const result = forecastWindows({
    ...forecast, temperature_2m: [40, 35, 20], rain: [10, 0, 0],
    wind_gusts_10m: [60, 0, 0], weather_code: [95, 0, 0],
  });
  assert.deepEqual(result.events.map(e => e.condition), ['Heavy rain', 'Thunderstorm', 'Strong wind', 'Extreme heat']);
});

test('rain codes group by Dhaka date across midnight', () => {
  const { events } = forecastWindows({ ...forecast, weather_code: [65, 82, 65] });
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
