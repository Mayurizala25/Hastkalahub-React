import React, { useEffect, useMemo, useState } from "react";
import { adminAPI } from "../../api";
import { DEFAULT_PRODUCT_IMAGE, getPrimaryImage, resolveImageSrc } from "../../utils/imageUtils";
import "../style/manageproducts.css";

const INITIAL_FORM = {
  title: "",
  description: "",
  price: "",
  stock: "",
  categoryId: "",
  existingImages: [],
  imageFiles: [],
};

export default function ManageProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [catF, setCatF] = useState("All");
  const [statusF, setStatusF] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setFormError("");
      const [productsRes, categoriesRes] = await Promise.all([
        adminAPI.getAdminProducts(),
        adminAPI.getAdminCategories({ includeInactive: true }),
      ]);
      setProducts(productsRes.data?.data || []);
      setCategories(categoriesRes.data?.data || []);
    } catch (error) {
      setFormError(error.response?.data?.message || "Failed to load product data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter((p) => {
      const title = String(p.title || "");
      const categoryName = String(p.categoryId?.name || "");
      const ownerName = String(p.createdBy?.name || p.artistId?.name || "");
      const matchSearch =
        title.toLowerCase().includes(q) ||
        categoryName.toLowerCase().includes(q) ||
        ownerName.toLowerCase().includes(q);
      const matchCategory = catF === "All" || categoryName === catF;
      const matchStatus = statusF === "All" || p.approvalStatus === statusF;
      return matchSearch && matchCategory && matchStatus;
    });
  }, [products, search, catF, statusF]);

  const stats = useMemo(() => {
    const total = products.length;
    const pending = products.filter((p) => p.approvalStatus === "pending").length;
    const lowStock = products.filter((p) => Number(p.stock) < 5).length;
    const value = products.reduce((sum, p) => sum + Number(p.price || 0) * Number(p.stock || 0), 0);
    return { total, pending, lowStock, value };
  }, [products]);

  const activeCategories = useMemo(() => categories.filter((category) => category.isActive), [categories]);

  const openModal = (product = null) => {
    if (product) {
      setEditing(product);
      setForm({
        title: product.title || "",
        description: product.description || "",
        price: product.price || "",
        stock: product.stock || "",
        categoryId: product.categoryId?._id || "",
        existingImages: Array.isArray(product.images) ? product.images : [],
        imageFiles: [],
      });
    } else {
      setEditing(null);
      setForm(INITIAL_FORM);
    }
    setFormError("");
    setFormSuccess("");
    setShowModal(true);
  };

  const closeModal = (clearFeedback = true) => {
    if (submitLoading) return;
    setShowModal(false);
    setEditing(null);
    setForm(INITIAL_FORM);
    if (clearFeedback) {
      setFormError("");
      setFormSuccess("");
    }
  };

  const saveProduct = async () => {
    if (submitLoading) return;

    if (!form.title.trim() || !form.description.trim() || !form.price || !form.categoryId) {
      setFormError("Please fill all required fields.");
      return;
    }

    const normalizedPrice = Number(form.price);
    if (!Number.isFinite(normalizedPrice) || normalizedPrice < 0) {
      setFormError("Please enter a valid price.");
      return;
    }

    const normalizedStock = Number(form.stock || 0);
    if (!Number.isFinite(normalizedStock) || normalizedStock < 0) {
      setFormError("Please enter a valid stock value.");
      return;
    }

    if (!editing && (!Array.isArray(form.imageFiles) || !form.imageFiles.length)) {
      setFormError("Please upload at least one product image.");
      return;
    }

    if (editing && !(form.imageFiles.length || form.existingImages.length)) {
      setFormError("Please keep at least one image or upload a new image.");
      return;
    }

    setFormError("");
    setFormSuccess("");
    setSubmitLoading(true);

    try {
      const payload = new FormData();
      payload.append("title", form.title.trim());
      payload.append("description", form.description.trim());
      payload.append("price", String(normalizedPrice));
      payload.append("stock", String(normalizedStock));
      payload.append("categoryId", form.categoryId);
      form.existingImages.forEach((image) => payload.append("existingImages", image));
      form.imageFiles.forEach((file) => payload.append("images", file));

      if (editing?._id) {
        await adminAPI.updateProduct(editing._id, payload);
      } else {
        await adminAPI.addProduct(payload);
      }

      setFormSuccess(editing ? "Product updated successfully." : "Product added successfully.");
      closeModal(false);
      loadData();
    } catch (error) {
      setFormError(error.response?.data?.message || "Save failed");
    } finally {
      setSubmitLoading(false);
    }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to remove this product?")) return;
    try {
      await adminAPI.deleteProduct(id);
      loadData();
    } catch (error) {
      setFormError(error.response?.data?.message || "Delete failed");
    }
  };

  const reviewProduct = async (id, approvalStatus) => {
    try {
      if (approvalStatus === "approved") {
        await adminAPI.approveProduct(id, { isActive: true });
      } else if (approvalStatus === "rejected") {
        await adminAPI.rejectProduct(id, { isActive: false });
      } else {
        await adminAPI.reviewProduct(id, { approvalStatus, isActive: false });
      }
      loadData();
    } catch (error) {
      setFormError(error.response?.data?.message || "Review action failed");
    }
  };

  const onFileChange = (event) => {
    const files = Array.from(event.target.files || []);
    setForm((prev) => {
      const mergedFiles = [...prev.imageFiles, ...files];
      const uniqueFiles = mergedFiles.filter((file, index, arr) => {
        const key = `${file.name}-${file.size}-${file.lastModified}`;
        return arr.findIndex((candidate) => `${candidate.name}-${candidate.size}-${candidate.lastModified}` === key) === index;
      });
      return { ...prev, imageFiles: uniqueFiles };
    });
    event.target.value = "";
  };

  const removeExistingImage = (index) => {
    setForm((prev) => ({
      ...prev,
      existingImages: prev.existingImages.filter((_, idx) => idx !== index),
    }));
  };

  return (
    <div className="hk-admin-page">
      <div className="hk-page-body">
        <div className="hk-page-header">
          <div>
            <div className="hk-breadcrumb">Dashboard › Inventory</div>
            <h1 className="hk-page-title">Product Management</h1>
            <p className="hk-page-sub">Add, approve, reject and manage marketplace products</p>
          </div>
          <button className="hk-btn hk-btn--primary" onClick={() => openModal()}>+ Add Product</button>
        </div>

        {formError && <div className="hk-alert hk-alert--error">{formError}</div>}
        {formSuccess && <div className="hk-alert hk-alert--success">{formSuccess}</div>}

        <div className="hk-stats">
          <div className="hk-stat hk-stat--maroon">
            <span>📦</span>
            <div><div className="hk-stat-val">{stats.total}</div><div className="hk-stat-label">Total Items</div></div>
          </div>
          <div className="hk-stat hk-stat--gold">
            <span>⏳</span>
            <div><div className="hk-stat-val">{stats.pending}</div><div className="hk-stat-label">Pending Review</div></div>
          </div>
          <div className="hk-stat hk-stat--red">
            <span>⚠️</span>
            <div><div className="hk-stat-val">{stats.lowStock}</div><div className="hk-stat-label">Low Stock</div></div>
          </div>
          <div className="hk-stat hk-stat--green">
            <span>💎</span>
            <div><div className="hk-stat-val">₹{stats.value.toLocaleString()}</div><div className="hk-stat-label">Stock Value</div></div>
          </div>
        </div>

        <div className="hk-toolbar" style={{ gap: 12 }}>
          <div className="hk-search-wrap">
            <span className="hk-search-icon">🔍</span>
            <input
              className="hk-search-input"
              placeholder="Search by title, category, owner"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="hk-select" value={catF} onChange={(e) => setCatF(e.target.value)}>
            <option value="All">All Categories</option>
            {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
          </select>

          <select className="hk-select" value={statusF} onChange={(e) => setStatusF(e.target.value)}>
            <option value="All">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="hk-table-wrap">
          <table className="hk-table">
            <thead>
              <tr>
                <th>Product Info</th>
                <th>Category</th>
                <th>Owner</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Approval</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: "center" }}>Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: "center" }}>No products found in the catalog.</td></tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="hk-user-cell">
                        <div className="hk-avatar" style={{ borderRadius: 8, background: "#f0f0f0", color: "#666" }}>
                          {Array.isArray(p.images) && p.images.some((image) => String(image || "").trim()) ? <img src={getPrimaryImage(p.images)} alt={p.title || "Product"} style={{ width: 30, height: 30, objectFit: "cover" }} onError={(e) => { e.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }} /> : "🖼️"}
                        </div>
                        <div>
                          <div className="hk-user-name">{p.title || "Untitled product"}</div>
                          <div className="hk-user-sub">{String(p._id || "").slice(-6).toUpperCase()}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="hk-cat-badge">{p.categoryId?.name || "Unknown"}</span></td>
                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <span>{p.createdBy?.name || p.artistId?.name || "Unknown"}</span>
                        <span style={{ fontSize: 11, color: "#7a6758" }}>{(p.creatorRole || p.createdBy?.role || "artist") === "admin" ? "Admin" : "Artist"}</span>
                      </div>
                    </td>
                    <td className="hk-td-mono">₹{Number(p.price || 0).toLocaleString()}</td>
                    <td>
                      <span className={`hk-status ${Number(p.stock || 0) < 5 ? "hk-status--pending" : "hk-status--delivered"}`}>{Number(p.stock || 0)} units</span>
                    </td>
                    <td>
                      <span className={`hk-status ${p.approvalStatus === "approved" ? "hk-status--delivered" : p.approvalStatus === "rejected" ? "hk-status--cancelled" : "hk-status--pending"}`}>
                        {p.approvalStatus}
                      </span>
                    </td>
                    <td>
                      <div className="hk-actions">
                        <button className="hk-action-btn" onClick={() => openModal(p)}>📝</button>
                        {p.approvalStatus !== "approved" && <button className="hk-action-btn" onClick={() => reviewProduct(p._id, "approved")}>✓</button>}
                        {p.approvalStatus !== "rejected" && <button className="hk-action-btn" onClick={() => reviewProduct(p._id, "rejected")}>✕</button>}
                        <button className="hk-action-btn hk-action-btn--delete" onClick={() => deleteProduct(p._id)}>🗑</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="hk-overlay" onClick={closeModal}>
          <div className="hk-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="hk-modal-title">{editing ? "Edit Item" : "New Craft Item"}</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 15, marginTop: 15 }}>
              {formError && <div className="hk-alert hk-alert--error">{formError}</div>}

              <div className="hk-field">
                <label style={{ fontSize: 12, fontWeight: "bold" }}>Title</label>
                <input className="hk-search-input" style={{ border: "1px solid #ddd" }} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>

              <div className="hk-field">
                <label style={{ fontSize: 12, fontWeight: "bold" }}>Description</label>
                <textarea className="hk-search-input" style={{ border: "1px solid #ddd" }} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <div className="hk-field" style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: "bold" }}>Price (₹)</label>
                  <input type="number" className="hk-search-input" style={{ border: "1px solid #ddd" }} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </div>
                <div className="hk-field" style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: "bold" }}>Stock</label>
                  <input type="number" className="hk-search-input" style={{ border: "1px solid #ddd" }} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
                </div>
              </div>

              <div className="hk-field">
                <label style={{ fontSize: 12, fontWeight: "bold" }}>Category</label>
                <select className="hk-select" style={{ width: "100%" }} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                  <option value="">Select category</option>
                  {activeCategories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>

              <div className="hk-field">
                <label style={{ fontSize: 12, fontWeight: "bold" }}>Upload Product Images</label>
                <input type="file" multiple accept="image/*" className="hk-search-input" style={{ border: "1px solid #ddd", padding: 10 }} onChange={onFileChange} />
                <div style={{ fontSize: 12, color: "#666", marginTop: 6 }}>
                  {form.imageFiles.length ? `${form.imageFiles.length} file(s) selected` : "Select image files (JPG/PNG/WebP)"}
                </div>
              </div>

              {editing && form.existingImages.length > 0 && (
                <div className="hk-field">
                  <label style={{ fontSize: 12, fontWeight: "bold" }}>Existing Images</label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(86px, 1fr))", gap: 8 }}>
                    {form.existingImages.map((image, index) => (
                      <div key={`${image}-${index}`} style={{ position: "relative" }}>
                        <img
                          src={resolveImageSrc(image)}
                          alt={`product-${index + 1}`}
                          style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", borderRadius: 8, border: "1px solid #ddd" }}
                          onError={(e) => { e.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }}
                        />
                        <button
                          type="button"
                          onClick={() => removeExistingImage(index)}
                          style={{ position: "absolute", top: 4, right: 4, border: "none", borderRadius: 999, width: 20, height: 20, cursor: "pointer", background: "#7A1C1C", color: "#fff" }}
                          title="Remove image"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {formSuccess && <div className="hk-alert hk-alert--success">{formSuccess}</div>}

              <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                <button className="hk-btn hk-btn--primary" style={{ flex: 2 }} onClick={saveProduct} disabled={submitLoading}>{submitLoading ? "Saving..." : editing ? "Update Product" : "Save Product"}</button>
                <button className="hk-btn" style={{ flex: 1, background: "#eee" }} onClick={closeModal} disabled={submitLoading}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
