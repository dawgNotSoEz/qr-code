import React, { useState } from 'react';
import RegistrationForm from '../components/RegistrationForm';
import QRGenerator from '../components/QRGenerator';

export default function Home() {
  const [payload, setPayload] = useState(null);
  return (
    <div className="container">
      {!payload ? (
        <RegistrationForm onSuccess={p=>setPayload(p)} />
      ) : (
        <QRGenerator payload={payload} />
      )}
    </div>
  );
}
