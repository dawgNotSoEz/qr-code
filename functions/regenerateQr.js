const functions = require('firebase-functions');
const admin = require('firebase-admin');
const QRCode = require('qrcode');

const db = admin.firestore();
const storage = admin.storage();
const logAudit = require('./logAudit');

exports.regenerateQr = functions.https.onCall(async (data, context) => {
  // Only admin users
  if (!context.auth || (context.auth.token.role !== 'admin' && context.auth.token.role !== 'superadmin')) {
    throw new functions.https.HttpsError('permission-denied', 'Admin only');
  }
  const { participantId, eventId } = data;
  if (!participantId) throw new functions.https.HttpsError('invalid-argument', 'Missing participantId');
  const partDoc = await db.collection('participants').doc(participantId).get();
  if (!partDoc.exists) throw new functions.https.HttpsError('not-found', 'Participant not found');
  const partData = partDoc.data();
  const { registrationNumber } = partData;
  // build UID with event code if available
  const eventCode = (partData.eventCode || data.eventCode || process.env.EVENT_INITIAL || 'E').toUpperCase();
  const uid = `${eventCode}-${registrationNumber}`;

  // Enforce regeneration quota: max 3 regenerations per UID in a rolling 1-hour window.
  const metaRef = db.collection('uidMetadata').doc(uid);

  await db.runTransaction(async (t) => {
    const metaDoc = await t.get(metaRef);
    const now = admin.firestore.Timestamp.now();
    let attempts = [];
    if (metaDoc.exists) {
      const d = metaDoc.data();
      attempts = Array.isArray(d.regenAttempts) ? d.regenAttempts.map(ts => ts) : [];
    }

    // Filter attempts inside last 60 minutes
    const oneHourAgo = admin.firestore.Timestamp.fromMillis(now.toMillis() - (60 * 60 * 1000));
    const recentAttempts = attempts.filter(ts => ts.toMillis ? ts.toMillis() >= oneHourAgo.toMillis() : ts >= oneHourAgo.toMillis());

    if (recentAttempts.length >= 3) {
      // Quota exceeded — log blocked attempt and abort
      try {
        await logAudit({
          action: 'QR_REGEN_QUOTA_EXCEEDED',
          actorId: (context.auth && context.auth.uid) || 'unknown',
          resourceId: uid,
          details: { participantId, eventId: eventId || partData.eventId || null, regenCountLastHour: recentAttempts.length }
        });
      } catch (e) {
        console.warn('Failed to write audit log for regen quota exceeded', e.message || e);
      }
      throw new functions.https.HttpsError('resource-exhausted', 'Regeneration quota exceeded for this UID. Try later.');
    }

    // Otherwise, append attempt timestamp (we will perform actual QR generation after transaction to reduce wasted work)
    const updatedAttempts = [...recentAttempts, now];
    t.set(metaRef, { regenAttempts: updatedAttempts, lastRegenAt: now }, { merge: true });
  });

  // If we reached here, the quota check passed and we recorded this attempt. Proceed with QR generation.
  const qrText = uid;
  const dataUrl = await QRCode.toDataURL(qrText);
  const bucket = storage.bucket(process.env.GCLOUD_STORAGE_BUCKET || (admin.app().options.storageBucket));
  const file = bucket.file(`qrcodes/${uid}.png`);
  const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
  await file.save(buffer, { metadata: { contentType: 'image/png' } });
  await db.collection('uids').doc(uid).set({ uid, participantId, registrationNumber, eventId: eventId || partData.eventId || null, eventCode, createdAt: admin.firestore.FieldValue.serverTimestamp(), isUsed: false }, { merge: true });

  // Audit
  try {
    await logAudit({
      action: 'QR_REGENERATED',
      actorId: (context.auth && context.auth.uid) || 'system',
      resourceId: participantId,
      details: { uid, eventId: eventId || partData.eventId || null }
    });
  } catch (e) {
    console.warn('Failed to write audit log for QR regen:', e.message || e);
  }

  return { uid };
});
