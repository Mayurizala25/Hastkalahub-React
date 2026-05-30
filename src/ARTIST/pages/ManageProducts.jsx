import React, { useEffect, useMemo, useState } from "react";
import { artisanAPI, userAPI } from "../../api";
import { DEFAULT_PRODUCT_IMAGE, getPrimaryImage, resolveImageSrc } from "../../utils/imageUtils";
import { toast } from "react-hot-toast";
import "../style/ManageProducts.css";

const stockClass = (s) => (s === 0 ? "mp-stock mp-stock--out" : s < 5 ? "mp-stock mp-stock--low" : "mp-stock mp-stock--normal");
const stockLabel = (s) => (s === 0 ? "Out of stock" : `${s} units`);
const normalizeStatus = (value = "") => String(value).trim().toLowerCase() || "pending";
const formatStatus = (value = "") => normalizeStatus(value).replace(/^[a-z]/, (match) => match.toUpperCase());

export default function ManageProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "",
    price: "",
    stock: "",
    existingImages: [],
    imageFiles: [],
  });

  const fetchProducts = async () => {
    try {
      const response = await artisanAPI.getProducts();
      setProducts(response.data?.data || []);
    } catch (error) {
      setFormError(error.response?.data?.message || "Error fetching products.");
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await userAPI.getCategories();
      setCategories(response.data?.data || []);
    } catch (error) {
      setFormError(error.response?.data?.message || "Error fetching categories.");
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const filtered = useMemo(
    () =>
      products.filter((p) => {
        const matchSearch =
          p.title.toLowerCase().includes(search.toLowerCase()) ||
          (p.categoryId?.name || "").toLowerCase().includes(search.toLowerCase());
        const matchCat = category === "All Categories" || (p.categoryId?.name || "") === category;
        return matchSearch && matchCat;
      }),
    [products, search, category]
  );

  const resetForm = () => {
    setForm({ name: "", description: "", category: "", price: "", stock: "", existingImages: [], imageFiles: [] });
    setEditingProduct(null);
  };

  const handleAdd = async () => {
    if (submitLoading) return;
    if (!form.name.trim() || !form.description.trim() || !form.price || !form.category) {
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

    if (!form.imageFiles.length) {
      setFormError("Please upload at least one product image.");
      return;
    }

    setSubmitLoading(true);
    setFormError("");
    setFormSuccess("");

    try {
      const payload = new FormData();
      payload.append("title", form.name.trim());
      payload.append("description", form.description.trim());
      payload.append("categoryId", form.category);
      payload.append("price", String(normalizedPrice));
      payload.append("stock", String(normalizedStock));
      form.imageFiles.forEach((file) => payload.append("images", file));

      await artisanAPI.addProduct(payload);
      setShowModal(false);
      toast.success("Product submitted for admin approval.");
      resetForm();
      fetchProducts();
    } catch (error) {
      const msg = error.response?.data?.message || "Error adding product";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.title,
      description: product.description,
      category: product.categoryId?._id || "",
      price: product.price,
      stock: product.stock,
      existingImages: Array.isArray(product.images) ? product.images : [],
      imageFiles: [],
    });
    setFormError("");
    setFormSuccess("");
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (submitLoading) return;
    if (!form.name.trim() || !form.description.trim() || !form.price || !form.category) {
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

    if (!(form.existingImages.length || form.imageFiles.length)) {
      setFormError("Please keep at least one image or upload a new image.");
      return;
    }

    setSubmitLoading(true);
    setFormError("");
    setFormSuccess("");

    try {
      const payload = new FormData();
      payload.append("title", form.name.trim());
      payload.append("description", form.description.trim());
      payload.append("categoryId", form.category);
      payload.append("price", String(normalizedPrice));
      payload.append("stock", String(normalizedStock));
      form.existingImages.forEach((image) => payload.append("existingImages", image));
      form.imageFiles.forEach((file) => payload.append("images", file));

      await artisanAPI.updateProduct(editingProduct._id, payload);
      setShowModal(false);
      toast.success("Product updated successfully.");
      resetForm();
      fetchProducts();
    } catch (error) {
      const msg = error.response?.data?.message || "Error updating product";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (productId) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await artisanAPI.deleteProduct(productId);
      toast.success("Product deleted successfully.");
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || "Error deleting product");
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

  const activeCount = products.filter((p) => p.isActive).length;
  const outOfStock = products.filter((p) => p.stock === 0).length;

  return (
    <>
      <div className="page-header">
        <div className="page-header-text">
          <span className="page-eyebrow">Inventory</span>
          <h1 className="page-title">Manage Products</h1>
          <p className="page-subtitle">{products.length} products · {activeCount} active</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Product
        </button>
      </div>


      <div className="mp-stats-row">
        {[
          { v: products.length, l: "Total Products" },
          { v: activeCount, l: "Active" },
          { v: products.length - activeCount, l: "Inactive" },
          { v: outOfStock, l: "Out of Stock" },
        ].map(({ v, l }) => (
          <div key={l} className="mp-stat-chip">
            <span>{v}</span>
            <span>{l}</span>
          </div>
        ))}
      </div>

      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="mp-filter-bar">
          <div className="mp-search-wrap">
            <span className="mp-search-icon">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input className="mp-search-input" placeholder="Search products or categories…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="mp-filter-select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option>All Categories</option>
            {categories.map((c) => <option key={c._id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="panel">
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Approval</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" style={{ textAlign: "center", padding: "20px" }}>Loading products...</td></tr>
              ) : filtered.length === 0 ? (
                <tr className="mp-empty-row">
                  <td colSpan={7}>
                    <div className="mp-empty-state">
                      <span className="mp-empty-icon">📦</span>
                      <span className="mp-empty-text">No products found.</span>
                      <span className="mp-empty-sub">{search ? `No results for "${search}"` : "Add your first product to get started."}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="product-cell">
                        <div className="product-thumb">
                          {Array.isArray(p.images) && p.images.some((image) => String(image || "").trim()) ? <img src={getPrimaryImage(p.images)} alt={p.title} style={{ width: "40px", height: "40px", objectFit: "cover" }} onError={(e) => { e.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }} /> : "📦"}
                        </div>
                        <span className="product-name">{p.title}</span>
                      </div>
                    </td>
                    <td><span className="mp-category-chip">{p.categoryId?.name || "Unknown"}</span></td>
                    <td style={{ fontWeight: 600 }}>₹{p.price.toLocaleString()}</td>
                    <td><span className={stockClass(p.stock)}>{stockLabel(p.stock)}</span></td>
                    <td>
                      <span className={`mp-status-pill ${p.isActive ? "mp-status-pill--success" : "mp-status-pill--danger"}`}>
                        {p.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <span className={`mp-status-pill ${normalizeStatus(p.approvalStatus) === "approved" ? "mp-status-pill--success" : normalizeStatus(p.approvalStatus) === "rejected" ? "mp-status-pill--danger" : "mp-status-pill--warning"}`}>
                        {formatStatus(p.approvalStatus)}
                      </span>
                    </td>
                    <td>
                      <div className="mp-actions">
                        <button className="mp-btn-edit" onClick={() => handleEdit(p)}>Edit</button>
                        <button className="mp-btn-delete" onClick={() => handleDelete(p._id)}>Delete</button>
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
        <div className="mp-modal-overlay" onClick={(e) => e.target === e.currentTarget && (setShowModal(false), resetForm())}>
          <div className="mp-modal">
            <div className="mp-modal-header">
              <div>
                <p className="mp-modal-title">{editingProduct ? "Edit Product" : "Add New Product"}</p>
                <p className="mp-modal-subtitle">{editingProduct ? "Update your craft item" : "Fill in your craft item details"}</p>
              </div>
              <button className="mp-modal-close" onClick={() => { setShowModal(false); resetForm(); }}>✕</button>
            </div>

            <div className="mp-modal-body">
              <div className="form-grid">
                <div className="form-group full-width">
                  <label className="form-label">Product Name <span className="mp-req">*</span></label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Description <span className="mp-req">*</span></label>
                  <textarea className="form-textarea" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>

                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="">Select…</option>
                    {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Price (₹) <span className="mp-req">*</span></label>
                  <input className="form-input" type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </div>

                <div className="form-group">
                  <label className="form-label">Stock Units</label>
                  <input className="form-input" type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Upload Product Images</label>
                  <input className="form-input" type="file" multiple accept="image/*" onChange={onFileChange} />
                  <div style={{ marginTop: 6, fontSize: 12, color: "#667085" }}>
                    {form.imageFiles.length ? `${form.imageFiles.length} file(s) selected` : "Select one or more product images"}
                  </div>
                </div>

                {editingProduct && form.existingImages.length > 0 && (
                  <div className="form-group full-width">
                    <label className="form-label">Existing Images</label>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(86px, 1fr))", gap: 8 }}>
                      {form.existingImages.map((image, index) => (
                        <div key={`${image}-${index}`} style={{ position: "relative" }}>
                          <img
                            src={resolveImageSrc(image)}
                            alt={`existing-${index + 1}`}
                            style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", borderRadius: 8, border: "1px solid #ddd" }}
                            onError={(e) => { e.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }}
                          />
                          <button
                            type="button"
                            onClick={() => removeExistingImage(index)}
                            style={{ position: "absolute", top: 4, right: 4, border: "none", borderRadius: 999, width: 20, height: 20, background: "#7A1C1C", color: "#fff", cursor: "pointer" }}
                            title="Remove image"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mp-modal-footer">
                <button className="btn btn-outline" onClick={() => { if (!submitLoading) { setShowModal(false); resetForm(); } }} disabled={submitLoading}>Cancel</button>
                <button className="btn btn-primary" onClick={editingProduct ? handleUpdate : handleAdd} disabled={submitLoading || !form.name.trim() || !form.description.trim() || !form.price || !form.category}>
                  {submitLoading ? "Saving..." : editingProduct ? "Update Product" : "Add Product"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
