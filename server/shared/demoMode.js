// Classroom demo features: Demo Weather, starting a repair before its visit time,
// and sending the demo manager's report to RESEND_TEST_TO.
// On in development. The live site runs in production, so there DEMO_MODE=true turns them on.
function isDemoMode(env = process.env) {
  return env.NODE_ENV === 'development' || env.DEMO_MODE === 'true';
}

module.exports = { isDemoMode };
