const functions = require('firebase-functions');
const { google } = require('googleapis');
const admin = require('firebase-admin');

// Placeholder: requires GOOGLE_SERVICE_ACCOUNT credentials and GOOGLE_SHEET_ID in env
exports.syncToSheets = functions.firestore.document('{col}/{id}').onWrite(async (change, context) => {
  // This is a scaffold; implement mapping to sheet as needed.
  console.log('SyncToSheets trigger for', context.params);
  return null;
});
