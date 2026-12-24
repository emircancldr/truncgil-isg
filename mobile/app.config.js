// app.json holds the configuration; only what must stay out of the repository is added here.
/* global __dirname */
const fs = require("fs");
const path = require("path");

// Firebase settings for Android push: an EAS file variable, or a local file kept out of git.
const local = path.join(__dirname, "google-services.json");
const googleServicesFile =
  process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(local) ? local : undefined);

module.exports = ({ config }) => ({
  ...config,
  android: { ...config.android, ...(googleServicesFile && { googleServicesFile }) },
  plugins: [
    ...config.plugins,
    ["react-native-maps", { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY }],
  ],
});
