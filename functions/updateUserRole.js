const functions = require('firebase-functions');
const admin = require('firebase-admin');
const db = admin.firestore();
const logAudit = require('./logAudit');

exports.updateUserRole = functions.https.onCall(async (data, context) => {
  if (!context.auth || (context.auth.token.role !== 'superadmin' && context.auth.token.role !== 'admin')) {
    throw new functions.https.HttpsError('permission-denied', 'Superadmin required');
  }
  const { targetUid, newRole, adminEvents = [] } = data || {};
  if (!targetUid || !newRole) throw new functions.https.HttpsError('invalid-argument', 'Missing params');
  // Update users collection
  const userRef = db.collection('users').doc(targetUid);
  await userRef.set({ uid: targetUid, role: newRole, adminEvents, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  // Update custom claims
  try {
    await admin.auth().setCustomUserClaims(targetUid, { role: newRole, adminEvents });
  } catch (e) {
    console.warn('Failed to set custom claims', e.message || e);
  }
  // Audit
  try {
    await logAudit({ action: 'ROLE_UPDATED', actorId: context.auth.uid, resourceId: targetUid, details: { newRole, adminEvents } });
  } catch (e) {
    console.warn('Failed to write role audit', e.message || e);
  }
  return { ok: true };
});
