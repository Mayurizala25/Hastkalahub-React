import React, { useState, useEffect } from "react";
import { adminAPI } from "../../api";
import "../style/manageUsers.css";

// ── Initial user data ──────────────────────────────────────────────────────
// const INITIAL_USERS = [
//   { id: 1, name: "Rahul Patel",  email: "rahul@gmail.com",  phone: "9876543210", gender: "Male",   role: "user",   city: "Ahmedabad", status: "Active"  },
//   { id: 2, name: "Neha Shah",    email: "neha@gmail.com",   phone: "9876543211", gender: "Female", role: "artist", city: "Surat",     status: "Blocked" },
//   { id: 3, name: "Amit Kumar",   email: "amit@gmail.com",   phone: "9876543212", gender: "Male",   role: "user",   city: "Mumbai",    status: "Active"  },
//   { id: 4, name: "Priya Desai",  email: "priya@gmail.com",  phone: "9876543213", gender: "Female", role: "artist", city: "Rajkot",    status: "Active"  },
//   { id: 5, name: "Vikram Singh", email: "vikram@gmail.com", phone: "9876543214", gender: "Male",   role: "user",   city: "Jaipur",    status: "Active"  },
// ];

const EMPTY_FORM = {
  name: "", email: "", phone: "", gender: "male",
  role: "user", city: "", status: "active",
};

