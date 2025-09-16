import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import AdminPanel from './pages/AdminPanel';
import Demo from './pages/Demo';
import NotFound from './pages/NotFound';
import PrivateRoute from './components/PrivateRoute';
import CheckRegistration from './pages/CheckRegistration';
import SyncConflicts from './components/SyncConflicts';
import NavBar from './components/NavBar';

export default function App() {
  return (
    <Router>
      <NavBar />
      <Routes>
  <Route path="/" element={<Home />} />
  <Route path="/demo" element={<Demo />} />
  <Route path="/admin" element={<AdminPanel />} />
  <Route path="/dashboard" element={<PrivateRoute><AdminPanel /></PrivateRoute>} />
  <Route path="/sync-conflicts" element={<PrivateRoute><SyncConflicts /></PrivateRoute>} />
  <Route path="/check" element={<CheckRegistration />} />
  <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
