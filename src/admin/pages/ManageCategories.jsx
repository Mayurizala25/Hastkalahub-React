import React, { useCallback, useEffect, useMemo, useState } from "react";
import { adminAPI } from "../../api";
import CategoryForm from "../components/categories/CategoryForm";
import { toast } from "react-hot-toast";
import "../style/managecategory.css";

function ConfirmDialog({ catName, onConfirm, onCancel }) {
  return (
    <div className="mc-overlay">
      <div className="mc-confirm">
        <div className="mc-confirm-icon">🗑️</div>
        <h4>Delete Category?</h4>
        <p>
          Are you sure you want to delete <strong>{catName}</strong>?
          This cannot be undone.
        </p>
        <div className="mc-confirm-btns">
          <button className="mc-btn mc-btn--ghost" onClick={onCancel}>Cancel</button>
          <button className="mc-btn mc-btn--danger" onClick={onConfirm}>Yes, Delete</button>
        </div>
      </div>
    </div>
  );
}

export default function ManageCategories() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [viewMode, setViewMode] = useState("grid");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getAdminCategories({ includeInactive: true, search });
      setCategories(res.data?.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load categories");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const filtered = useMemo(() => {
    return categories.filter((cat) => {
      const q = search.toLowerCase();
      const name = String(cat.name || "");
      const description = String(cat.description || "");
      const inSearch =
        name.toLowerCase().includes(q) ||
        description.toLowerCase().includes(q);
      const statusLabel = cat.isActive ? "Active" : "Inactive";
      const inStatus = filterStatus === "All" || filterStatus === statusLabel;
      return inSearch && inStatus;
    });
  }, [categories, search, filterStatus]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  useEffect(() => {
    setPage(1);
  }, [search, filterStatus]);

  const activeCount = categories.filter((c) => c.isActive).length;
  const inactiveCount = categories.length - activeCount;

  const openAdd = () => {
    setEditTarget(null);
    setShowModal(true);
  };

  const openEdit = (category) => {
    setEditTarget(category);
    setShowModal(true);
  };

  const closeModal = () => {
    setEditTarget(null);
    setShowModal(false);
  };

  const handleSave = async (form) => {
    try {
      setSaving(true);
      if (editTarget?._id) {
        await adminAPI.updateCategory(editTarget._id, form);
        toast.success("Category updated!");
      } else {
        await adminAPI.addCategory(form);
        toast.success("Category added!");
      }
      closeModal();
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await adminAPI.deleteCategory(deleteTarget._id);
      toast.success("Category deleted");
      setDeleteTarget(null);
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  };

  const handleToggleStatus = async (cat) => {
    try {
      await adminAPI.updateCategory(cat._id, { isActive: !cat.isActive });
      toast.success(`Category marked ${!cat.isActive ? "Active" : "Inactive"}`);
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || "Status update failed");
    }
  };

  return (
    <div className="mc-page">

      <div className="mc-page-header">
        <div>
          <div className="mc-breadcrumb">Dashboard › Categories</div>
          <h1 className="mc-page-title">Category Management</h1>
          <p className="mc-page-sub">{categories.length} craft categories · realtime API sync</p>
        </div>
        <button className="mc-btn mc-btn--primary" onClick={openAdd}>+ Add Category</button>
      </div>

      <div className="mc-stats-row">
        <div className="mc-stat">
          <span className="mc-stat-num">{categories.length}</span>
          <span className="mc-stat-label">Total</span>
        </div>
        <div className="mc-stat">
          <span className="mc-stat-num" style={{ color: "#1D9E75" }}>{activeCount}</span>
          <span className="mc-stat-label">Active</span>
        </div>
        <div className="mc-stat">
          <span className="mc-stat-num" style={{ color: "#E24B4A" }}>{inactiveCount}</span>
          <span className="mc-stat-label">Inactive</span>
        </div>
      </div>

      <div className="mc-toolbar">
        <div className="mc-search-wrap">
          <span className="mc-search-icon">🔍</span>
          <input className="mc-search" placeholder="Search categories…" value={search} onChange={(e) => setSearch(e.target.value)} />
          {search && <button className="mc-search-clear" onClick={() => setSearch("")}>×</button>}
        </div>

        <div className="mc-filter-tabs">
          {["All", "Active", "Inactive"].map((f) => (
            <button
              key={f}
              onClick={() => setFilterStatus(f)}
              className={`mc-filter-tab ${filterStatus === f ? "mc-filter-tab--active" : ""}`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="mc-filter-tabs">
          {[
            { id: "grid", label: "Grid" },
            { id: "table", label: "Table" },
          ].map((mode) => (
            <button
              key={mode.id}
              onClick={() => setViewMode(mode.id)}
              className={`mc-filter-tab ${viewMode === mode.id ? "mc-filter-tab--active" : ""}`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mc-empty"><span className="mc-empty-icon">⏳</span><p>Loading categories...</p></div>
      ) : filtered.length === 0 ? (
        <div className="mc-empty">
          <span className="mc-empty-icon">🪴</span>
          <p>{search ? `No categories match "${search}".` : "No categories found."}</p>
          {!search && <button className="mc-btn mc-btn--primary" onClick={openAdd}>+ Add Category</button>}
        </div>
      ) : viewMode === "grid" ? (
        <div className="mc-grid">
          {paginated.map((cat) => (
            <div className="mc-card" key={cat._id}>
              <div className="mc-card-img-wrap">
                <img
                  src={cat.image || `https://placehold.co/400x220/f5f0eb/888?text=${encodeURIComponent(cat.name)}`}
                  alt={cat.name}
                  className="mc-card-img"
                  onError={(e) => {
                    e.target.src = `https://placehold.co/400x220/f5f0eb/888?text=${encodeURIComponent(cat.name)}`;
                  }}
                />
                <span className={`mc-badge ${cat.isActive ? "mc-badge--active" : "mc-badge--inactive"}`}>
                  {cat.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="mc-card-body">
                <h3 className="mc-card-name">{cat.name}</h3>
                <p className="mc-card-desc">{cat.description || <em style={{ color: "#aaa" }}>No description</em>}</p>
              </div>

              <div className="mc-card-footer">
                <button
                  className={`mc-toggle-status ${cat.isActive ? "mc-toggle-status--on" : "mc-toggle-status--off"}`}
                  onClick={() => handleToggleStatus(cat)}
                  title="Click to toggle status"
                >
                  {cat.isActive ? "● Active" : "○ Inactive"}
                </button>

                <div className="mc-card-actions">
                  <button className="mc-icon-btn" onClick={() => openEdit(cat)} title="Edit">✏️</button>
                  <button className="mc-icon-btn mc-icon-btn--red" onClick={() => setDeleteTarget(cat)} title="Delete">🗑️</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mc-table-wrap">
          <table className="mc-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((cat) => (
                <tr key={cat._id}>
                  <td>{cat.name}</td>
                  <td>{cat.description || "-"}</td>
                  <td>
                    <button
                      className={`mc-toggle-status ${cat.isActive ? "mc-toggle-status--on" : "mc-toggle-status--off"}`}
                      onClick={() => handleToggleStatus(cat)}
                    >
                      {cat.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td>
                    <div className="mc-card-actions">
                      <button className="mc-icon-btn" onClick={() => openEdit(cat)} title="Edit">✏️</button>
                      <button className="mc-icon-btn mc-icon-btn--red" onClick={() => setDeleteTarget(cat)} title="Delete">🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > pageSize && (
        <div className="mc-pagination">
          <button className="mc-btn mc-btn--ghost" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Prev</button>
          <span>Page {page} of {totalPages}</span>
          <button className="mc-btn mc-btn--ghost" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</button>
        </div>
      )}

      {showModal && (
        <div className="mc-overlay" onClick={closeModal}>
          <div className="mc-modal" onClick={(ev) => ev.stopPropagation()}>
            <div className="mc-modal-header">
              <h3>{editTarget?._id ? "Edit Category" : "Add Category"}</h3>
              <button className="mc-close-btn" onClick={closeModal}>×</button>
            </div>
            <div className="mc-modal-body">
              <CategoryForm initialData={editTarget} onSubmit={handleSave} onCancel={closeModal} saving={saving} />
            </div>
          </div>
        </div>
      )}
      {deleteTarget && <ConfirmDialog catName={deleteTarget.name} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />}
    </div>
  );
}
