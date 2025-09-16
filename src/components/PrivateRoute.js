import React, { useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../config/firebase';

export default function PrivateRoute({ children, allowedRoles = ['admin', 'superadmin'] }) {
  const [user, loading] = useAuthState(auth);
  const [role, setRole] = useState(null);
  useEffect(() => {
    let mounted = true;
    async function loadClaims() {
      if (!user) return setRole(null);
      const token = await user.getIdTokenResult();
      if (mounted) setRole(token.claims && token.claims.role ? token.claims.role : null);
    }
    loadClaims();
    return () => { mounted = false; };
  }, [user]);

  // If auth is not configured, show a helpful message instead of attempting to use auth hooks
  if (!auth) {
    return (
      <div className="container">
        <h3>Authentication not configured</h3>
        <p>The Firebase client is not configured in this environment. To access admin features, set the Firebase env vars in <code>.env.local</code> or run the app with emulators configured.</p>
        <p>
          Meanwhile you can try the <Link to="/demo">Demo</Link> page or the <Link to="/">Home</Link> page.
        </p>
      </div>
    );
  }

  if (loading) return null;
  if (!user) return <Navigate to="/admin" replace />;
  if (!role || !allowedRoles.includes(role)) return <Navigate to="/admin" replace />;
  return children;
}