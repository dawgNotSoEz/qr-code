const functions = require('firebase-functions');
const admin = require('firebase-admin');
const db = admin.firestore();
const logAudit = require('./logAudit');

exports.createEvent = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  if (!context.auth.token || (context.auth.token.role !== 'admin' && context.auth.token.role !== 'superadmin')) {
    throw new functions.https.HttpsError('permission-denied', 'Admin only');
  }
  const { name, venue, date, eventCode, status } = data || {};
  if (!name || !date || !eventCode) throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
  const evRef = db.collection('events').doc();
  const ev = { id: evRef.id, name, venue: venue || '', date: new Date(date), eventCode: (eventCode || '').toUpperCase(), createdBy: context.auth.uid, status: status || 'active', createdAt: admin.firestore.FieldValue.serverTimestamp() };
  await evRef.set(ev);
  try {
    await logAudit({ action: 'EVENT_CREATED', actorId: context.auth.uid, resourceId: evRef.id, details: { name, eventCode: ev.eventCode } });
  } catch (e) {
    console.warn('Event audit failed', e.message || e);
  }
  return { ok: true, event: ev };
});
