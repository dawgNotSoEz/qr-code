const functions = require('firebase-functions');
const admin = require('firebase-admin');
const db = admin.firestore();
const logAudit = require('./logAudit');

// Daily scheduled function that aggregates attendance & demographics per event
exports.snapshotAnalytics = functions.pubsub.schedule('every 24 hours').onRun(async (context) => {
  const now = admin.firestore.Timestamp.now();
  const eventsSnap = await db.collection('events').get();
  const results = [];
  for (const evDoc of eventsSnap.docs) {
    const ev = evDoc.data();
    const eventId = evDoc.id;
    // total registered
    const regSnap = await db.collection('participants').where('eventId', '==', eventId).get();
    const totalRegistered = regSnap.size;
    // total attended (count attendance docs for event)
    const attSnap = await db.collection('attendance').where('eventId', '==', eventId).get();
    const totalAttended = attSnap.size;
    // demographics - group by branch and year
    const branchCounts = {};
    const yearCounts = {};
    regSnap.docs.forEach(d => {
      const data = d.data();
      branchCounts[data.branch || 'Unknown'] = (branchCounts[data.branch || 'Unknown'] || 0) + 1;
      yearCounts[data.year || 'Unknown'] = (yearCounts[data.year || 'Unknown'] || 0) + 1;
    });

    const snapshot = {
      eventId,
      collectedAt: now,
      totalRegistered,
      totalAttended,
      checkinRate: totalRegistered ? (totalAttended / totalRegistered) : 0,
      branchCounts,
      yearCounts,
    };
    await db.collection('analyticsSnapshots').add(snapshot);
    results.push(snapshot);
  }
  try {
    await logAudit({ action: 'ANALYTICS_SNAPSHOT', actorId: 'system', resourceId: null, details: { count: results.length } });
  } catch (e) {
    console.warn('Failed to write analytics audit', e.message || e);
  }
  return { ok: true, count: results.length };
});
