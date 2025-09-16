const admin = require('firebase-admin');

module.exports = async function logAudit({ action, actorId, resourceId = null, details = {} }) {
  const db = admin.firestore();
  const now = admin.firestore.Timestamp.now();
  const expiresAt = admin.firestore.Timestamp.fromMillis(now.toMillis() + 90 * 24 * 60 * 60 * 1000);
  const entry = {
    action,
    actorId: actorId || 'system',
    resourceId,
    details,
    timestamp: now,
    expiresAt,
  };
  await db.collection('auditLogs').add(entry);
};
