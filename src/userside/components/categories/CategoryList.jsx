import React from "react";
import CategoryCard from "./CategoryCard";
import "../../styles/CategoryList.css";

export default function CategoryList({ categories, selectedCategoryId, onSelectCategory }) {
  return (
    <section className="cat-list">
      <div className="cat-list__header">
        <h2>Browse Categories</h2>
      </div>
      <div className="cat-list__grid">
        {categories.map((cat) => (
          <CategoryCard
            key={cat._id}
            category={cat}
            selected={selectedCategoryId === cat._id}
            onSelect={onSelectCategory}
          />
        ))}
      </div>
    </section>
  );
}
