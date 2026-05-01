import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../utils/AuthContext';
import { api } from '../utils/api';

export default function AdminPanel() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = async () => {
    try {
      const [dashRes, usersRes] = await Promise.all([
        api.getDashboard(),
        api.getUsers('?limit=50'),
      ]);
      setStats(dashRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.updateUserRole(userId, newRole);
      showToast(`Role updated to ${newRole}`);
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleStatus = async (userId) => {
    try {
      const res = await api.toggleUserStatus(userId);
      showToast(res.message);
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="app-layout">
      <nav className="navbar">
        <div className="nav-brand">Task<span style={{ color: 'var(--accent)' }}>Flow</span> <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', fontFamily: 'var(--font-body)' }}>Admin</span></div>
        <div className="nav-right">
          <Link to="/dashboard" className="btn btn-ghost btn-sm">← Dashboard</Link>
          <div className="nav-user">
            <div className="nav-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <span>{user?.name}</span>
            <span className="role-badge admin">admin</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Sign out</button>
        </div>
      </nav>

      {toast && (
        <div style={{
          position: 'fixed', top: '1rem', right: '1rem', zIndex: 9999,
          padding: '0.75rem 1.25rem',
          background: toast.type === 'error' ? 'var(--danger)' : 'var(--success)',
          color: '#fff', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)',
          fontSize: '0.9rem',
        }}>
          {toast.msg}
        </div>
      )}

      <main className="dashboard-content">
        <div className="dashboard-header">
          <div>
            <h1>Admin Panel</h1>
            <p>Manage users, roles, and monitor system health</p>
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <div className="spinner" />
          </div>
        ) : (
          <>
            {/* Stats */}
            {stats && (
              <div className="admin-grid">
                <div className="admin-stat">
                  <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>Total Users</div>
                  <div className="big">{stats.users.total}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>{stats.users.active} active</div>
                </div>
                <div className="admin-stat">
                  <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>Total Tasks</div>
                  <div className="big">{stats.tasks.total}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>across all users</div>
                </div>
                <div className="admin-stat">
                  <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>Task Status</div>
                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '0.5rem', fontSize: '0.85rem' }}>
                    <div><span style={{ fontWeight: 600 }}>{stats.tasks.byStatus.todo ?? 0}</span> todo</div>
                    <div><span style={{ fontWeight: 600, color: '#1d4ed8' }}>{stats.tasks.byStatus.in_progress ?? 0}</span> active</div>
                    <div><span style={{ fontWeight: 600, color: 'var(--success)' }}>{stats.tasks.byStatus.done ?? 0}</span> done</div>
                  </div>
                </div>
              </div>
            )}

            {/* Users Table */}
            <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>Users ({users.length})</h2>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td style={{ fontWeight: 500 }}>{u.name}</td>
                      <td style={{ color: 'var(--ink-muted)' }}>{u.email}</td>
                      <td>
                        <span className={`role-badge ${u.role}`}>{u.role}</span>
                      </td>
                      <td>
                        <span style={{
                          display: 'inline-block',
                          width: 8, height: 8, borderRadius: '50%',
                          background: u.isActive ? 'var(--success)' : 'var(--danger)',
                          marginRight: 6,
                        }} />
                        {u.isActive ? 'Active' : 'Inactive'}
                      </td>
                      <td style={{ color: 'var(--ink-muted)', fontSize: '0.82rem' }}>
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        {u._id !== user._id ? (
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleRoleChange(u._id, u.role === 'admin' ? 'user' : 'admin')}
                            >
                              {u.role === 'admin' ? '→ User' : '→ Admin'}
                            </button>
                            <button
                              className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-ghost'}`}
                              onClick={() => handleToggleStatus(u._id)}
                            >
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--ink-faint)' }}>You</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
