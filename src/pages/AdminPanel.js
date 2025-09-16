import React, { useEffect, useState } from 'react';
import Login from '../components/Login';
import Dashboard from '../components/Dashboard';
import Scanner from '../components/Scanner';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../config/firebase';

export default function AdminPanel() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return unsub;
  }, []);

  if (!auth) return (
    <div className="container">
      <h3>Admin (disabled)</h3>
      <p>Firebase client is not configured. To enable admin features, set Firebase env vars in <code>.env.local</code> and restart the dev server.</p>
      <p>Meanwhile try the <a href="/demo">Demo</a> or <a href="/">Home</a>.</p>
    </div>
  );

  if (!user) return <Login onUnlock={(u) => setUser(u)} />;

  return (
    <div>
      <div style={{ padding: 12 }}>
        <button onClick={() => signOut(auth)}>Sign out</button>
      </div>
      <Dashboard />
      <Scanner />
    </div>
  );
}
