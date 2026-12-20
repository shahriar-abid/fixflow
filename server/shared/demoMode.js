// Demo Weather, starting a repair early and the demo manager's report email.
// always on in development, on the live site with DEMO_MODE=true
function isDemoMode(env = process.env) {
  return env.NODE_ENV === 'development' || env.DEMO_MODE === 'true';
}

module.exports = { isDemoMode };
