const functions = require('firebase-functions');
const admin = require('firebase-admin');
const fetch = require('node-fetch');
const db = admin.firestore();

const BACKOFF = [60 * 1000, 5 * 60 * 1000, 30 * 60 * 1000, 6 * 60 * 60 * 1000];

exports.retryFailedJobs = functions.pubsub.schedule('every 1 minutes').onRun(async (context) => {
  const now = admin.firestore.Timestamp.now();
  const q = db.collection('failedJobs').where('status', '==', 'pending').where('nextAttemptAt', '<=', now);
  const snap = await q.get();
  for (const doc of snap.docs) {
    const job = doc.data();
    try {
      if (job.type === 'webhook') {
        const res = await fetch(job.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Signature': job.signature || '' }, body: JSON.stringify(job.payload) });
        if (res.ok) {
          await doc.ref.update({ status: 'done', completedAt: admin.firestore.FieldValue.serverTimestamp() });
          continue;
        } else {
          throw new Error('non-2xx');
        }
      }
      // other job types
    } catch (e) {
      const attempts = (job.attempts || 0) + 1;
      const next = BACKOFF[Math.min(attempts - 1, BACKOFF.length - 1)];
      await doc.ref.update({ attempts, lastError: (e.message || e).toString(), nextAttemptAt: admin.firestore.Timestamp.fromMillis(Date.now() + next) });
      if (attempts > BACKOFF.length) {
        await doc.ref.update({ status: 'dead' });
      }
    }
  }
  return { ok: true };
});
