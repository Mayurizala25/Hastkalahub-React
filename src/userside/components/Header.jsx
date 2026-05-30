import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authAPI, clearAuthStorage, getAuthSession, isTokenExpired } from '../../api';
import shopStorage from '../../services/shopStorage';
import { useLanguage } from '../../context/LanguageContext';
import '../styles/userLayout.css';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [hasScrollShadow, setHasScrollShadow] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);

  const navigate = useNavigate();
  const { t } = useTranslation();
  const { language, toggleLanguage } = useLanguage();
  const profileDropdownRef = useRef(null);

  const session = getAuthSession();
  const isLoggedIn = Boolean(session?.token) && !isTokenExpired(session?.token);
  const user = session?.user;
  const currentRole = user?.role || session?.role;

  // Cart sync logic
  useEffect(() => {
    function syncCart() {
      setCartCount(shopStorage.getCartCount());
    }
    syncCart();
    const handleStorageChange = () => syncCart();
    const handleCartEvent = () => syncCart();
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('hkh-cart-updated', handleCartEvent);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('hkh-cart-updated', handleCartEvent);
    };
  }, []);

  useEffect(() => {
    function syncWishlist() {
      setWishlistCount(shopStorage.getWishlistCount());
    }
    syncWishlist();
    const handleStorageChange = () => syncWishlist();
    const handleWishlistEvent = () => syncWishlist();
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('hkh-wishlist-updated', handleWishlistEvent);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('hkh-wishlist-updated', handleWishlistEvent);
    };
  }, []);

  // Scroll shadow effect
  useEffect(() => {
    const handleScroll = () => {
      setHasScrollShadow(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/marketplace?search=${encodeURIComponent(searchQuery)}`);
      setSearchQuery('');
      setIsMenuOpen(false);
    }
  };

  const handleLogout = async () => {
    setIsProfileDropdownOpen(false);
    setIsMenuOpen(false);
    try {
      await authAPI.logout();
    } catch {
      // ignore
    } finally {
      clearAuthStorage();
      navigate('/login', { replace: true });
    }
  };

  const getDashboardLink = () => {
    if (currentRole === 'admin') return '/admin/dashboard';
    if (currentRole === 'artist') return '/artist/dashboard';
    return '/dashboard';
  };

  return (
    <header className={`header ${hasScrollShadow ? 'header--scrolled' : ''}`}>
      <div className="header__container">
        {/* Logo */}
        <div className="header__logo">
          <NavLink to="/" className="logo">
            <span className="logo__mark" aria-hidden="true">
              <span className="logo__mark-initials">HK</span>
            </span>
            <span className="logo__brand">
              <span className="logo__text">HastKalaHub</span>
              <span className="logo__subtext">Art Marketplace</span>
            </span>
          </NavLink>
        </div>

        {/* Desktop Navigation */}
        <nav className="header__nav header__nav--desktop">
          <NavLink
            to="/"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
            end
          >
            {t('nav.home', 'Home')}
          </NavLink>
          <NavLink
            to="/marketplace"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
          >
            {t('nav.shop', 'Shop')}
          </NavLink>
          <NavLink
            to="/artists"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
          >
            {t('nav.artists', 'Artists')}
          </NavLink>
          <NavLink
            to="/categories"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
          >
            {t('nav.categories', 'Categories')}
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
          >
            {t('nav.about', 'About')}
          </NavLink>
        </nav>

        {/* Search Bar */}
        <form className="header__search" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder={t('nav.search', 'Search products...')}
            className="search__input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search artworks and artists"
          />
          <button type="submit" className="search__button" aria-label="Submit search">
            🔍
          </button>
        </form>

        {/* Header Actions */}
        <div className="header__actions">
          <button
            className="action-btn action-btn--secondary"
            type="button"
            onClick={toggleLanguage}
            title={t('nav.language', 'Change language')}
          >
            {language === 'en' ? 'ગુજરાતી' : 'English'}
          </button>

          {/* Wishlist */}
          <button
            className="action-btn action-btn--icon"
            aria-label="Wishlist"
            onClick={() => navigate('/wishlist')}
            title="Wishlist"
          >
            ❤️
            {wishlistCount > 0 && <span className="badge">{wishlistCount}</span>}
          </button>

          {/* Cart */}
          <button
            className="action-btn action-btn--icon action-btn--with-badge"
            aria-label="Shopping cart"
            onClick={() => navigate('/cart')}
            title="Shopping Cart"
          >
            🛒
            {cartCount > 0 && (
              <span className="badge">{cartCount}</span>
            )}
          </button>

          {/* Profile Dropdown */}
          {isLoggedIn && user ? (
            <div className="profile-dropdown" ref={profileDropdownRef}>
              <button
                className="action-btn action-btn--profile"
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                aria-label="User profile menu"
                aria-expanded={isProfileDropdownOpen}
              >
                <span className="profile-avatar">👤</span>
                <span className="profile-name">{user.name || t('nav.account', 'My Account')}</span>
              </button>

              {isProfileDropdownOpen && (
                <div className="dropdown-menu" role="menu">
                  <NavLink
                    to="/profile"
                    className="dropdown-item"
                    onClick={() => setIsProfileDropdownOpen(false)}
                  >
                    👤 {t('nav.myProfile')}
                  </NavLink>
                  <NavLink
                    to="/orders"
                    className="dropdown-item"
                    onClick={() => setIsProfileDropdownOpen(false)}
                  >
                    📦 {t('nav.myOrders')}
                  </NavLink>
                  <NavLink
                    to="/settings"
                    className="dropdown-item"
                    onClick={() => setIsProfileDropdownOpen(false)}
                  >
                    ⚙️ {t('nav.settings')}
                  </NavLink>
                  {(currentRole === 'artist' || currentRole === 'admin') && (
                    <>
                      <div className="dropdown-divider" />
                      <NavLink
                        to={getDashboardLink()}
                        className="dropdown-item"
                        onClick={() => setIsProfileDropdownOpen(false)}
                      >
                        🎨 {currentRole === 'admin' ? t('nav.adminDashboard') : t('nav.artistDashboard')}
                      </NavLink>
                    </>
                  )}
                  <div className="dropdown-divider" />
                  <button
                    className="dropdown-item dropdown-item--logout"
                    onClick={handleLogout}
                  >
                    🚪 {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-buttons">
              <NavLink
                to="/login"
                className="action-btn action-btn--secondary"
              >
                {t('nav.login', 'Login')}
              </NavLink>
              &nbsp;
              <NavLink
                to="/register"
                className="action-btn action-btn--primary"
              >
                {t('nav.register', 'Register')}
              </NavLink>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Menu */}
        <button
          className={`header__hamburger ${isMenuOpen ? 'header__hamburger--open' : ''}`}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle mobile menu"
          aria-expanded={isMenuOpen}
        >
          <span className="hamburger__line" />
          <span className="hamburger__line" />
          <span className="hamburger__line" />
        </button>
      </div>

      {/* Mobile Navigation Menu */}
      {isMenuOpen && (
        <nav className="header__nav header__nav--mobile">
          <NavLink
            to="/"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
            onClick={() => setIsMenuOpen(false)}
            end
          >
            {t('nav.home', 'Home')}
          </NavLink>
          <NavLink
            to="/marketplace"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
            onClick={() => setIsMenuOpen(false)}
          >
            {t('nav.shop', 'Shop')}
          </NavLink>
          <NavLink
            to="/artists"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
            onClick={() => setIsMenuOpen(false)}
          >
            {t('nav.artists', 'Artists')}
          </NavLink>
          <NavLink
            to="/categories"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
            onClick={() => setIsMenuOpen(false)}
          >
            {t('nav.categories', 'Categories')}
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) => `nav__link ${isActive ? 'nav__link--active' : ''}`}
            onClick={() => setIsMenuOpen(false)}
          >
            {t('nav.about', 'About')}
          </NavLink>
          <button
            type="button"
            className="action-btn action-btn--secondary action-btn--full-width"
            onClick={toggleLanguage}
          >
            {language === 'en' ? 'ગુજરાતી' : 'English'}
          </button>
          <div className="mobile-nav__divider" />
          {!isLoggedIn && (
            <div className="mobile-nav__auth">
              <NavLink
                to="/login"
                className="action-btn action-btn--secondary action-btn--full-width"
                onClick={() => setIsMenuOpen(false)}
              >
                {t('nav.login', 'Login')}
              </NavLink>
              <NavLink
                to="/register"
                className="action-btn action-btn--primary action-btn--full-width"
                onClick={() => setIsMenuOpen(false)}
              >
                {t('nav.register', 'Register')}
              </NavLink>
            </div>
          )}
        </nav>
      )}
    </header>
  );
};

export default Header;
