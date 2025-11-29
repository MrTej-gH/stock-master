// frontend/src/pages/Admin.jsx
import React, { useEffect, useState } from 'react';
import API from '../api';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // track per-row operations (role update / delete)
  const [busyRows, setBusyRows] = useState({});

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    API.getUsers()
      .then(r => {
        if (!mounted) return;
        setUsers(Array.isArray(r.data) ? r.data : []);
      })
      .catch(err => {
        console.error('Failed to load users', err);
        if (!mounted) return;
        setError('Failed to load users. Try again later.');
        setUsers([]);
      })
      .finally(() => mounted && setLoading(false));

    return () => { mounted = false; };
  }, []);

  // helper to flip busy state for a row id
  function setRowBusy(id, v) {
    setBusyRows(prev => ({ ...prev, [id]: v }));
  }

  async function changeRole(id, newRole) {
    if (!id) return;
    // store previous role (to revert if API fails)
    const prevRole = users.find(u => u._id === id)?.role ?? 'manager';

    // optimistic UI update
    setUsers(prev => prev.map(u => (u._id === id ? { ...u, role: newRole } : u)));
    setRowBusy(id, true);

    try {
      // assume API.updateUserRole returns a promise
      await API.updateUserRole(id, newRole);
      // success — keep optimistic change
    } catch (err) {
      console.error('changeRole failed', err);
      // revert UI
      setUsers(prev => prev.map(u => (u._id === id ? { ...u, role: prevRole } : u)));
      alert('Failed to update role. Please try again.');
    } finally {
      setRowBusy(id, false);
    }
  }

  async function deleteUser(id) {
    if (!id) return;
    const ok = window.confirm('Delete user? This cannot be undone.');
    if (!ok) return;

    // optimistic remove: keep copy to revert if needed
    const backup = users;
    setUsers(prev => prev.filter(u => u._id !== id));
    setRowBusy(id, true);

    try {
      await API.deleteUser(id);
      // success — already removed
    } catch (err) {
      console.error('deleteUser failed', err);
      alert('Failed to delete user. Try again.');
      // revert
      setUsers(backup);
    } finally {
      setRowBusy(id, false);
    }
  }

  if (loading) return <div>Loading users...</div>;
  if (error) return <div className="text-red-600">{error}</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Admin — User Management</h1>

      <div className="bg-white rounded shadow overflow-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-gray-50">
            <tr>
              <th className="p-2 text-left">Email</th>
              <th className="p-2">Role</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>

          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan={3} className="p-4 text-center text-gray-600">No users found</td>
              </tr>
            )}

            {users.map(u => {
              const id = u._id;
              const busy = !!busyRows[id];
              const roleValue = u.role ?? 'manager';

              return (
                <tr key={id || Math.random()} className="border-b hover:bg-gray-50">
                  <td className="p-2">{u.email || <span className="text-gray-500">—</span>}</td>

                  <td className="p-2">
                    <select
                      value={roleValue}
                      onChange={e => changeRole(id, e.target.value)}
                      className={`border p-1 rounded ${busy ? 'opacity-60 cursor-not-allowed' : ''}`}
                      disabled={busy}
                      aria-label={`Change role for ${u.email}`}
                    >
                      <option value="admin">admin</option>
                      <option value="manager">manager</option>
                      <option value="staff">staff</option>
                    </select>
                  </td>

                  <td className="p-2">
                    <button
                      onClick={() => deleteUser(id)}
                      className={`text-red-600 hover:underline ${busy ? 'opacity-60 cursor-not-allowed' : ''}`}
                      disabled={busy}
                      aria-disabled={busy}
                      aria-label={`Delete user ${u.email}`}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
