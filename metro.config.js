const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Firebase v12 and Zod v4 ship dual CJS/ESM packages. With Metro's package
// exports enabled and no conditions, both resolve to their ESM entry points,
// which Babel cannot parse (node_modules aren't transpiled). Adding 'browser'
// and 'require' forces resolution to CJS builds.
config.resolver.unstable_conditionNames = ['browser', 'require', 'default'];

module.exports = withNativeWind(config, { input: './global.css' });
