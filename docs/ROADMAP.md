# Roadmap & Phase Progress

Phases 0-10: Core features (scaffolding, registration, QR generation, scanning, dashboard, email + retry, reCAPTCHA, CI/CD)

Phase 9: Audit logging
- REGISTRATION_CREATED: wired
- ADMIN_LOGIN: wired
- ATTENDANCE_MARKED: wired
- QR_REGENERATED: wired
- ROLE_UPDATED: wired via updateUserRole
- TTL: `expiresAt` field added; enable TTL in Firestore console for `auditLogs`

Phase 11: Multi-event support
- `events` collection added
- registerParticipant and scanUid made event-aware; UID prefixed with eventCode
- Dashboard event filter UI added
- Firestore rules updated to scope admin access by event

Phase 12: Analytics
- `snapshotAnalytics` scheduled function added
- Dashboard shows branch/year charts from `analyticsSnapshots`

Phase 13: Offline-first scanner
- Service Worker scaffold added (`public/sw.js`)
- IndexedDB helpers in `src/utils/offlineScans.js`
- Scanner stores offline scans and syncs automatically

Phase 14: Role management & user directory
- `users` collection and `updateUserRole` callable added
- UserManagement UI added (superadmin only)
- PrivateRoute updated to enforce RBAC via token claims

Phase 15: Enterprise integrations
- Webhook sender function `sendWebhook.js` added (fires on participants/attendance creates)
- `syncToSheets.js` scaffold added for Google Sheets integration
- SAML/OIDC hooks: environment variables added; actual provider setup requires Firebase console configuration

Next steps / nice-to-have
- Enable Firestore TTL on `auditLogs` (console step)
- Add unit tests and CI test runners (some test scaffolds added in functions/tests)
- Add complete Google Sheets sync implementation and SAML metadata configuration

