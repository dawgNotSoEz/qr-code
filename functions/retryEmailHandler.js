const functions = require('firebase-functions');
const admin = require('firebase-admin');
const sgMail = require('@sendgrid/mail');

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

const db = admin.firestore();

exports.retryEmailHandler = functions.pubsub.schedule('every 10 minutes').onRun(async (context) => {
  const snap = await db.collection('pendingEmails').get();
  for (const doc of snap.docs) {
    const { email, msg } = doc.data();
    try {
      await sgMail.send(msg);
      await doc.ref.delete();
    } catch (e) {
      // Optionally update error field
      await doc.ref.update({ error: e.message, lastTried: admin.firestore.FieldValue.serverTimestamp() });
    }
  }
  return null;
});
