// app.json holds the configuration; only what must stay out of the repository is added here.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...config.plugins,
    ["react-native-maps", { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY }],
  ],
});
