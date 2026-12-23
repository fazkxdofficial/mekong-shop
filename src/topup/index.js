'use strict';
const env = require('../env');

const providers = {
  mock: require('./mock'),
  farameng: require('./farameng'),
  topix: require('./topix'),
};

const provider = providers[env.TOPUP_PROVIDER] || providers.mock;

module.exports = { provider, providers };
