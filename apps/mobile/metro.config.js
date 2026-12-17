const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Watch workspace packages so Metro resolves @wird/* live
config.watchFolders = [monorepoRoot];

// Resolve modules from both mobile and hoisted monorepo root node_modules
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Keep server root aligned with the mobile app for export:embed in monorepos
config.server = {
  ...config.server,
  unstable_serverRoot: projectRoot,
};

module.exports = config;
