// Expo finds the pnpm workspace by itself. The shared API client has its own copy of React for
// its type checks; the app must load one React and one TanStack Query, or hooks and the query
// context break. These packages are therefore always taken from this folder.
const { getDefaultConfig } = require("expo/metro-config");

const SINGLE_COPY = /^(react|react-dom|react-native|@tanstack\/react-query)(\/|$)/;

const config = getDefaultConfig(__dirname);
const origin = require.resolve("./package.json");

config.resolver.resolveRequest = (context, moduleName, platform) =>
  context.resolveRequest(
    SINGLE_COPY.test(moduleName) && context.originModulePath.includes("/packages/")
      ? { ...context, originModulePath: origin }
      : context,
    moduleName,
    platform,
  );

module.exports = config;
