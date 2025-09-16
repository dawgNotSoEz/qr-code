const functions = require('firebase-functions');
const admin = require('firebase-admin');
const QRCode = require('qrcode');
const sgMail = require('@sendgrid/mail');
const { makeUid, sha256hex } = require('./utils');

const db = admin.firestore();
const storage = admin.storage();

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// utils.makeUid and utils.sha256hex imported for testability


const twilioEnabled = process.env.SEND_SMS === 'true';
let twilioClient = null;
if (twilioEnabled && process.env.TWILIO_SID && process.env.TWILIO_AUTH_TOKEN) {
  twilioClient = require('twilio')(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
}

const logAudit = require('./logAudit');
const fetch = require('node-fetch');

exports.registerParticipant = functions.https.onCall(async (data, context) => {
  // data: { name, registrationNumber, phone, email, branch, year, recaptchaToken, eventId, eventCode }
  const { name, registrationNumber, phone, email, branch, year, recaptchaToken, eventId, eventCode } = data;
  if (!name || !registrationNumber || !phone || !email) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
  }

  // Verify reCAPTCHA token
  if (!recaptchaToken) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing reCAPTCHA token');
  }
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  const verifyUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${secret}&response=${recaptchaToken}`;
  const verifyResp = await fetch(verifyUrl, { method: 'POST' });
  const verifyData = await verifyResp.json();
  if (!verifyData.success) {
    throw new functions.https.HttpsError('permission-denied', 'reCAPTCHA failed');
  }

  // Transaction for duplicate protection (scoped to event if eventId provided)
  let partRef, uid;
  await db.runTransaction(async (t) => {
    let dupQuery = db.collection('participants').where('registrationNumber', '==', registrationNumber).where('phone', '==', phone);
    if (eventId) dupQuery = dupQuery.where('eventId', '==', eventId);
    const dupSnap = await t.get(dupQuery);
    if (!dupSnap.empty) {
      throw new functions.https.HttpsError('already-exists', 'Duplicate registration');
    }
    partRef = db.collection('participants').doc();
    t.set(partRef, { name, registrationNumber, phone, email, branch, year, eventId: eventId || null, createdAt: admin.firestore.FieldValue.serverTimestamp() });
    const code = (eventCode || process.env.EVENT_INITIAL || 'E').toUpperCase();
    uid = `${code}-${makeUid(code, registrationNumber)}`;
    t.set(db.collection('uids').doc(uid), { uid, participantId: partRef.id, registrationNumber, eventId: eventId || null, eventCode: code, createdAt: admin.firestore.FieldValue.serverTimestamp(), isUsed: false });
  });

  // Generate QR data URI
  const qrText = uid;
  const dataUrl = await QRCode.toDataURL(qrText);

  // Upload QR to storage
  const bucket = storage.bucket(process.env.GCLOUD_STORAGE_BUCKET || (admin.app().options.storageBucket));
  const file = bucket.file(`qrcodes/${uid}.png`);
  const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
  await file.save(buffer, { metadata: { contentType: 'image/png' } });

  // Create signed URL valid for RETENTION_QR_DAYS (default 2 days)
  const expires = Date.now() + (parseInt(process.env.RETENTION_QR_DAYS || '2', 10) * 24 * 60 * 60 * 1000);
  const [signedUrl] = await file.getSignedUrl({ action: 'read', expires: expires });

  // Email/SMS notification
  let emailSent = false, smsSent = false;
  if (process.env.SENDGRID_ENABLED === 'true' && process.env.SENDGRID_API_KEY && process.env.FROM_EMAIL) {
    const msg = {
      to: email,
      from: process.env.FROM_EMAIL,
      subject: `${process.env.EVENT_NAME || 'Event'} - Registration Confirmation`,
      html: `<p>Hi ${name},</p><p>Your UID: <b>${uid}</b></p><p>Venue: ${process.env.EVENT_VENUE || ''}</p><p><img src="${signedUrl}" alt="QR" /></p>`
    };
    try {
      await sgMail.send(msg);
      emailSent = true;
    } catch (e) {
      // Store failed email for retry
      await db.collection('pendingEmails').add({ email, uid, msg, error: e.message, createdAt: admin.firestore.FieldValue.serverTimestamp() });
    }
  }

  if (twilioEnabled && twilioClient && process.env.FROM_NUMBER) {
    try {
      await twilioClient.messages.create({
        body: `Your UID: ${uid}. QR: ${signedUrl}`,
        from: process.env.FROM_NUMBER,
        to: phone
      });
      smsSent = true;
    } catch (e) {
      // Optionally log SMS failure
    }
  }

  // Audit log: REGISTRATION_CREATED
  try {
    await logAudit({ action: 'REGISTRATION_CREATED', actorId: email, resourceId: partRef.id, details: { registrationNumber, phone, eventId: eventId || null } });
  } catch (e) {
    console.warn('Failed to write registration audit log', e.message || e);
  }

  return { uid, participantId: partRef.id, qrUrl: signedUrl, emailSent, smsSent };
});
