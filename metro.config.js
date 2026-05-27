const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// ─── Package exports resolution ────────────────────────────────────────────
// Expo sets `unstable_conditionsByPlatform: { android: ['react-native'], ... }`.
// Firebase v12, Zod v4, @tanstack and @hookform have no 'react-native' export
// condition, so Metro falls through to their 'default' export — which is ESM.
// Babel does not transpile node_modules, so ESM syntax causes TransformError
// SyntaxError at lineNumber 0.
//
// Fix: add 'browser' and 'require' after 'react-native' so these packages
// resolve to their CJS builds ('browser'→CJS for Firebase, 'require'→CJS
// for Zod/@tanstack/@hookform).
config.resolver.unstable_conditionsByPlatform = {
  ...config.resolver.unstable_conditionsByPlatform,
  android: ['react-native', 'browser', 'require', 'default'],
  ios: ['react-native', 'browser', 'require', 'default'],
};

// ─── Transform safety net ──────────────────────────────────────────────────
// If any ESM file still slips through (e.g. a nested transitive dep without
// a 'require' condition), force Babel to transpile it instead of letting
// Metro parse raw ESM as CommonJS and blow up.
config.transformer.transformIgnorePatterns = [
  'node_modules/(?!(' + [
    'react-native',
    'react-native-reanimated',
    'react-native-worklets',
    '@react-native(-community)?',
    'expo[^/]*',
    '@expo(/.*)?',
    'nativewind',
    'react-native-css-interop',
    'firebase',
    '@firebase(/.*)?',
    'zod',
    '@tanstack(/.*)?',
    '@hookform(/.*)?',
    'zustand',
  ].join('|') + ')(/|$))',
];

module.exports = withNativeWind(config, { input: './global.css' });
