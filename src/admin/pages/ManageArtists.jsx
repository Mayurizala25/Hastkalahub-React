import React, { useState, useMemo, useEffect, useCallback } from "react";
import { adminAPI } from "../../api";
import "../style/Manageartists.css";

/* ─── Constants ──────────────────────────────────────────────────────────── */
const AVATAR_COLORS = [
  "#7A1C1C","#c9960a","#166534","#1e40af",
  "#6b21a8","#b45309","#0f766e","#be185d",
];

// All major Gujarat cities
const GUJARAT_CITIES = [
  "Ahmedabad","Surat","Vadodara","Rajkot","Bhavnagar","Jamnagar",
  "Gandhinagar","Junagadh","Anand","Nadiad","Mehsana","Morbi",
  "Surendranagar","Amreli","Bharuch","Navsari","Valsad","Porbandar",
  "Dwarka","Kutch (Bhuj)","Patan","Palanpur","Godhra","Dahod",
  "Botad","Gir Somnath","Tapi","Narmada","Chhota Udaipur","Mahisagar",
];

// HastKalaHub craft categories — local to global
const CRAFT_CATEGORIES = [
  "Bandhani (Tie-Dye)",
  "Patola Weaving",
  "Kutchi Embroidery",
  "Block Printing",
  "Pottery & Ceramics",
  "Woodcraft & Carving",
  "Metalcraft & Brasswork",
  "Jewelry & Ornaments",
  "Painting & Canvas Art",
  "Warli & Folk Art",
  "Textile & Handloom",
  "Leather Craft",
  "Beadwork & Macramé",
  "Sculpture & Stonecraft",
  "Bamboo & Cane Craft",
  "Natural Dye Art",
];

const PER_PAGE = 6;

const BLANK = {
  name:"", email:"", phone:"", city:"Ahmedabad",
  date:"", category:"Bandhani (Tie-Dye)", status:"active",
};

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function getInitials(name = "") {
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}
function getAvatarColor(id) {
  return AVATAR_COLORS[id % AVATAR_COLORS.length];
}
function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

/* ─── ToastStack ─────────────────────────────────────────────────────────── */
function ToastStack({ toasts }) {
  return (
    <div className="hk-toast-stack">
      {toasts.map(t => (
        <div key={t.id} className={`hk-toast hk-toast--${t.type}`}>
          {t.type === "success" ? "✓" : "✕"} {t.msg}
        </div>
      ))}
    </div>
  );
}

