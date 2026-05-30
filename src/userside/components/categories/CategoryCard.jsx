import React from "react";
import { resolveImageSrc } from "../../../utils/imageUtils";

export default function CategoryCard({ category, selected, onSelect }) {
  return (
    <button
      type="button"
      className={`cat-card ${selected ? "cat-card--active" : ""}`}
      onClick={() => onSelect(category)}
      title={category.description || category.name}
    >
      <div className="cat-card__image-wrap">
        <img
          src={resolveImageSrc(category.image, `https://placehold.co/320x180/e6f1f3/2C6672?text=${encodeURIComponent(category.name)}`)}
          alt={category.name}
          className="cat-card__image"
          onError={(e) => {
            e.currentTarget.src = `https://placehold.co/320x180/e6f1f3/2C6672?text=${encodeURIComponent(category.name)}`;
          }}
        />
      </div>
      <div className="cat-card__body">
        <h4>{category.name}</h4>
        {category.description && <p>{category.description}</p>}
      </div>
    </button>
  );
}
