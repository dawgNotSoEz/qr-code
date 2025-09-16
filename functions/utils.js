const crypto = require('crypto');
const admin = require('firebase-admin');

function sha256hex(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function makeUid(eventInitial, regNo) {
  const now = new Date();
  const dateStr = now.toISOString().replace(/[^0-9]/g, '');
  const dateFirst = dateStr.charAt(0) || '0';
  const dateLast = dateStr.charAt(dateStr.length - 1) || '0';
  const hash = sha256hex(regNo).slice(0, 3).toUpperCase();
  return `${eventInitial}${dateFirst}${hash}${dateLast}`;
}

module.exports = { sha256hex, makeUid };
