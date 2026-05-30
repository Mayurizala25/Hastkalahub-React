import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { userAPI } from "../../api";
import shopStorage from "../../services/shopStorage";
import { DEFAULT_PRODUCT_IMAGE, getPrimaryImage } from "../../utils/imageUtils";

export default function Wishlist() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(() => shopStorage.getWishlist());

  useEffect(() => {
    const load = async () => {
      try {
        const response = await userAPI.getProducts();
        setProducts((response.data?.data || []).filter(
          (product) => product.approvalStatus === 'approved' && product.isActive
        ));
      } catch {
        setProducts([]);
      }
    };

    load();

    const sync = () => setWishlistIds(shopStorage.getWishlist());
    window.addEventListener("hkh-wishlist-updated", sync);
    return () => window.removeEventListener("hkh-wishlist-updated", sync);
  }, []);

  useEffect(() => {
    if (!products.length || !wishlistIds.length) return;

    const productIds = new Set(products.map((product) => product._id));
    const validWishlistIds = wishlistIds.filter((id) => productIds.has(id));

    if (validWishlistIds.length !== wishlistIds.length) {
      shopStorage.setWishlist(validWishlistIds);
      setWishlistIds(validWishlistIds);
    }
  }, [products, wishlistIds]);

  const wishlistProducts = useMemo(
    () => products.filter((product) => wishlistIds.includes(product._id)),
    [products, wishlistIds]
  );

  const removeFromWishlist = (productId) => {
    shopStorage.toggleWishlist(productId);
    setWishlistIds(shopStorage.getWishlist());
  };

  if (!wishlistProducts.length) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "60px 20px",
          fontFamily: "'DM Sans', sans-serif",
          textAlign: "center",
          background: "#faf7f3",
        }}
      >
        <span style={{ fontSize: 64, marginBottom: 20 }}>❤️</span>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: "#3d2b1a", margin: "0 0 10px" }}>
          {t("account.wishlist")}
        </h2>
        <p style={{ color: "#888", marginBottom: 28 }}>
          You haven't saved any items yet. Browse our collection and heart the ones you love!
        </p>
        <Link
          to="/products"
          style={{
            padding: "12px 28px",
            borderRadius: 28,
            background: "#8b5e3c",
            color: "#fff",
            textDecoration: "none",
            fontWeight: 700,
            fontSize: 15,
          }}
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div style={{ padding: 24, background: "#FAF3EA", minHeight: "70vh" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <h1 style={{ color: "#7A1C1C", marginBottom: 16 }}>{t("account.wishlist", "Wishlist")}</h1>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
          {wishlistProducts.map((product) => (
            <article
              key={product._id}
              style={{ background: "#fff", borderRadius: 14, border: "1px solid #e9ddcc", overflow: "hidden", boxShadow: "0 8px 22px rgba(122, 28, 28, 0.1)" }}
            >
              <img src={getPrimaryImage(product.images)} alt={product.title} style={{ width: "100%", height: 170, objectFit: "cover" }} onError={(e) => { e.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }} />
              <div style={{ padding: 12 }}>
                <h3 style={{ margin: "0 0 6px", color: "#3f2a1f", fontSize: 16 }}>{product.title}</h3>
                <p style={{ margin: "0 0 10px", color: "#7A1C1C", fontWeight: 700 }}>₹{Number(product.price).toLocaleString()}</p>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${product._id}`)}
                    style={{ flex: 1, border: "none", borderRadius: 8, background: "#7A1C1C", color: "#fff", padding: "8px 10px", cursor: "pointer" }}
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product._id)}
                    style={{ border: "1px solid #d9c8b4", borderRadius: 8, background: "#fff", color: "#7A1C1C", padding: "8px 10px", cursor: "pointer" }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
