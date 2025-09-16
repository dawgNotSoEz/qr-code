import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth, functions } from '../config/firebase';
import { httpsCallable } from 'firebase/functions';

export default function Login({ onUnlock }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  async function handleLogin() {
    setError(null);
    try {
      const user = await signInWithEmailAndPassword(auth, email, password);
      // call adminLogin callable to log successful login
      try {
        const fn = httpsCallable(functions, 'adminLogin');
        await fn({ email, success: true });
      } catch (e) {
        console.warn('Failed to write admin login audit', e.message || e);
      }
      onUnlock && onUnlock(user.user);
    } catch (err) {
      setError(err.message);
      try {
        const fn = httpsCallable(functions, 'adminLogin');
        await fn({ email, success: false, reason: err.message });
      } catch (e) {
        console.warn('Failed to write admin login audit', e.message || e);
      }
    }
  }

  return (
    <div className="container">
      <h3>Admin Login</h3>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <div>
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="admin email" />
      </div>
      <div>
        <input value={password} onChange={e => setPassword(e.target.value)} placeholder="password" type="password" />
      </div>
      <div style={{ marginTop: 8 }}>
        <button onClick={handleLogin}>Login</button>
      </div>
    </div>
  );
}
