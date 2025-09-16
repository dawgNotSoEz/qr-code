import React, { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db, functions } from '../config/firebase';
import { httpsCallable } from 'firebase/functions';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const uSnap = await getDocs(collection(db, 'users'));
      setUsers(uSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }
    load();
  }, []);

  async function changeRole(uid, role) {
    const fn = httpsCallable(functions, 'updateUserRole');
    await fn({ targetUid: uid, newRole: role });
    // naive refresh
    const uSnap = await getDocs(collection(db, 'users'));
    setUsers(uSnap.docs.map(d => ({ id: d.id, ...d.data() })));
  }

  if (loading) return <div>Loading users...</div>;
  return (
    <div>
      <h4>User Management</h4>
      <table>
        <thead><tr><th>Email/UID</th><th>Role</th><th>Action</th></tr></thead>
        <tbody>
          {users.map(u => (
            <tr key={u.uid}>
              <td>{u.email || u.uid}</td>
              <td>{u.role}</td>
              <td>
                <button onClick={() => changeRole(u.uid, 'scanner')}>Make Scanner</button>
                <button onClick={() => changeRole(u.uid, 'admin')}>Make Admin</button>
                <button onClick={() => changeRole(u.uid, 'superadmin')}>Make Superadmin</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
