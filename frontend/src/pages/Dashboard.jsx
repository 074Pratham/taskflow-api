import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../utils/AuthContext';
import { api } from '../utils/api';
import TaskModal from '../components/TaskModal';

const statusLabel = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | task object
  const [toast, setToast] = useState(null);
  const [filters, setFilters] = useState({ status: '', priority: '', search: '', page: 1 });
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set('status', filters.status);
      if (filters.priority) params.set('priority', filters.priority);
      if (filters.search) params.set('search', filters.search);
      params.set('page', filters.page);
      params.set('limit', 12);
      const res = await api.getTasks(`?${params}`);
      setTasks(res.data);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message || 'Failed to load tasks', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleSaveTask = async (payload) => {
    if (modal?._id) {
      await api.updateTask(modal._id, payload);
      showToast('Task updated successfully');
    } else {
      await api.createTask(payload);
      showToast('Task created successfully');
    }
    fetchTasks();
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteTask(id);
      showToast('Task deleted');
      fetchTasks();
    } catch (err) {
      showToast(err.message, 'error');
    }
    setDeleteConfirm(null);
  };

  const handleArchive = async (id) => {
    try {
      const res = await api.archiveTask(id);
      showToast(res.message);
      fetchTasks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const statusCounts = tasks.reduce((acc, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="app-layout">
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-brand">Task<span>Flow</span></div>
        <div className="nav-right">
          {user?.role === 'admin' && (
            <Link to="/admin" className="btn btn-ghost btn-sm">⚙ Admin</Link>
          )}
          <div className="nav-user">
            <div className="nav-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <span>{user?.name}</span>
            <span className={`role-badge ${user?.role}`}>{user?.role}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Sign out</button>
        </div>
      </nav>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: '1rem', right: '1rem', zIndex: 9999,
          padding: '0.75rem 1.25rem',
          background: toast.type === 'error' ? 'var(--danger)' : 'var(--success)',
          color: '#fff', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)',
          fontSize: '0.9rem', animation: 'slideUp 0.2s ease',
        }}>
          {toast.msg}
        </div>
      )}

      <main className="dashboard-content">
        {/* Header */}
        <div className="dashboard-header">
          <div>
            <h1>My Tasks</h1>
            <p>Hello, {user?.name?.split(' ')[0]} — here's what's on your plate</p>
          </div>
          <button className="btn btn-primary" onClick={() => setModal({})}>
            + New Task
          </button>
        </div>

        {/* Stats */}
        <div className="stats-bar">
          <div className="stat-card">
            <div className="label">Total</div>
            <div className="value">{meta.total ?? '—'}</div>
          </div>
          <div className="stat-card">
            <div className="label">To Do</div>
            <div className="value">{statusCounts.todo ?? 0}</div>
          </div>
          <div className="stat-card">
            <div className="label">In Progress</div>
            <div className="value" style={{ color: '#1d4ed8' }}>{statusCounts.in_progress ?? 0}</div>
          </div>
          <div className="stat-card accent">
            <div className="label">Done</div>
            <div className="value">{statusCounts.done ?? 0}</div>
          </div>
        </div>

        {/* Filters */}
        <div className="filter-bar">
          <input
            type="text"
            placeholder="Search tasks..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}>
            <option value="">All Status</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          <select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value, page: 1 })}>
            <option value="">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {/* Tasks */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <div className="spinner" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No tasks yet</h3>
            <p>Create your first task to get started</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setModal({})}>
              + Create Task
            </button>
          </div>
        ) : (
          <div className="tasks-grid">
            {tasks.map((task) => (
              <div key={task._id} className="task-card" data-priority={task.priority}>
                <div className="task-title">{task.title}</div>
                {task.description && <div className="task-desc">{task.description}</div>}
                <div className="task-meta">
                  <span className={`badge badge-${task.status}`}>{statusLabel[task.status]}</span>
                  <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                  {task.dueDate && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginLeft: 'auto' }}>
                      📅 {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
                {task.owner?.name && user?.role === 'admin' && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--ink-faint)', marginTop: '0.4rem' }}>
                    👤 {task.owner.name}
                  </div>
                )}
                <div className="task-actions">
                  <button className="btn btn-ghost btn-sm btn-icon" title="Archive" onClick={() => handleArchive(task._id)}>📦</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setModal(task)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(task)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {meta.pages > 1 && (
          <div className="pagination">
            <button className="btn btn-ghost btn-sm" disabled={!meta.hasPrev} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>← Prev</button>
            <span>Page {meta.page} of {meta.pages}</span>
            <button className="btn btn-ghost btn-sm" disabled={!meta.hasNext} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next →</button>
          </div>
        )}
      </main>

      {/* Task Modal */}
      {modal !== null && (
        <TaskModal
          task={modal?._id ? modal : null}
          onSave={handleSaveTask}
          onClose={() => setModal(null)}
        />
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="modal-backdrop" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Delete Task?</h2>
            <p style={{ color: 'var(--ink-muted)', marginBottom: '1rem' }}>
              Are you sure you want to delete "<strong>{deleteConfirm.title}</strong>"? This cannot be undone.
            </p>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm._id)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
