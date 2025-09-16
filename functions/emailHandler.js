// Sends email using SendGrid (server-side)
const functions = require('firebase-functions');

module.exports = functions.https.onRequest((req, res) => {
  res.json({ message: 'emailHandler placeholder' });
});
