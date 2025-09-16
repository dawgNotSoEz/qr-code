import React, { useState } from 'react';
import { generateRegistrationPayload } from '../services/qrService';
import QRGenerator from '../components/QRGenerator';

export default function Demo() {
  const [payload, setPayload] = useState(null);

  function makeDemo() {
    const sample = generateRegistrationPayload({
      name: 'Demo User',
      email: 'demo@example.com',
      phone: '+911234567890'
    });
    setPayload(sample);
  }

  return (
    <div className="container">
      <div className="hero">
        <div>
          <h2>Interactive Demo</h2>
          <div className="muted">Create a sample registration locally — no Firebase required.</div>
        </div>
      </div>

      <div style={{ marginTop: 14, marginBottom: 12 }}>
        <button className="btn" onClick={makeDemo}>Generate demo QR</button>
        <button className="btn ghost" onClick={() => setPayload(null)} style={{ marginLeft: 8 }}>Reset</button>
      </div>

      {payload ? (
        <QRGenerator payload={payload} />
      ) : (
        <div className="container"><div className="small">Click "Generate demo QR" to see a sample UID and QR link.</div></div>
      )}
    </div>
  );
}
