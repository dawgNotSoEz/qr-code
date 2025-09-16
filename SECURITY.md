# Security Policies & Procedures

## QR Regeneration Quota
Purpose: Prevent abuse or accidental flooding of QR regeneration which can overwrite files and invalidate previously distributed QR images.

Policy:
- Each UID may be regenerated a maximum of 3 times within any rolling 1-hour window.
- Regen attempts are recorded in Firestore under `uidMetadata/{uid}` as `regenAttempts` (array of server timestamps) and `lastRegenAt`.
- If the quota is exceeded:
  - The regenerate operation will be blocked server-side.
  - An audit entry with action `QR_REGEN_QUOTA_EXCEEDED` will be written to `auditLogs` with actorId, resourceId (uid), and details including the regenCountLastHour.
  - The client will receive an error and should display: "Limit reached, try later (maximum of 3 QR regenerations per hour)."

Implementation notes:
- Server-side enforcement is canonical. Clients must call the `regenerateQr` callable and should not attempt to write UID or QR storage directly.
- Quota check is performed inside a Firestore transaction to avoid race conditions.
- Regen attempts older than 1 hour are pruned from `regenAttempts` to limit storage growth.

Operational procedures:
- If an admin legitimately needs an override, a SuperAdmin may perform a manual intervention (create an override via a secure admin tool) — this operation must be audited.
- Monitor the metric `QR_REGEN_QUOTA_EXCEEDED` in logs; frequent quota triggers may indicate malicious activity.

Other security notes:
- All admin actions should be logged to `auditLogs` with `expiresAt` set for TTL.
- Role hierarchy and access control are enforced server-side and in Firestore rules.

