import React from "react";
import { Navigate, useParams } from "react-router-dom";

function CategoryProducts() {
  const { category } = useParams();

  return <Navigate to={`/products?category=${encodeURIComponent(category || "all")}`} replace />;
}

export default CategoryProducts;
