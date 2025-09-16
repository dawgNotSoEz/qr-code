import React, { useEffect, useState } from 'react';
import { collection, query, where, orderBy, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';

export default function SyncConflicts() {
  const [user] = useAuthState(auth);
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      const q = query(collection(db, 'syncConflicts'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      if (!mounted) return;
      setConflicts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }
    load();
    return () => { mounted = false; };
  }, []);

  async function resolveConflict(id) {
    if (!user) return alert('Must be signed in');
    const ref = doc(db, 'syncConflicts', id);
    try {
      await updateDoc(ref, { resolved: true, resolvedAt: new Date(), resolvedBy: user.uid });
      setConflicts(conflicts.map(c => c.id === id ? { ...c, resolved: true } : c));
    } catch (e) {
      alert('Failed to resolve: ' + (e.message || e));
    }
  }

  if (loading) return <div>Loading conflicts...</div>;

  return (
    <div className="container">
      <h3>Offline Sync Conflicts</h3>
      <p>Review conflicts produced by offline scan syncs. Resolve items to mark them handled.</p>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>Scan ID</th>
            <th>Conflict Reason</th>
            <th>Local Data</th>
            <th>Server Data</th>
            <th>Timestamp</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {conflicts.map(c => (
            <tr key={c.id} style={{ background: c.resolved ? '#f6f6f6' : 'transparent' }}>
              <td>{c.id}</td>
              <td>{c.reason || c.conflictReason || 'conflict'}</td>
              <td><pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(c.localData || c.local || {}, null, 2)}</pre></td>
              <td><pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(c.serverData || c.server || {}, null, 2)}</pre></td>
              <td>{(c.createdAt && c.createdAt.toDate) ? c.createdAt.toDate().toLocaleString() : (c.createdAt ? new Date(c.createdAt).toLocaleString() : '')}</td>
              <td>
                {c.resolved ? <span>Resolved</span> : <button onClick={() => { if (window.confirm('Mark this conflict as resolved?')) resolveConflict(c.id); }}>Resolve</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
