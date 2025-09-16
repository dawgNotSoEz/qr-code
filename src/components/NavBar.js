import React from 'react';
import { Link } from 'react-router-dom';

export default function NavBar() {
  return (
    <div style={{ background: '#1976d2', color: '#fff', padding: '8px 16px' }}>
      <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ fontWeight: '600' }}>Event QR</div>
        <nav style={{ display: 'flex', gap: 8 }}>
          <Link to="/" style={{ color: '#fff', textDecoration: 'none' }}>Home</Link>
          <Link to="/demo" style={{ color: '#fff', textDecoration: 'none' }}>Demo</Link>
          <Link to="/check" style={{ color: '#fff', textDecoration: 'none' }}>Check</Link>
          <Link to="/admin" style={{ color: '#fff', textDecoration: 'none' }}>Admin</Link>
        </nav>
      </div>
    </div>
  );
}
