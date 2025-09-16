# Environment Variables

Client (.env.local)
- REACT_APP_FIREBASE_API_KEY
- REACT_APP_FIREBASE_AUTH_DOMAIN
- REACT_APP_FIREBASE_PROJECT_ID
- REACT_APP_FIREBASE_STORAGE_BUCKET
- REACT_APP_FIREBASE_MESSAGING_SENDER_ID
- REACT_APP_FIREBASE_APP_ID
- REACT_APP_RECAPTCHA_SITE_KEY

Functions (.env / project config / GitHub Secrets)
- SENDGRID_API_KEY - (optional) SendGrid API key
- FROM_EMAIL - sender email for SendGrid
- SENDGRID_ENABLED - 'true' to enable
- SEND_SMS - 'true' to enable Twilio
- TWILIO_SID, TWILIO_AUTH_TOKEN, FROM_NUMBER - Twilio creds
- RECAPTCHA_SECRET_KEY - server-side reCAPTCHA secret
- GCLOUD_STORAGE_BUCKET - optional storage bucket
- RETENTION_QR_DAYS - how long QR signed urls remain valid
- EVENT_INITIAL - default event code prefix
- WEBHOOK_URL - optional webhook endpoint for integrations
- WEBHOOK_SECRET - HMAC secret used to sign webhook payloads
- GOOGLE_SHEET_ID - (optional) Google Sheet ID used for sync
- SAML_METADATA_URL - (optional) SAML provider metadata URL
- SAML_ENTITY_ID - (optional) SAML entity ID

Other secrets (GitHub Actions)
- FIREBASE_TOKEN - for firebase deploy
- SENDGRID_API_KEY
- TWILIO_SID, TWILIO_AUTH_TOKEN
- WEBHOOK_SECRET
- GOOGLE_SERVICE_ACCOUNT_JSON - base64-encoded service account JSON for Sheets integration

Note: Enable Firestore TTL on `auditLogs` collection using field `expiresAt` for automatic deletion after 90 days.
