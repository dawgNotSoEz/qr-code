const admin = require('firebase-admin');
admin.initializeApp();

exports.registerParticipant = require('./registerParticipant').registerParticipant;
exports.scanUid = require('./scanUid').scanUid;
exports.cleanupHandler = require('./cleanupHandler').cleanupHandler;
