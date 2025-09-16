import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where, orderBy, limit, startAfter } from 'firebase/firestore';
import { db } from '../config/firebase';
import Papa from 'papaparse';
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, BarChart, Bar } from 'recharts';
import ParticipantActions from './ParticipantActions';

export default function Dashboard() {
  const [participants, setParticipants] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [attendance, setAttendance] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [filterReg, setFilterReg] = useState('');
  const [filterStart, setFilterStart] = useState('');
  const [filterEnd, setFilterEnd] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [pageSize] = useState(50);
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    async function loadParticipantsAndEvents() {
      const eCol = collection(db, 'events');
      const eSnap = await getDocs(eCol);
      setEvents(eSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      const pCol = collection(db, 'participants');
      const pSnap = await getDocs(pCol);
      setParticipants(pSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
    loadParticipantsAndEvents();
  }, []);

  async function loadAttendance(reset = false) {
    let q = query(collection(db, 'attendance'), orderBy('timestamp', sortAsc ? 'asc' : 'desc'), limit(pageSize));
    if (selectedEvent) {
      q = query(q, where('eventId', '==', selectedEvent));
    }
    if (lastDoc && !reset) {
      q = query(q, startAfter(lastDoc));
    }
    if (filterReg) {
      q = query(q, where('registrationNumber', '==', filterReg));
    }
    if (filterStart) {
      q = query(q, where('timestamp', '>=', new Date(filterStart)));
    }
    if (filterEnd) {
      q = query(q, where('timestamp', '<=', new Date(filterEnd)));
    }
    const aSnap = await getDocs(q);
    const docs = aSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    setAttendance(reset ? docs : [...attendance, ...docs]);
    setLastDoc(aSnap.docs[aSnap.docs.length - 1] || null);
    setHasMore(aSnap.docs.length === pageSize);
  }

  useEffect(() => {
    loadAttendance(true);
    // eslint-disable-next-line
  }, [sortAsc, filterReg, filterStart, filterEnd, selectedEvent]);

  useEffect(() => {
    async function loadAnalytics() {
      if (!selectedEvent) { setAnalytics(null); return; }
      const q = query(collection(db, 'analyticsSnapshots'), where('eventId', '==', selectedEvent), orderBy('collectedAt', 'desc'), limit(30));
      const snap = await getDocs(q);
      if (!snap.empty) setAnalytics(snap.docs.map(d => d.data()));
      else setAnalytics(null);
    }
    loadAnalytics();
  }, [selectedEvent]);

  // Stats
  const totalParticipants = participants.length;
  const totalAttendance = attendance.length;
  const noShow = totalParticipants - totalAttendance;

  // Export filtered
  function exportCsv() {
    const csv = Papa.unparse(attendance.map(a => ({ uid: a.uid, registrationNumber: a.registrationNumber, phone: a.phone, timestamp: a.timestamp }))); 
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'attendance.csv';
    a.click();
  }

  function exportJson() {
    const data = JSON.stringify(attendance, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'attendance.json';
    a.click();
  }

  // Chart data
  const chartData = attendance.map(a => ({
    date: new Date(a.timestamp).toLocaleDateString(),
    count: 1
  }));
  // Aggregate by date
  const dateCounts = chartData.reduce((acc, cur) => {
    acc[cur.date] = (acc[cur.date] || 0) + 1;
    return acc;
  }, {});
  const chartAgg = Object.entries(dateCounts).map(([date, count]) => ({ date, count }));

  return (
    <div className="container">
      <h3>Admin Dashboard</h3>
      <div style={{ marginBottom: 12 }}>
        <label>Event: </label>
        <select value={selectedEvent} onChange={e => setSelectedEvent(e.target.value)}>
          <option value="">All Events</option>
          {events.map(ev => <option key={ev.id} value={ev.id}>{ev.name} ({ev.eventCode})</option>)}
        </select>
        {selectedEvent && <button style={{ marginLeft: 12 }} onClick={async () => {
          if (!window.confirm('End this event and archive participants/UIDs? This is irreversible. Continue?')) return;
          try {
            const fn = (await import('firebase/functions')).httpsCallable;
            const { functions } = await import('../config/firebase');
            const call = fn(functions, 'endEvent');
            const res = await call({ eventId: selectedEvent });
            alert('Event archived: ' + JSON.stringify(res.data.archived));
            window.location.reload();
          } catch (e) {
            alert('Failed to end event: ' + (e.message || e));
          }
        }}>End Event & Archive</button>}
      </div>
      <div style={{ display: 'flex', gap: 24, marginBottom: 24 }}>
        <div style={{ background: '#e3f2fd', padding: 16, borderRadius: 8 }}>
          <div>Total Participants</div>
          <div style={{ fontSize: 24 }}>{totalParticipants}</div>
        </div>
        <div style={{ background: '#c8e6c9', padding: 16, borderRadius: 8 }}>
          <div>Total Attendance</div>
          <div style={{ fontSize: 24 }}>{totalAttendance}</div>
        </div>
        <div style={{ background: '#ffcdd2', padding: 16, borderRadius: 8 }}>
          <div>No-show Count</div>
          <div style={{ fontSize: 24 }}>{noShow}</div>
        </div>
      </div>

      <div style={{ marginBottom: 24 }}>
        <h4>Attendance Over Time</h4>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={chartAgg}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line type="monotone" dataKey="count" stroke="#1976d2" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={{ marginBottom: 24 }}>
        <h4>Analytics</h4>
        {analytics ? (
          <div style={{ display: 'flex', gap: 24 }}>
            <div style={{ flex: 1 }}>
              <h5>Branch Distribution (latest snapshot)</h5>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={Object.entries(analytics[0].branchCounts || {}).map(([k, v]) => ({ branch: k, count: v }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="branch" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ flex: 1 }}>
              <h5>Year Distribution (latest snapshot)</h5>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={Object.entries(analytics[0].yearCounts || {}).map(([k, v]) => ({ year: k, count: v }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#82ca9d" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div>No analytics snapshots for selected event.</div>
        )}
      </div>

      <div style={{ marginBottom: 24 }}>
        <h4>Filters</h4>
        <input placeholder="Registration Number" value={filterReg} onChange={e => setFilterReg(e.target.value)} />
        <input type="date" value={filterStart} onChange={e => setFilterStart(e.target.value)} style={{ marginLeft: 8 }} />
        <input type="date" value={filterEnd} onChange={e => setFilterEnd(e.target.value)} style={{ marginLeft: 8 }} />
        <button onClick={() => setSortAsc(s => !s)} style={{ marginLeft: 8 }}>Sort {sortAsc ? 'Asc' : 'Desc'}</button>
      </div>

      <div style={{ marginBottom: 24 }}>
        <h4>Participants</h4>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Reg No</th>
              <th>Phone</th>
              <th>Event</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {participants.filter(p => !selectedEvent || p.eventId === selectedEvent).map(p => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.registrationNumber}</td>
                <td>{p.phone}</td>
                <td>{(events.find(e => e.id === p.eventId) || {}).name || '—'}</td>
                <td><ParticipantActions participant={p} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginBottom: 24 }}>
        <button onClick={exportCsv}>Export CSV (filtered)</button>
        <button onClick={exportJson} style={{ marginLeft: 8 }}>Export JSON (filtered)</button>
        {selectedEvent && (
          <>
            <button style={{ marginLeft: 8 }} onClick={async () => {
              try {
                const { functions } = await import('../config/firebase');
                const fn = (await import('firebase/functions')).httpsCallable;
                const call = fn(functions, 'exportAnalytics');
                const res = await call({ eventId: selectedEvent, type: 'csv', startDate: filterStart || null, endDate: filterEnd || null });
                if (res.data && res.data.url) window.open(res.data.url, '_blank');
                else alert('No URL returned');
              } catch (e) {
                // Firebase functions HttpsError will include code
                const code = e.code || (e.message && e.message.includes('permission-denied') ? 'permission-denied' : null);
                if (code === 'permission-denied') {
                  alert('You do not have permission to export reports for this event.');
                } else {
                  alert('Failed to request CSV: ' + (e.message || e));
                }
              }
            }}>Download Report (CSV)</button>
            <button style={{ marginLeft: 8 }} onClick={async () => {
              try {
                const { functions } = await import('../config/firebase');
                const fn = (await import('firebase/functions')).httpsCallable;
                const call = fn(functions, 'exportAnalytics');
                const res = await call({ eventId: selectedEvent, type: 'pdf', startDate: filterStart || null, endDate: filterEnd || null });
                if (res.data && res.data.url) window.open(res.data.url, '_blank');
                else alert('No URL returned');
              } catch (e) {
                const code = e.code || (e.message && e.message.includes('permission-denied') ? 'permission-denied' : null);
                if (code === 'permission-denied') {
                  alert('You do not have permission to export reports for this event.');
                } else {
                  alert('Failed to request PDF: ' + (e.message || e));
                }
              }
            }}>Download Report (PDF)</button>
          </>
        )}
      </div>

      <div>
        <h4>Attendance</h4>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th>UID</th>
              <th>Registration Number</th>
              <th>Phone</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {attendance.map(a => (
              <tr key={a.id}>
                <td>{a.uid}</td>
                <td>{a.registrationNumber}</td>
                <td>{a.phone}</td>
                <td>{a.timestamp}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {hasMore && <button onClick={() => loadAttendance(false)} style={{ marginTop: 12 }}>Load More</button>}
      </div>
    </div>
  );
}
