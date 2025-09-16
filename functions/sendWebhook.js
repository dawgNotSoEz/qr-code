const functions = require('firebase-functions');
const admin = require('firebase-admin');
const fetch = require('node-fetch');
const crypto = require('crypto');

const WEBHOOK_URL = process.env.WEBHOOK_URL || null;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || null;

async function postSigned(url, payload) {
  const body = JSON.stringify(payload);
  const sig = WEBHOOK_SECRET ? crypto.createHmac('sha256', WEBHOOK_SECRET).update(body).digest('hex') : null;
  const headers = { 'Content-Type': 'application/json' };
  if (sig) headers['X-Signature'] = sig;
  return fetch(url, { method: 'POST', headers, body });
}

exports.onParticipantCreated = functions.firestore.document('participants/{pid}').onCreate(async (snap, ctx) => {
  if (!WEBHOOK_URL) return null;
  const payload = { type: 'participant.created', data: snap.data(), id: snap.id, ts: admin.firestore.Timestamp.now() };
  try {
    await postSigned(WEBHOOK_URL, payload);
  } catch (e) {
    console.warn('Webhook post failed, enqueueing for retry', e.message || e);
    // enqueue into failedJobs for later retry
    try {
      await admin.firestore().collection('failedJobs').add({
        type: 'webhook',
        endpoint: WEBHOOK_URL,
        payload,
        signature: WEBHOOK_SECRET ? crypto.createHmac('sha256', WEBHOOK_SECRET).update(JSON.stringify(payload)).digest('hex') : null,
        status: 'pending',
        attempts: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        nextAttemptAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } catch (e2) {
      console.error('Failed to enqueue webhook into failedJobs', e2.message || e2);
    }
  }
  return null;
});

exports.onAttendanceCreated = functions.firestore.document('attendance/{aid}').onCreate(async (snap, ctx) => {
  if (!WEBHOOK_URL) return null;
  const payload = { type: 'attendance.marked', data: snap.data(), id: snap.id, ts: admin.firestore.Timestamp.now() };
  try {
    await postSigned(WEBHOOK_URL, payload);
  } catch (e) {
    console.warn('Webhook post failed, enqueueing for retry', e.message || e);
    try {
      await admin.firestore().collection('failedJobs').add({
        type: 'webhook',
        endpoint: WEBHOOK_URL,
        payload,
        signature: WEBHOOK_SECRET ? crypto.createHmac('sha256', WEBHOOK_SECRET).update(JSON.stringify(payload)).digest('hex') : null,
        status: 'pending',
        attempts: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        nextAttemptAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } catch (e2) {
      console.error('Failed to enqueue webhook into failedJobs', e2.message || e2);
    }
  }
  return null;
});
