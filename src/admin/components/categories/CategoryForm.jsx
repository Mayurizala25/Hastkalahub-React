import React, { useEffect, useMemo, useState } from "react";
import "../../style/categoryForm.css";

export default function CategoryForm({ initialData, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState(
    initialData || { name: "", description: "", image: "", isActive: true }
  );
  const [errors, setErrors] = useState({});

  const title = useMemo(() => (initialData?._id ? "Edit Category" : "Add Category"), [initialData]);
  const imagePreview = form.image || initialData?.image || "";

  useEffect(() => {
    setForm(initialData || { name: "", description: "", image: "", isActive: true });
    setErrors({});
  }, [initialData]);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const onFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setField("image", String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name?.trim()) nextErrors.name = "Name is required";
    if (!form.description?.trim()) nextErrors.description = "Description is required";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    onSubmit({
      name: form.name.trim(),
      description: form.description.trim(),
      image: (form.image || "").trim(),
      isActive: Boolean(form.isActive),
    });
  };

  return (
    <form className="cf-form" onSubmit={handleSubmit}>
      <h3>{title}</h3>

      <label>
        Category Name
        <input
          value={form.name}
          onChange={(e) => setField("name", e.target.value)}
          placeholder="Category name"
        />
        {errors.name && <span className="cf-error">{errors.name}</span>}
      </label>

      <label>
        Description
        <textarea
          rows={3}
          value={form.description}
          onChange={(e) => setField("description", e.target.value)}
          placeholder="Describe this category"
        />
        {errors.description && <span className="cf-error">{errors.description}</span>}
      </label>

      <label>
        Category Image URL
        <input
          value={form.image}
          onChange={(e) => setField("image", e.target.value)}
          placeholder="https://..."
        />
      </label>

      <label>
        Or Upload Image
        <input type="file" accept="image/*" onChange={onFileChange} />
      </label>

      {imagePreview && (
        <div className="cf-preview">
          <span>Image Preview</span>
          <img
            src={imagePreview}
            alt={form.name || "Category preview"}
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        </div>
      )}

      <div className="cf-row">
        <button
          type="button"
          className={`cf-toggle ${form.isActive ? "active" : ""}`}
          onClick={() => setField("isActive", !form.isActive)}
        >
          {form.isActive ? "Active" : "Inactive"}
        </button>
      </div>

      <div className="cf-actions">
        <button type="button" className="cf-btn cf-btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="cf-btn" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
      </div>
    </form>
  );
}
