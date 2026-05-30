import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { userAPI } from '../../api';
import shopStorage from '../../services/shopStorage';
import { DEFAULT_PRODUCT_IMAGE, getPrimaryImage, resolveImageSrc } from '../../utils/imageUtils';
import '../styles/ProductDetails.css';
import { toast } from 'react-hot-toast';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [wishlist, setWishlist] = useState(() => shopStorage.getWishlist());
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await userAPI.getProductDetails(id);
        if (response.data?.success) {
          setProduct(response.data.data);
          setRelatedProducts(response.data.relatedProducts || []);
        } else {
          setError(t('products.productNotFound', 'Product Not Found'));
        }
      } catch (err) {
        console.error('Failed to load product details:', err);
        setError(err.response?.data?.message || t('products.errorLoading', 'Something went wrong while loading the product.'));
      } finally {
        setLoading(false);
      }
    };

    if (id) loadProduct();
  }, [id, t]);

  useEffect(() => {
    setActiveImageIndex(0);
  }, [id]);

  useEffect(() => {
    const sync = () => setWishlist(shopStorage.getWishlist());
    window.addEventListener('hkh-wishlist-updated', sync);
    return () => window.removeEventListener('hkh-wishlist-updated', sync);
  }, []);

  const handleAddToCart = () => {
    if (!product) return;
    shopStorage.addToCart(product, quantity);
    toast.success(t('products.addedToCart', 'Added to cart!'));
  };

  const handleBuyNow = () => {
    if (!product) return;
    const items = [{ productId: product._id, quantity: Math.max(1, quantity), product }];
    toast.success(t('products.redirectingCheckout', 'Redirecting to checkout...'));
    navigate('/checkout', { state: { items } });
  };

  const handleToggleWishlist = () => {
    if (!product) return;
    const result = shopStorage.toggleWishlist(product._id);
    setWishlist(result.items);
    const isWishlisted = result.wishlisted;
    toast.success(
      isWishlisted 
        ? t('products.addedToWishlist', 'Added to wishlist ❤️')
        : t('products.removedFromWishlist', 'Removed from wishlist')
    );
  };

  if (loading) {
    return (
      <div className="product-details-state">
        <div className="loader-spinner"></div>
        <p>{t('products.loadingProduct', 'Loading Product...')}</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-details-state product-details-state--error">
        <div className="error-icon">⚠️</div>
        <h2>{error || t('products.productNotFound', 'Product Not Found')}</h2>
        <p>{t('products.errorDescription', 'We couldn\'t find the product you are looking for. It might have been removed or the link is incorrect.')}</p>
        <button className="btn-main" onClick={() => navigate('/products')}>{t('products.backToShop', 'Back to Shop')}</button>
      </div>
    );
  }

  const images = Array.isArray(product.images) && product.images.length
    ? product.images.map((img) => resolveImageSrc(img))
    : [DEFAULT_PRODUCT_IMAGE];
  const activeImage = images[activeImageIndex] || getPrimaryImage(product.images);

  const owner = product.createdBy || product.artistId || {};
  const creatorRole = product.creatorRole || owner.role || 'artist';
  const contactPhone = owner.contactInfo?.phone || owner.phone || '';
  const contactEmail = owner.contactInfo?.email || owner.email || '';
  const isWishlisted = wishlist.includes(product._id);

  return (
    <div className="product-details-page">
      <div className="product-details-card">
        <div className="product-details-image">
          <img
            src={activeImage}
            alt={product.title}
            onError={(e) => {
              e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
            }}
          />
          <div className="product-thumb-row">
            {images.map((image, idx) => (
              <button
                key={`${image}-${idx}`}
                type="button"
                className={`product-thumb-btn ${activeImageIndex === idx ? 'active' : ''}`}
                onClick={() => setActiveImageIndex(idx)}
              >
                <img
                  src={image}
                  alt={`${product.title}-${idx + 1}`}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                  }}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="product-details-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
            <h1>{product.title}</h1>
            <button
              type="button"
              onClick={handleToggleWishlist}
              title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '32px',
                cursor: 'pointer',
                transition: 'transform 0.2s ease',
              }}
              onMouseEnter={(e) => e.target.style.transform = 'scale(1.1)'}
              onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              {isWishlisted ? '❤️' : '🤍'}
            </button>
          </div>

          <p className="product-details-price">Rs. {product.price}</p>
          <p className="product-details-description">{product.description}</p>

          <p><strong>{t('products.category', 'Category')}:</strong> {product.categoryId?.name || '-'}</p>
          <p><strong>{t('products.stock', 'Stock')}:</strong> {product.stock}</p>

          {/* Quantity selector */}
          <div style={{ margin: '16px 0', padding: '12px', background: '#f5f5f5', borderRadius: '8px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
              {t('products.quantity', 'Quantity')}:
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                style={{
                  width: '36px',
                  height: '36px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  background: '#fff',
                  cursor: 'pointer',
                  fontSize: '18px',
                }}
              >
                −
              </button>
              <input
                type="number"
                min="1"
                max={product.stock || 100}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(product.stock || 100, parseInt(e.target.value) || 1)))}
                style={{
                  width: '60px',
                  textAlign: 'center',
                  padding: '8px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '16px',
                }}
              />
              <button
                type="button"
                onClick={() => setQuantity(Math.min(product.stock || 100, quantity + 1))}
                style={{
                  width: '36px',
                  height: '36px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  background: '#fff',
                  cursor: 'pointer',
                  fontSize: '18px',
                }}
              >
                +
              </button>
              <span style={{ color: '#999', fontSize: '14px' }}>Max: {product.stock || 'N/A'}</span>
            </div>
          </div>

          <div className="product-owner-box">
            <h3>{t('products.sellerDetails', 'Seller Details')}</h3>
            {creatorRole === 'admin' ? (
              <div className="owner-details">
                <p><strong>{t('products.adminName', 'Admin Name')}:</strong> {owner.name || '-'}</p>
                <p><strong>{t('products.soldBy', 'Label')}:</strong> {t('products.soldByAdmin', 'Sold by Admin')}</p>
                {contactPhone && <p><strong>{t('products.phone', 'Phone')}:</strong> {contactPhone}</p>}
                {contactEmail && <p><strong>{t('products.email', 'Email')}:</strong> {contactEmail}</p>}
              </div>
            ) : (
              <div className="owner-details">
                <p><strong>{t('products.artistName', 'Artist Name')}:</strong> {owner.name || '-'}</p>
                <p><strong>{t('products.craftCategory', 'Craft Category')}:</strong> {owner.craftCategory || '-'}</p>
                <p><strong>{t('products.bio', 'Bio')}:</strong> {owner.bio || '-'}</p>
                {contactPhone && <p><strong>{t('products.phone', 'Phone')}:</strong> {contactPhone}</p>}
                {contactEmail && <p><strong>{t('products.email', 'Email')}:</strong> {contactEmail}</p>}
              </div>
            )}
          </div>

          <div className="product-details-actions">
            <button 
              type="button" 
              className="product-btn product-btn-primary" 
              onClick={handleAddToCart}
              title="Add selected quantity to cart"
            >
              🛒 {t('products.addToCart', 'Add to Cart')}
            </button>
            <button 
              type="button" 
              className="product-btn product-btn-secondary" 
              onClick={handleBuyNow}
              title="Buy selected quantity now"
              style={{ background: '#8b5e3c' }}
            >
              ⚡ {t('products.buyNow', 'Buy Now')}
            </button>
          </div>
        </div>
      </div>

      {/* Related Products Section */}
      {relatedProducts && relatedProducts.length > 0 && (
        <div style={{ marginTop: '48px', marginBottom: '48px' }}>
          <h2 style={{ marginBottom: '24px', fontSize: '24px', fontWeight: '600' }}>
            {t('products.relatedProducts', 'Related Products')}
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: '20px',
          }}>
            {relatedProducts.map((relProduct) => (
              <div
                key={relProduct._id}
                style={{
                  cursor: 'pointer',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
                onClick={() => {
                  navigate(`/product/${relProduct._id}`);
                  window.scrollTo(0, 0);
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <img
                  src={resolveImageSrc(relProduct.images?.[0] || '')}
                  alt={relProduct.title}
                  style={{
                    width: '100%',
                    height: '180px',
                    objectFit: 'cover',
                  }}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                  }}
                />
                <div style={{ padding: '12px' }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {relProduct.title}
                  </h4>
                  <p style={{ margin: '0', fontSize: '16px', fontWeight: '700', color: '#8b5e3c' }}>
                    Rs. {relProduct.price}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetails;
