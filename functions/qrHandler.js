// Cloud function to return signed QR URL or validate UID
const functions = require('firebase-functions');

module.exports = functions.https.onRequest((req, res) => {
  res.json({ message: 'qrHandler placeholder' });
});
