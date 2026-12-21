require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const { startDailyCheck } = require('./email_api');
const { checkForMessages } = require('./modules/telegram/telegram.service');

const PORT = process.env.PORT || 5001;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`FixFlow API running on port ${PORT}`));
  // polling, not a webhook: a webhook needs a public URL and we run on localhost
  setInterval(checkForMessages, 5000);
  startDailyCheck();
  require('./weather_api').startWeatherChecks();
});
