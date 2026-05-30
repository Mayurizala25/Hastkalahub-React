import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { userAPI } from '../../api';
import ProductList from '../components/categories/ProductList';
import '../styles/Products.css';

const CATEGORY_FALLBACK_IMAGE = '/images/fallback.svg';

const normalizeCategoryName = (value) => String(value || '').trim().toLowerCase();

const getOwnerId = (product) => {
  const owner = product?.createdBy || product?.artistId;
  if (!owner) return '';
  if (typeof owner === 'string') return owner;
  return String(owner._id || owner.id || '');
};

const toCategoryImage = (category) => {
  const raw = String(category?.image || '').trim();
  if (raw) {
    if (/^(https?:|data:)/i.test(raw)) return raw;
    if (raw.startsWith('/images/')) return raw;
    if (raw.startsWith('images/')) return `/${raw}`;
    const fileName = raw.split('/').filter(Boolean).pop();
    if (fileName) return `/images/${fileName}`;
  }

  const slug = String(category?.name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!slug) return CATEGORY_FALLBACK_IMAGE;
  return `/images/${slug}.jpg`;
};

const Products = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const debugImageUrls = String(import.meta.env.VITE_DEBUG_IMAGE_URLS || '').toLowerCase() === 'true';
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [artistFilter, setArtistFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const isArtistsPage = location.pathname === '/artists';
  const isCategoriesPage = location.pathname === '/categories';

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        userAPI.getProducts(),
        userAPI.getCategories()
      ]);
      const fetchedProducts = (productsRes.data?.data || []).filter(
        (product) => product.approvalStatus === 'approved' && product.isActive
      );

      if (debugImageUrls) {
        console.table(
          fetchedProducts.map((product) => ({
            id: product._id,
            title: product.title,
            primaryImage: Array.isArray(product.images) ? (product.images[0] || '') : '',
          }))
        );

        fetchedProducts.forEach((product) => {
          console.log('product.images:', product.title, product.images);
        });
      }

      setProducts(fetchedProducts);
      setCategories(categoriesRes.data?.data || []);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  }, [debugImageUrls]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    const queryCategory = searchParams.get('category') || 'all';
    const queryArtist = searchParams.get('artist') || 'all';
    const querySearch = searchParams.get('search') || '';

    setCategoryFilter(queryCategory);
    setArtistFilter(queryArtist);
    setSearchTerm(querySearch);
  }, [searchParams]);

  const artists = products
    .map((product) => ({
      id: getOwnerId(product),
      owner: product.createdBy || product.artistId,
    }))
    .filter(({ id }) => Boolean(id))
    .reduce((acc, owner) => {
      if (!acc.some((item) => item._id === owner.id)) {
        acc.push({
          _id: owner.id,
          name: owner.owner?.name || 'Artist',
        });
      }
      return acc;
    }, []);

  const updateQuery = (nextCategory, nextArtist, nextSearch) => {
    const nextParams = new URLSearchParams();
    if (nextCategory && nextCategory !== 'all') nextParams.set('category', nextCategory);
    if (nextArtist && nextArtist !== 'all') nextParams.set('artist', nextArtist);
    if (nextSearch && nextSearch.trim()) nextParams.set('search', nextSearch.trim());
    setSearchParams(nextParams);
  };

  const filteredProducts = products.filter((product) => {
    const categoryName = product.categoryName || product.categoryId?.name || product.categoryId || '';
    const ownerId = getOwnerId(product);

    const matchesCategory = categoryFilter === 'all'
      || normalizeCategoryName(categoryName) === normalizeCategoryName(categoryFilter)
      || product.categoryId?.toString() === categoryFilter;

    const matchesArtist = artistFilter === 'all'
      || ownerId === artistFilter;

    const search = searchTerm.toLowerCase();
    const matchesSearch =
      (product.title || '').toLowerCase().includes(search) ||
      (product.description || '').toLowerCase().includes(search) ||
      (categoryName || '').toLowerCase().includes(search) ||
      (product.createdBy?.name || product.artistId?.name || '').toLowerCase().includes(search);

    return matchesCategory && matchesArtist && matchesSearch;
  });

  return (
    <div className="products-page">
      <div className="products-header">
        <h1>
          {isArtistsPage
            ? t('nav.artists', 'Artisans of Gujarat')
            : isCategoriesPage
              ? t('nav.categories', 'Craft Categories')
              : t('nav.products', 'Handmade Marketplace')}
        </h1>
        <p>
          {isArtistsPage
            ? t('products.artistsSubtitle', 'Meet the masters behind the heritage crafts.')
            : isCategoriesPage
              ? t('products.categoriesSubtitle', 'Explore the diverse world of Gujarati handicrafts.')
              : t('products.subtitle', 'Discover amazing handmade products from talented artisans')}
        </p>
        {!isCategoriesPage && (
          <div className="products-filters">
            <input
              type="text"
              placeholder={t('products.searchPlaceholder', 'Search products or artists...')}
              value={searchTerm}
              onChange={(e) => {
                const nextValue = e.target.value;
                setSearchTerm(nextValue);
                updateQuery(categoryFilter, artistFilter, nextValue);
              }}
              className="search-input"
            />
            {!isArtistsPage && (
              <select
                value={categoryFilter}
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setCategoryFilter(nextValue);
                  updateQuery(nextValue, artistFilter, searchTerm);
                }}
                className="filter-select"
              >
                <option value="all">{t('products.filterAll', 'All Categories')}</option>
                {categories.map((category) => (
                  <option key={category._id || category.name} value={category.name}>{category.name}</option>
                ))}
              </select>
            )}
            <select
              value={artistFilter}
              onChange={(e) => {
                const nextValue = e.target.value;
                setArtistFilter(nextValue);
                updateQuery(categoryFilter, nextValue, searchTerm);
              }}
              className="filter-select"
            >
              <option value="all">{t('products.allArtists', 'All Artists')}</option>
              {artists.map((artist) => (
                <option key={artist._id} value={artist._id}>{artist.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="loading">
          <div className="loader-spinner"></div>
          <p>{t('common.loading', 'Loading...')}</p>
        </div>
      ) : isCategoriesPage ? (
        <div className="category-grid">
          {categories.map((category) => {
            const imageSrc = toCategoryImage(category);
            return (
              <button
                key={category._id || category.name}
                type="button"
                className="category-card"
                onClick={() => navigate(`/products?category=${encodeURIComponent(category.name)}`)}
              >
                <div className="category-card__image-wrap">
                  <img
                    src={imageSrc}
                    alt={category.name}
                    className="category-card__image"
                    onError={(e) => {
                      e.currentTarget.src = CATEGORY_FALLBACK_IMAGE;
                    }}
                  />
                </div>
                <h3 className="category-card__title">{category.name}</h3>
              </button>
            );
          })}
        </div>
      ) : isArtistsPage ? (
        <div className="artist-grid">
          {artists.length > 0 ? (
            artists.filter(a => {
              if (!searchTerm) return true;
              return a.name.toLowerCase().includes(searchTerm.toLowerCase());
            }).map((artist) => (
              <div key={artist._id} className="artist-card" onClick={() => {
                setArtistFilter(artist._id);
                updateQuery('all', artist._id, '');
                navigate(`/products?artist=${artist._id}`);
              }}>
                <div className="artist-card__avatar">
                  {artist.profileImage ? (
                    <img src={resolveImageSrc(artist.profileImage)} alt={artist.name} />
                  ) : (
                    <div className="avatar-placeholder">{artist.name.charAt(0)}</div>
                  )}
                </div>
                <div className="artist-card__info">
                  <h3>{artist.name}</h3>
                  <p className="artist-card__craft">{artist.craftCategory || 'Artisan'}</p>
                  <p className="artist-card__city">📍 {artist.city || 'Gujarat'}</p>
                  <button className="btn-view-profile">View Collection</button>
                </div>
              </div>
            ))
          ) : (
            <div className="no-results">No artists found.</div>
          )}
        </div>
      ) : (
        <>
          <p className="products-count">
            {filteredProducts.length} {t('products.results', 'products found')}
          </p>
          <ProductList products={filteredProducts} />
        </>
      )}
    </div>
  );
};

export default Products;
