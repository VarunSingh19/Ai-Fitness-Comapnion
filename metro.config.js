const { getDefaultConfig } = require('expo/metro-config');
const { withRorkMetro } = require('@rork-ai/toolkit-sdk/metro');

const config = getDefaultConfig(__dirname);
config.watcher = {
  watchman: {
    deferStates: ["rork-ai"],
  },
};

module.exports = withRorkMetro(config);