// ── Helper: get initials for avatar ───────────────────────────────────────
function getInitials(name = "") {
  return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

function ToastStack({ toasts }) {
  return (
    <div className="mu-toast-stack">
      {toasts.map((t) => (
        <div key={t.id} className={`mu-toast mu-toast--${t.type}`}>
          {t.type === "success" ? "✓" : "✕"} {t.msg}
        </div>
      ))}
    </div>
  );
}

// ── Confirm Modal ──────────────────────────────────────────────────────────
function ConfirmModal({ message, onConfirm, onCancel }) {
  if (!message) return null;
  return (
    <div className="mu-overlay">
      <div className="mu-modal mu-modal--sm">
        <div className="mu-confirm-icon">🗑️</div>
        <h3>Are you sure?</h3>
        <p>{message}</p>
        <div className="mu-modal-footer">
          <button className="mu-btn mu-btn--ghost" onClick={onCancel}>Cancel</button>
          <button className="mu-btn mu-btn--danger" onClick={onConfirm}>Yes, Delete</button>
        </div>
      </div>
    </div>
  );
}

// ── Add / Edit Modal ───────────────────────────────────────────────────────
function UserModal({ title, form, onChange, onSave, onClose }) {
  return (
    <div className="mu-overlay" onClick={onClose}>
      <div className="mu-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="mu-modal-header">
          <h3>{title}</h3>
          <button className="mu-close-btn" onClick={onClose}>×</button>
        </div>

        {/* Form */}
        <div className="mu-form-grid">
          <div className="mu-field">
            <label>Full Name *</label>
            <input
              value={form.name}
              onChange={(e) => onChange("name", e.target.value)}
              placeholder="e.g. Rahul Patel"
            />
          </div>

          <div className="mu-field">
            <label>Email Address *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => onChange("email", e.target.value)}
              placeholder="user@email.com"
            />
          </div>

          <div className="mu-field">
            <label>Phone Number *</label>
            <input
              value={form.phone}
              onChange={(e) => onChange("phone", e.target.value)}
              placeholder="10-digit number"
              maxLength={10}
            />
          </div>

          <div className="mu-field">
            <label>City</label>
            <input
              value={form.city}
              onChange={(e) => onChange("city", e.target.value)}
              placeholder="e.g. Rajkot"
            />
          </div>

          <div className="mu-field">
            <label>Select Gender</label>
            <select value={form.gender} onChange={(e) => onChange("gender", e.target.value)}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="mu-field">
            <label>Register as</label>
            <select value={form.role} onChange={(e) => onChange("role", e.target.value)} disabled>
              <option value="user">User</option>
            </select>
          </div>

          <div className="mu-field">
            <label>Status</label>
            <select value={form.status} onChange={(e) => onChange("status", e.target.value)}>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
        </div>

        {/* Footer */}
        <div className="mu-modal-footer">
          <button className="mu-btn mu-btn--ghost" onClick={onClose}>Cancel</button>
          <button className="mu-btn mu-btn--primary" onClick={onSave}>
            {title === "Add User" ? "Add User" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── View Modal ─────────────────────────────────────────────────────────────
function ViewModal({ user, onClose, onEdit }) {
  if (!user) return null;
  return (
    <div className="mu-overlay" onClick={onClose}>
      <div className="mu-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="mu-modal-header">
          <h3>User Details</h3>
          <button className="mu-close-btn" onClick={onClose}>×</button>
        </div>

        {/* Profile */}
        <div className="mu-profile">
          <div className="mu-profile-avatar">{getInitials(user.name)}</div>
          <div>
            <div className="mu-profile-name">{user.name}</div>
            <div className="mu-profile-email">{user.email}</div>
            <div className="mu-tag-row">
              <span className={`mu-role mu-role--${user.role}`}>{user.role}</span>
              <span className={`mu-status mu-status--${user.status.toLowerCase()}`}>
                <span className="mu-dot" /> {user.status === "active" ? "Active" : "Blocked"}
              </span>
            </div>
          </div>
        </div>

        {/* Details grid */}
        <div className="mu-detail-grid">
          <div className="mu-detail-item">
            <span className="mu-detail-label">📞 Phone</span>
            <span className="mu-detail-val">{user.phone}</span>
          </div>
          <div className="mu-detail-item">
            <span className="mu-detail-label">⚧ Gender</span>
            <span className="mu-detail-val">{user.gender}</span>
          </div>
          <div className="mu-detail-item">
            <span className="mu-detail-label">🏙️ City</span>
            <span className="mu-detail-val">{user.city || "—"}</span>
          </div>
          <div className="mu-detail-item">
            <span className="mu-detail-label">🎭 Role</span>
            <span className="mu-detail-val" style={{ textTransform: "capitalize" }}>{user.role}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="mu-modal-footer">
          <button className="mu-btn mu-btn--ghost" onClick={onClose}>Close</button>
          <button className="mu-btn mu-btn--primary" onClick={onEdit}>✏️ Edit</button>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────
export default function ManageUsers() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");
  const [search,  setSearch]  = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modal,   setModal]   = useState(null); // "add" | "edit" | "view"
  const [form,    setForm]    = useState({ ...EMPTY_FORM });
  const [editId,  setEditId]  = useState(null);
  const [viewUser,setViewUser]= useState(null);
  const [confirm, setConfirm] = useState(null); // { message, onConfirm }
  const [toasts,  setToasts]  = useState([]);

  const pushToast = (msg, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  };

  // ── Fetch users ───────────────────────────────────────────────────────────
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async (searchTerm = "", status = statusFilter) => {
    try {
      setLoading(true);
      setError("");
      const params = {
        role: "user",
        ...(searchTerm ? { search: searchTerm } : {}),
        ...(status !== "All" ? { status: status } : {}),
      };

      const response = await adminAPI.getAdminUsers(params);
      if (response.data.success) {
        setUsers(response.data.data);
      } else {
        setError(response.data.message || "Failed to fetch users");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch users");
      console.error("Fetch users error:", err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = users;

  // ── Form helpers ───────────────────────────────────────────────────────
  const handleChange = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  // ── Open Add ───────────────────────────────────────────────────────────
  const openAdd = () => {
    setForm({ ...EMPTY_FORM });
    setEditId(null);
    setModal("add");
  };

  // ── Save Add ───────────────────────────────────────────────────────────
  const saveAdd = async () => {
    if (!form.name || !form.email || !form.phone) {
      pushToast("Please fill Name, Email and Phone.", "error");
      return;
    }
    try {
      const payload = {
        ...form,
        gender: String(form.gender || "other").toLowerCase(),
        status: String(form.status || "active").toLowerCase(),
      };

      const response = await adminAPI.addUser({ ...payload, role: "user" });
      if (response.data.success) {
        await fetchUsers(search, statusFilter);
        pushToast("User added successfully");
        setModal(null);
      } else {
        pushToast(response.data.message || "Failed to add user", "error");
      }
    } catch (err) {
      pushToast(err.response?.data?.message || "Failed to add user", "error");
    }
  };

  // ── Open Edit ──────────────────────────────────────────────────────────
  const openEdit = (user) => {
    setForm({ ...user });
    setEditId(user._id);
    setViewUser(null);
    setModal("edit");
  };

  // ── Save Edit ──────────────────────────────────────────────────────────
  const saveEdit = async () => {
    if (!form.name || !form.email || !form.phone) {
      pushToast("Please fill Name, Email and Phone.", "error");
      return;
    }
    try {
      const payload = {
        ...form,
        gender: String(form.gender || "other").toLowerCase(),
        status: String(form.status || "active").toLowerCase(),
      };

      const response = await adminAPI.updateAdminUser(editId, payload);
      if (response.data.success) {
        await fetchUsers(search, statusFilter);
        pushToast("User updated successfully");
        setModal(null);
      } else {
        pushToast(response.data.message || "Failed to update user", "error");
      }
    } catch (err) {
      pushToast(err.response?.data?.message || "Failed to update user", "error");
    }
  };

  // ── Delete ─────────────────────────────────────────────────────────────
  const promptDelete = (user) => {
    setConfirm({
      message: `Delete "${user.name}" from HastKalaHub? This cannot be undone.`,
      onConfirm: async () => {
        try {
          const response = await adminAPI.deleteAdminManagedUser(user._id);
          if (response.data.success) {
            await fetchUsers(search, statusFilter);
            pushToast("User deleted successfully");
          } else {
            pushToast(response.data.message || "Failed to delete user", "error");
          }
        } catch (err) {
          pushToast(err.response?.data?.message || "Failed to delete user", "error");
        }
        setConfirm(null);
      },
    });
  };

  // ── Toggle Status ──────────────────────────────────────────────────────
  const toggleStatus = async (id) => {
    try {
      const response = await adminAPI.updateAdminUserStatus(id);
      if (response.data.success) {
        await fetchUsers(search, statusFilter);
        pushToast("User status updated");
      } else {
        pushToast(response.data.message || "Failed to toggle status", "error");
      }
    } catch (err) {
      pushToast(err.response?.data?.message || "Failed to toggle status", "error");
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="mu-page">
      <ToastStack toasts={toasts} />

      <div className="mu-content">

        {/* ── Page Title ── */}
        <div className="mu-page-top">
          <div>
            <h2 className="mu-heading">Manage Users</h2>
            <p className="mu-subheading">Total: {users.length} users registered</p>
          </div>
          <button className="mu-btn mu-btn--primary" onClick={openAdd}>
            + Add User
          </button>
        </div>

        {/* ── Search ── */}
        <div className="mu-search-row">
          <input
            className="mu-search-input"
            type="text"
            placeholder="🔍  Search by name or email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              fetchUsers(e.target.value, statusFilter);
            }}
          />
          <select
            className="mu-search-input"
            style={{ maxWidth: 180 }}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              fetchUsers(search, e.target.value);
            }}
          >
            <option value="All">All Status</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>
          {search && (
            <button className="mu-btn mu-btn--ghost mu-btn--sm" onClick={() => {
              setSearch("");
              fetchUsers("", statusFilter);
            }}>
              Clear
            </button>
          )}
        </div>

        {/* ── Table ── */}
        <div className="mu-table-wrap">
          {loading ? (
            <div className="mu-loading">Loading users...</div>
          ) : error ? (
            <div className="mu-error">{error}</div>
          ) : (
            <table className="mu-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>User</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="mu-empty-cell">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((user, index) => (
                    <tr key={user._id}>
                      <td className="mu-idx">{index + 1}</td>

                      {/* Avatar + Name */}
                      <td>
                        <div className="mu-user-cell">
                          <div className="mu-avatar">{getInitials(user.name)}</div>
                          <div>
                            <div className="mu-user-name">{user.name}</div>
                            <div className="mu-user-city">{user.city || "—"}</div>
                          </div>
                        </div>
                      </td>

                      <td className="mu-td-muted">{user.email}</td>
                      <td className="mu-td-muted">{user.phone}</td>

                      {/* Status — click to toggle */}
                      <td>
                        <button
                          className={`mu-status mu-status--${user.status.toLowerCase()}`}
                          onClick={() => toggleStatus(user._id)}
                          title="Click to toggle"
                        >
                          <span className="mu-dot" /> {user.status === "active" ? "Active" : "Blocked"}
                        </button>
                      </td>

                      <td className="mu-td-muted">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString("en-IN") : "—"}
                      </td>

                      {/* Actions */}
                      <td>
                        <div className="mu-actions">
                          <button
                            className="mu-btn mu-btn--view mu-btn--sm"
                            onClick={() => { setViewUser(user); setModal("view"); }}
                          >
                            View
                          </button>
                          <button
                            className="mu-btn mu-btn--edit mu-btn--sm"
                            onClick={() => openEdit(user)}
                          >
                            Edit
                          </button>
                          <button
                            className="mu-btn mu-btn--danger mu-btn--sm"
                            onClick={() => promptDelete(user)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

      </div>{/* end content */}

      {/* ── Modals ── */}
      {modal === "add" && (
        <UserModal
          title="Add User"
          form={form}
          onChange={handleChange}
          onSave={saveAdd}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "edit" && (
        <UserModal
          title="Edit User"
          form={form}
          onChange={handleChange}
          onSave={saveEdit}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "view" && (
        <ViewModal
          user={viewUser}
          onClose={() => setModal(null)}
          onEdit={() => openEdit(viewUser)}
        />
      )}

      <ConfirmModal
        message={confirm?.message}
        onConfirm={confirm?.onConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}