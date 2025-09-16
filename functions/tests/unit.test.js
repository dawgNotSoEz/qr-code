const assert = require('assert');
const { sha256hex } = require('../utils');

// Minimal tests - registerParticipant exports sha helper above
try {
  const h = sha256hex('test123');
  assert.ok(typeof h === 'string' && h.length === 64);
  console.log('sha256hex OK');
} catch (e) {
  console.error('sha256hex failed', e);
  process.exit(1);
}

console.log('All tests passed');
