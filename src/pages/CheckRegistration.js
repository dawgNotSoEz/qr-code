import React, { useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';

export default function CheckRegistration() {
  const [regNo, setRegNo] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleCheck(e) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const col = collection(db, 'participants');
    const q = query(col, where('registrationNumber', '==', regNo));
    const snap = await getDocs(q);
    setResult(snap.empty ? 'Not registered' : 'Registered');
    setLoading(false);
  }

  return (
    <div className="container">
      <h2>Check Registration</h2>
      <form onSubmit={handleCheck}>
        <input value={regNo} onChange={e => setRegNo(e.target.value)} placeholder="Registration Number" />
        <button type="submit" disabled={loading}>Check</button>
      </form>
      {result && <div style={{ marginTop: 12 }}>{result}</div>}
    </div>
  );
}
