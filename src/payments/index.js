'use strict';
const env = require('../env');

const providers = {
  mock: require('./mock'),
  payway: require('./payway'),
};

const provider = providers[env.PAYMENT_PROVIDER] || providers.mock;

module.exports = { provider, providers };