/* ─── Add / Edit Modal ───────────────────────────────────────────────────── */
function ArtistModal({ isAdd, form, setForm, errors, onSave, onClose }) {
  return (
    <div className="hk-overlay" onClick={onClose}>
      <div className="hk-modal hk-modal--wide" onClick={e => e.stopPropagation()}>
        <button className="hk-modal-close" onClick={onClose}>×</button>

        <div className="hk-modal-header">
          <div className={`hk-modal-icon ${isAdd ? "hk-modal-icon--add" : "hk-modal-icon--edit"}`}>
            {isAdd ? "🎨" : "✏️"}
          </div>
          <div>
            <div className="hk-modal-title">
              {isAdd ? "Register New Artist" : "Edit Artist"}
            </div>
            <div className="hk-modal-sub">
              {isAdd
                ? "Add a local artisan to HastKalaHub"
                : `Update ${form.name}'s profile`}
            </div>
          </div>
        </div>

        <div className="hk-form-grid">
          {/* Full name — spans both columns */}
          <div className={`hk-field hk-field--full${errors.name ? " hk-field--err" : ""}`}>
            <label>Full Name *</label>
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Anjali Sharma"
            />
            {errors.name && <span className="hk-err-msg">{errors.name}</span>}
          </div>

          <div className={`hk-field${errors.email ? " hk-field--err" : ""}`}>
            <label>Email Address *</label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="artist@email.com"
            />
            {errors.email && <span className="hk-err-msg">{errors.email}</span>}
          </div>

          <div className={`hk-field${errors.phone ? " hk-field--err" : ""}`}>
            <label>Phone Number *</label>
            <input
              value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="10-digit number"
              maxLength={10}
            />
            {errors.phone && <span className="hk-err-msg">{errors.phone}</span>}
          </div>

          <div className="hk-field">
            <label>Gujarat City</label>
            <select
              value={form.city}
              onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
            >
              {GUJARAT_CITIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div className="hk-field">
            <label>Craft Category</label>
            <select
              value={form.category}
              onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
            >
              {CRAFT_CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div className={`hk-field${errors.date ? " hk-field--err" : ""}`}>
            <label>Join Date *</label>
            <input
              type="date"
              value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
            />
            {errors.date && <span className="hk-err-msg">{errors.date}</span>}
          </div>

          <div className="hk-field">
            <label>Status</label>
            <select
              value={form.status}
              onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
            >
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
        </div>

        <div className="hk-modal-footer">
          <button className="hk-btn hk-btn--ghost" onClick={onClose}>Cancel</button>
          <button className="hk-btn hk-btn--primary" onClick={onSave}>
            {isAdd ? "Register Artist" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── View Modal ─────────────────────────────────────────────────────────── */
function ViewModal({ artist, onClose, onEdit }) {
  if (!artist) return null;
  return (
    <div className="hk-overlay" onClick={onClose}>
      <div className="hk-modal hk-modal--wide" onClick={e => e.stopPropagation()}>
        <button className="hk-modal-close" onClick={onClose}>×</button>

        <div className="hk-view-hero">
          <div
            className="hk-view-avatar"
            style={{ background: getAvatarColor(artist.id) }}
          >
            {getInitials(artist.name)}
          </div>
          <div className="hk-view-hero-info">
            <h2>{artist.name}</h2>
            <p>{artist.email}</p>
            <div className="hk-tag-row">
              <span className="hk-cat-badge">{artist.category}</span>
              <span className={`hk-status hk-status--${artist.status}`}>
                <span className="hk-dot" /> {artist.status}
              </span>
            </div>
          </div>
        </div>

        <div className="hk-detail-grid">
          {[
            { emoji: "📞", label: "Phone",    val: artist.phone },
            { emoji: "📍", label: "City",     val: artist.city },
            { emoji: "🎨", label: "Craft",    val: artist.category },
            { emoji: "📅", label: "Joined",   val: formatDate(artist.date) },
            { emoji: "🌐", label: "Platform", val: "HastKalaHub" },
            { emoji: "🆔", label: "Artist ID",val: `#HK-${String(artist.id).padStart(4,"0")}` },
          ].map(({ emoji, label, val }) => (
            <div className="hk-detail-card" key={label}>
              <span className="hk-detail-emoji">{emoji}</span>
              <div>
                <div className="hk-detail-label">{label}</div>
                <div className="hk-detail-val">{val}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="hk-modal-footer">
          <button className="hk-btn hk-btn--ghost" onClick={onClose}>Close</button>
          <button className="hk-btn hk-btn--primary" onClick={() => { onClose(); onEdit(artist); }}>
            ✏️ Edit Artist
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Confirm Delete Modal ───────────────────────────────────────────────── */
function ConfirmModal({ artist, onConfirm, onClose }) {
  if (!artist) return null;
  return (
    <div className="hk-overlay" onClick={onClose}>
      <div className="hk-modal hk-modal--sm" onClick={e => e.stopPropagation()}>
        <div className="hk-confirm-icon">🗑️</div>
        <div className="hk-modal-title" style={{ marginBottom: 8 }}>Remove Artist</div>
        <p className="hk-confirm-msg">
          Remove <strong>{artist.name}</strong> from HastKalaHub?
          This cannot be undone.
        </p>
        <div className="hk-modal-footer hk-modal-footer--center">
          <button className="hk-btn hk-btn--ghost"  onClick={onClose}>Cancel</button>
          <button className="hk-btn hk-btn--danger" onClick={onConfirm}>Yes, Remove</button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export default function ManageArtists() {
  const [artists,  setArtists]  = useState([]);
  const [search,   setSearch]   = useState("");
  const [cityF,    setCityF]    = useState("All");
  const [catF,     setCatF]     = useState("All");
  const [statusF,  setStatusF]  = useState("All");
  const [sortK,    setSortK]    = useState("id");
  const [sortD,    setSortD]    = useState(1);
  const [modal,    setModal]    = useState(null);
  const [selected, setSelected] = useState(null);
  const [form,     setForm]     = useState({ ...BLANK });
  const [errors,   setErrors]   = useState({});
  const [toasts,   setToasts]   = useState([]);
  const [page,     setPage]     = useState(1);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const getActiveFilters = () => ({
    search,
    status: statusF,
    city: cityF,
    craftCategory: catF,
  });

  /* ── Toast ── */
  const pushToast = (msg, type = "success") => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000);
  };

  const fetchArtists = useCallback(async (filters = {}) => {
    setIsSyncing(true);
    try {
      const params = {
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.status && filters.status !== "All" ? { status: filters.status } : {}),
        ...(filters.city && filters.city !== "All" ? { city: filters.city } : {}),
        ...(filters.craftCategory && filters.craftCategory !== "All" ? { craftCategory: filters.craftCategory } : {}),
      };

      const res = await adminAPI.getAdminArtists(params);
      const rows = (res.data?.data || []).map((item, idx) => ({
        id: idx + 1,
        dbId: item._id,
        userId: item._id,
        name: item.name,
        email: item.email,
        phone: item.phone,
        city: item.city,
        date: item.createdAt,
        category: item.craftCategory || "—",
        status: item.status === "active" ? "active" : "blocked",
        gender: item.gender,
        address: item.address,
        state: item.state,
        zip: item.zip,
        experienceYears: item.experienceYears || 0,
      }));

      setArtists(rows);
    } catch (error) {
      console.error("Failed to fetch artists:", error);
      pushToast("Unable to load artists from server", "error");
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    fetchArtists();
  }, [fetchArtists]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchArtists({
        search,
        status: statusF,
        city: cityF,
        craftCategory: catF,
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [search, statusF, cityF, catF, fetchArtists]);

  /* ── Filtered + Sorted list ── */
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return [...artists]
      .filter(a =>
        (a.name.toLowerCase().includes(q) ||
         a.email.toLowerCase().includes(q) ||
         a.phone.includes(q) ||
         a.city.toLowerCase().includes(q) ||
         a.category.toLowerCase().includes(q)) &&
        (cityF   === "All" || a.city     === cityF) &&
        (catF    === "All" || a.category === catF)  &&
        (statusF === "All" || a.status   === statusF)
      )
      .sort((a, b) => {
        const av = String(a[sortK] ?? "");
        const bv = String(b[sortK] ?? "");
        return av < bv ? -sortD : av > bv ? sortD : 0;
      });
  }, [artists, search, cityF, catF, statusF, sortK, sortD]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  useEffect(() => { setPage(1); }, [search, cityF, catF, statusF]);

  /* ── Sort ── */
  const toggleSort = k => {
    if (sortK === k) setSortD(d => d * -1);
    else { setSortK(k); setSortD(1); }
  };
  const sortIcon = k => sortK === k ? (sortD === 1 ? " ↑" : " ↓") : " ⇅";

  /* ── Validate ── */
  const validate = () => {
    const e = {};
    if (!form.name.trim())                                    e.name  = "Name is required";
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) e.email = "Valid email required";
    if (!form.phone.match(/^\d{10}$/))                        e.phone = "10-digit phone required";
    if (!form.date)                                           e.date  = "Date is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ── Modal helpers ── */
  const openAdd    = ()  => {
    pushToast("Artists can only be created from the Artist Registration page", "error");
    setForm({ ...BLANK });
    setErrors({});
  };
  const openEdit   = (a) => { setSelected(a); setForm({ ...a }); setErrors({}); setModal("edit"); };
  const openView   = (a) => { setSelected(a); setModal("view"); };
  const openDel    = (a) => { setSelected(a); setModal("delete"); };
  const closeModal = ()  => { setModal(null); setSelected(null); };

  /* ── Save ── */
  const handleSave = () => {
    if (!validate()) return;

    const run = async () => {
      setIsActionLoading(true);
      try {
        if (modal === "edit" && selected?.userId) {
          const updatePayload = {
            name: form.name,
            email: form.email,
            phone: form.phone,
            city: form.city,
            state: form.state,
            zip: form.zip,
            address: form.address,
            craftCategory: form.category,
            experienceYears: form.experienceYears || 0,
          };
          await adminAPI.updateArtist(selected.userId, updatePayload);
          await fetchArtists(getActiveFilters());
          pushToast(`${form.name} updated successfully!`);
        } else {
          pushToast("Invalid artist selection", "error");
          return;
        }
        closeModal();
      } catch (error) {
        pushToast(error.response?.data?.message || "Failed to save artist", "error");
      } finally {
        setIsActionLoading(false);
      }
    };

    run();
  };

  /* ── Delete ── */
  const handleDelete = () => {
    const run = async () => {
      setIsActionLoading(true);
      try {
        if (selected?.userId) {
          await adminAPI.deleteAdminUser(selected.userId);
          await fetchArtists(getActiveFilters());
          pushToast(`${selected.name} removed from HastKalaHub`, "error");
        } else {
          pushToast("Invalid artist selection", "error");
        }
      } catch (error) {
        pushToast(error.response?.data?.message || "Failed to delete artist", "error");
      } finally {
        setIsActionLoading(false);
        closeModal();
      }
    };

    run();
  };

  /* ── Toggle Status ── */
  const toggleStatus = id => {
    const run = async () => {
      const target = artists.find(a => a.id === id);
      if (!target) return;

      const nextStatus = target.status === "active" ? "blocked" : "active";

      try {
        setIsActionLoading(true);
        if (target.userId) {
          await adminAPI.blockArtist(target.userId, { status: nextStatus });
          await fetchArtists(getActiveFilters());
          pushToast(`Artist ${nextStatus === "active" ? "activated" : "blocked"} successfully`);
        } else {
          pushToast("Invalid artist selection", "error");
        }
      } catch (error) {
        pushToast(error.response?.data?.message || "Failed to update status", "error");
      } finally {
        setIsActionLoading(false);
      }
    };

    run();
  };

  /* ── Stats ── */
  const activeCount  = artists.filter(a => a.status === "active").length;
  const blockedCount = artists.filter(a => a.status === "blocked").length;
  const cityCount    = new Set(artists.map(a => a.city)).size;
  const catCount     = new Set(artists.map(a => a.category)).size;

  /* ──────────────────────────────────────────
     RENDER
  ────────────────────────────────────────── */
  return (
    <div className="hk-admin-page">
      <div className="hk-page-body">

        {/* ── Page Header ── */}
        <div className="hk-page-header">
          <div>
            <div className="hk-breadcrumb">Dashboard › Artists</div>
            <h1 className="hk-page-title">Manage Artists</h1>
            <p className="hk-page-sub">
              Empowering Gujarat's artisans — from local villages to global markets
            </p>
          </div>
          <button className="hk-btn hk-btn--primary hk-btn--lg" onClick={openAdd}>
            + Register Artist
          </button>
        </div>

        {/* ── Stats ── */}
        <div className="hk-stats">
          <div className="hk-stat hk-stat--maroon">
            <span className="hk-stat-icon">🎨</span>
            <div>
              <div className="hk-stat-val">{artists.length}</div>
              <div className="hk-stat-label">Total Artists</div>
            </div>
          </div>
          <div className="hk-stat hk-stat--green">
            <span className="hk-stat-icon">✅</span>
            <div>
              <div className="hk-stat-val">{activeCount}</div>
              <div className="hk-stat-label">Active</div>
            </div>
          </div>
          <div className="hk-stat hk-stat--red">
            <span className="hk-stat-icon">🚫</span>
            <div>
              <div className="hk-stat-val">{blockedCount}</div>
              <div className="hk-stat-label">Blocked</div>
            </div>
          </div>
          <div className="hk-stat hk-stat--gold">
            <span className="hk-stat-icon">📍</span>
            <div>
              <div className="hk-stat-val">{cityCount}</div>
              <div className="hk-stat-label">Cities</div>
            </div>
          </div>
          <div className="hk-stat hk-stat--purple">
            <span className="hk-stat-icon">🧵</span>
            <div>
              <div className="hk-stat-val">{catCount}</div>
              <div className="hk-stat-label">Crafts</div>
            </div>
          </div>
        </div>

        {/* ── Toolbar ── */}
        <div className="hk-toolbar">
          <div className="hk-search-wrap">
            <span className="hk-search-icon">🔍</span>
            <input
              className="hk-search-input"
              placeholder="Search by name, email, city, craft…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className="hk-search-clear" onClick={() => setSearch("")}>×</button>
            )}
          </div>

          <select className="hk-select" value={cityF} onChange={e => setCityF(e.target.value)}>
            <option value="All">All Cities</option>
            {GUJARAT_CITIES.map(c => <option key={c}>{c}</option>)}
          </select>

          <select className="hk-select" value={catF} onChange={e => setCatF(e.target.value)}>
            <option value="All">All Crafts</option>
            {CRAFT_CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>

          <select className="hk-select" value={statusF} onChange={e => setStatusF(e.target.value)}>
            <option value="All">All Status</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>

          <span className="hk-result-count">
            {isSyncing || isActionLoading ? "Syncing..." : `${filtered.length} artist${filtered.length !== 1 ? "s" : ""}`}
          </span>
        </div>

        {/* ── Table ── */}
        <div className="hk-table-wrap">
          <table className="hk-table">
            <thead>
              <tr>
                <th onClick={() => toggleSort("id")}       className={sortK === "id"       ? "hk-sorted" : ""}>#ID{sortIcon("id")}</th>
                <th onClick={() => toggleSort("name")}     className={sortK === "name"     ? "hk-sorted" : ""}>Artist{sortIcon("name")}</th>
                <th onClick={() => toggleSort("email")}    className={sortK === "email"    ? "hk-sorted" : ""}>Email{sortIcon("email")}</th>
                <th>Phone</th>
                <th onClick={() => toggleSort("city")}     className={sortK === "city"     ? "hk-sorted" : ""}>City{sortIcon("city")}</th>
                <th onClick={() => toggleSort("category")} className={sortK === "category" ? "hk-sorted" : ""}>Craft Category{sortIcon("category")}</th>
                <th onClick={() => toggleSort("date")}     className={sortK === "date"     ? "hk-sorted" : ""}>Joined{sortIcon("date")}</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan="9">
                    <div className="hk-empty">
                      <div className="hk-empty-icon">🎭</div>
                      <p>No artists found matching your filters.</p>
                      <button
                        className="hk-btn hk-btn--primary hk-btn--sm"
                        onClick={() => { setSearch(""); setCityF("All"); setCatF("All"); setStatusF("All"); }}
                      >
                        Clear Filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginated.map(a => (
                  <tr key={a.id}>
                    <td className="hk-td-muted">
                      #HK-{String(a.id).padStart(4, "0")}
                    </td>
                    <td>
                      <div className="hk-user-cell">
                        <div
                          className="hk-avatar"
                          style={{ background: getAvatarColor(a.id) }}
                        >
                          {getInitials(a.name)}
                        </div>
                        <div>
                          <div className="hk-user-name">{a.name}</div>
                          <div className="hk-user-sub">{a.city}</div>
                        </div>
                      </div>
                    </td>
                    <td className="hk-td-muted">{a.email}</td>
                    <td className="hk-td-mono">{a.phone}</td>
                    <td>
                      <span className="hk-city-badge">{a.city}</span>
                    </td>
                    <td>
                      <span className="hk-cat-badge">{a.category}</span>
                    </td>
                    <td className="hk-td-muted">{formatDate(a.date)}</td>
                    <td>
                      <button
                        className={`hk-status hk-status--${a.status}`}
                        onClick={() => toggleStatus(a.id)}
                        title="Click to toggle"
                      >
                        <span className="hk-dot" /> {a.status}
                      </button>
                    </td>
                    <td>
                      <div className="hk-actions">
                        <button className="hk-action-btn hk-action-btn--view"   title="View"   onClick={() => openView(a)}>👁️</button>
                        <button className="hk-action-btn hk-action-btn--edit"   title="Edit"   onClick={() => openEdit(a)}>✏️</button>
                        <button className="hk-action-btn hk-action-btn--delete" title="Delete" onClick={() => openDel(a)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* ── Pagination ── */}
          <div className="hk-pagination">
            <div className="hk-page-info">
              Showing{" "}
              <strong>
                {filtered.length === 0 ? 0 : (page - 1) * PER_PAGE + 1}
                –{Math.min(page * PER_PAGE, filtered.length)}
              </strong>{" "}
              of <strong>{filtered.length}</strong> artists
            </div>
            <div className="hk-page-btns">
              <button className="hk-page-btn" onClick={() => setPage(p => p - 1)} disabled={page === 1}>‹</button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button
                  key={i}
                  className={`hk-page-btn${page === i + 1 ? " hk-page-btn--active" : ""}`}
                  onClick={() => setPage(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
              <button className="hk-page-btn" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>›</button>
            </div>
          </div>
        </div>

        {/* ── Category Quick-View ── */}
        <div className="hk-cat-section">
          <div className="hk-cat-heading">🧵 All Craft Categories on HastKalaHub</div>
          <div className="hk-cat-chips">
            {CRAFT_CATEGORIES.map(c => {
              const count = artists.filter(a => a.category === c).length;
              return (
                <button
                  key={c}
                  className={`hk-cat-chip${catF === c ? " hk-cat-chip--active" : ""}`}
                  onClick={() => setCatF(catF === c ? "All" : c)}
                >
                  {c}
                  {count > 0 && <span className="hk-cat-chip-count">{count}</span>}
                </button>
              );
            })}
          </div>
        </div>

      </div>{/* end page-body */}

      {/* ── Modals ── */}
      {(modal === "add" || modal === "edit") && (
        <ArtistModal
          isAdd={modal === "add"}
          form={form}
          setForm={setForm}
          errors={errors}
          onSave={handleSave}
          onClose={closeModal}
        />
      )}
      {modal === "view" && (
        <ViewModal artist={selected} onClose={closeModal} onEdit={openEdit} />
      )}
      {modal === "delete" && (
        <ConfirmModal artist={selected} onConfirm={handleDelete} onClose={closeModal} />
      )}

      <ToastStack toasts={toasts} />
    </div>
  );
}