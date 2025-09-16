# Deploy & CI/CD

We use GitHub Actions to build and deploy the Firebase project.

Secrets required in GitHub repository:
- FIREBASE_TOKEN
- SENDGRID_API_KEY (optional)
- TWILIO_SID, TWILIO_AUTH_TOKEN (optional)
- WEBHOOK_SECRET (optional)
- GOOGLE_SERVICE_ACCOUNT_JSON (optional)

Enable Firestore TTL for `auditLogs` collection using `expiresAt` field.

To deploy manually from local:
1. Install Firebase CLI and login: `firebase login`
2. Set project: `firebase use <projectId>`
3. Deploy functions and hosting: `firebase deploy --only functions,hosting`

CI workflow automatically runs tests, builds, and deploys on push to main when configured.
