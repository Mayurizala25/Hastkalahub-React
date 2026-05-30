import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { DEFAULT_PRODUCT_IMAGE, getPrimaryImage } from '../../../utils/imageUtils';
import shopStorage from '../../../services/shopStorage';
import '../../styles/ProductList.css';

const ProductList = ({ products = [] }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [wishlist, setWishlist] = useState(() => shopStorage.getWishlist());

  useEffect(() => {
    const sync = () => setWishlist(shopStorage.getWishlist());
    window.addEventListener('hkh-wishlist-updated', sync);
    return () => window.removeEventListener('hkh-wishlist-updated', sync);
  }, []);

  if (!products.length) {
    return <div className="prod-list-state">No products found for this filter.</div>;
  }

  const handleAddToCart = (e, product) => {
    e.stopPropagation();
    shopStorage.addToCart(product, 1);
    toast.success(t('products.addedToCart', 'Added to cart!'));
  };

  const handleBuyNow = (e, product) => {
    e.stopPropagation();
    const items = [{ productId: product._id, quantity: 1, product }];
    toast.success(t('products.redirectingCheckout', 'Redirecting to checkout...'));
    navigate('/checkout', { state: { items } });
  };

  const handleToggleWishlist = (e, product) => {
    e.stopPropagation();
    const result = shopStorage.toggleWishlist(product._id);
    setWishlist(result.items);
    const isWishlisted = result.wishlisted;
    toast.success(
      isWishlisted 
        ? t('products.addedToWishlist', 'Added to wishlist ❤️')
        : t('products.removedFromWishlist', 'Removed from wishlist')
    );
  };

  return (
    <div className="product-grid">
      {products.map((product) => {
        const creator = product.createdBy || product.artistId;
        const creatorRole = product.creatorRole || creator?.role || 'artist';
        const primaryImageSrc = getPrimaryImage(product.images);
        const isWishlisted = wishlist.includes(product._id);

        return (
          <article
            key={product._id}
            className="card"
            style={{ position: 'relative' }}
          >
            <div 
              className="img-box"
              onClick={() => navigate(`/product/${product._id}`)}
              style={{ cursor: 'pointer' }}
            >
              <img
                src={primaryImageSrc}
                alt={product.title}
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                }}
              />
              <span className="tag">{product.categoryId?.name || 'Category'}</span>
              
              {/* Wishlist button - top right */}
              <button
                type="button"
                className={`wishlist-btn ${isWishlisted ? 'wish--active' : ''}`}
                onClick={(e) => handleToggleWishlist(e, product)}
                title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <span className="wish-icon">{isWishlisted ? '❤' : '♡'}</span>
              </button>
            </div>

            <div className="content">
              <h3>{product.title}</h3>
              <p className="artist">by {creator?.name || 'Seller'}</p>
              <p className="creator-line">
                <span className={`creator-role-tag ${creatorRole === 'admin' ? 'creator-role-tag--admin' : 'creator-role-tag--artist'}`}>
                  {creatorRole === 'admin' ? 'Sold by Admin' : 'Sold by Artist'}
                </span>
              </p>
              <div className="price-row">
                <span className="price">Rs. {product.price}</span>
                <span className="stock">Stock: {product.stock}</span>
              </div>

              {/* Action buttons */}
              <div className="action-row">
                <button 
                  className="btn btn-add" 
                  type="button"
                  onClick={(e) => handleAddToCart(e, product)}
                  title="Add to Cart"
                >
                  <span className="btn-emoji">🛒</span>
                  <span className="btn-text">{t('products.addToCart', 'Add to Cart')}</span>
                </button>

                <button 
                  className="btn btn-buy" 
                  type="button"
                  onClick={(e) => handleBuyNow(e, product)}
                  title="Buy Now"
                >
                  <span className="btn-emoji">⚡</span>
                  <span className="btn-text">{t('products.buyNow', 'Buy Now')}</span>
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default ProductList;
