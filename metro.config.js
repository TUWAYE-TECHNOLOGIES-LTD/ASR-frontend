const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const resolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Zustand's ESM middleware contains import.meta.env, which Metro's web
  // classic-script bundle cannot parse. Resolve its equivalent CommonJS build.
  if (platform === 'web' && moduleName === 'zustand/middleware') {
    return { filePath: require.resolve('zustand/middleware'), type: 'sourceFile' };
  }
  return resolveRequest
    ? resolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
