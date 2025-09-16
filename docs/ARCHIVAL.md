# Event Archival & End Event

This document describes how events are ended and archived.

Flow for ending an event (admin action):
1. Admin clicks "End Event & Archive" in the Dashboard for a selected event.
2. Frontend calls `endEvent` Cloud Function (callable).
3. Server-side `endEvent` actions:
   - Verify caller permission (event admin / admin / superadmin).
   - Set `events/{eventId}.status = 'ending'` and set `endedAt`, `endedBy`.
   - Create `archivedEvents/{eventId}` and copy `participants`, `uids`, and `attendance` into subcollections.
   - Mark original `uids/{uid}` with `status = 'expired'` and `expiredAt`.
   - Set `events/{eventId}.status = 'ended'` and `archivedAt`.
   - Emit audit log `EVENT_ENDED` with counts.
4. Frontend shows success summary with archived counts.

Automated nightly expiration:
- A scheduled function `expireEvents` runs daily and marks events as `expired` if their `endDate` is in the past, and marks associated `uids` as `status: 'expired'`.

Security notes:
- Once event is ended/expired, `scanUid` rejects scans and logs `ATTENDANCE_REJECTED_EVENT_ENDED`.
- Admins should be careful — archiving is intended to be irreversible. SuperAdmin can intervene for exceptional cases.

Operational guidance:
- Archival copies data into `archivedEvents` to enable long-term retention or archival exports.
- For long-term analytics or legal purposes, consider exporting archived event data to BigQuery or GCS.
