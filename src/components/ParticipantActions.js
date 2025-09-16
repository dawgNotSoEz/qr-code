import React, { useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../config/firebase';

export default function ParticipantActions({ participant }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function handleRegenerate() {
    setLoading(true);
    setMessage('');
    try {
      const fn = httpsCallable(functions, 'regenerateQr');
      const resp = await fn({ participantId: participant.id, eventId: participant.eventId });
      setMessage(`QR regenerated: ${resp.data.uid}`);
    } catch (e) {
      // Firestore functions throw error with code which maps to HttpsError
      const code = e.code || (e.data && e.data.code) || null;
      if (code === 'resource-exhausted' || (e.message && e.message.toLowerCase().includes('quota'))) {
        setMessage('Limit reached, try later');
      } else {
        setMessage(e.message || 'Regeneration failed');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button onClick={handleRegenerate} disabled={loading}>Regenerate QR</button>
      {message && <div style={{ color: message.includes('Limit') ? 'orange' : 'green', marginTop: 6 }}>{message}</div>}
    </div>
  );
}
