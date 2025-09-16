const functions = require('firebase-functions');
const admin = require('firebase-admin');
const logAudit = require('./logAudit');

const db = admin.firestore();

exports.adminLogin = functions.https.onCall(async (data, context) => {
  const { email, success, reason } = data || {};
  const actorId = (context.auth && context.auth.uid) || email || 'unknown';
  try {
    await logAudit({
      action: 'ADMIN_LOGIN',
      actorId,
      resourceId: actorId,
      details: { email, success: !!success, reason: reason || null }
    });
    return { ok: true };
  } catch (e) {
    console.warn('adminLogin audit failed', e.message || e);
    return { ok: false, error: e.message };
  }
});
