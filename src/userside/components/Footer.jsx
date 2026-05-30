import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import '../styles/userLayout.css';

const Footer = () => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [emailError, setEmailError] = useState('');

  const handleSubscribe = (e) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!email.trim()) {
      setEmailError(t('common.required', 'This field is required.'));
      return;
    }
    
    if (!emailRegex.test(email)) {
      setEmailError(t('common.invalidEmail', 'Please enter a valid email.'));
      return;
    }
    
    setSubscribed(true);
    setEmail('');
    setEmailError('');
    setTimeout(() => setSubscribed(false), 3000);
  };

  return (
    <footer className="footer">
      {/* Footer Content */}
      <div className="footer__container">
        
        {/* About Section */}
        <div className="footer__section footer__section--about">
          <h3 className="footer__heading">HastKalaHub</h3>
          <p className="footer__description">
            {t('footer.tagline', 'Discover Premium Handmade & Traditional Gujarati Products.')}
          </p>
          <div className="footer__social">
            <a 
              href="https://facebook.com" 
              className="social-icon" 
              aria-label="Facebook"
              target="_blank"
              rel="noopener noreferrer"
              title="Facebook"
            >
              f
            </a>
            <a 
              href="https://instagram.com" 
              className="social-icon" 
              aria-label="Instagram"
              target="_blank"
              rel="noopener noreferrer"
              title="Instagram"
            >
              📷
            </a>
            <a 
              href="https://twitter.com" 
              className="social-icon" 
              aria-label="Twitter"
              target="_blank"
              rel="noopener noreferrer"
              title="Twitter"
            >
              𝕏
            </a>
            <a 
              href="https://pinterest.com" 
              className="social-icon" 
              aria-label="Pinterest"
              target="_blank"
              rel="noopener noreferrer"
              title="Pinterest"
            >
              📌
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div className="footer__section">
          <h3 className="footer__heading">{t('footer.quickLinks', 'Quick Links')}</h3>
          <ul className="footer__list">
            <li>
              <NavLink to="/" className="footer__link">
                {t('footer.home', 'Home')}
              </NavLink>
            </li>
            <li>
              <NavLink to="/marketplace" className="footer__link">
                {t('footer.products', 'Shop')}
              </NavLink>
            </li>
            <li>
              <NavLink to="/contact" className="footer__link">
                {t('footer.contact', 'Contact Us')}
              </NavLink>
            </li>
            <li>
              <NavLink to="/about" className="footer__link">
                {t('footer.about', 'About Us')}
              </NavLink>
            </li>
          </ul>
        </div>

        {/* Support Links */}
        <div className="footer__section">
          <h3 className="footer__heading">{t('footer.support', 'Support')}</h3>
          <ul className="footer__list">
            <li>
              <a href="#help" className="footer__link">
                {t('footer.faq', 'FAQ')}
              </a>
            </li>
            <li>
              <a href="#shipping" className="footer__link">
                {t('footer.shipping', 'Shipping Info')}
              </a>
            </li>
            <li>
              <a href="#returns" className="footer__link">
                {t('footer.returns', 'Returns')}
              </a>
            </li>
            <li>
              <a href="#help" className="footer__link">
                {t('footer.helpCenter', 'Help Center')}
              </a>
            </li>
          </ul>
        </div>

        {/* Legal Links */}
        <div className="footer__section">
          <h3 className="footer__heading">{t('footer.legal', 'Legal')}</h3>
          <ul className="footer__list">
            <li>
              <a href="#terms" className="footer__link">
                {t('footer.terms', 'Terms of Service')}
              </a>
            </li>
            <li>
              <a href="#privacy" className="footer__link">
                {t('footer.privacy', 'Privacy Policy')}
              </a>
            </li>
            <li>
              <a href="#cookies" className="footer__link">
                {t('footer.cookiePolicy', 'Cookie Policy')}
              </a>
            </li>
            <li>
              <a href="#disclaimer" className="footer__link">
                {t('footer.disclaimer', 'Disclaimer')}
              </a>
            </li>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="footer__section footer__section--newsletter">
          <h3 className="footer__heading">{t('footer.newsletter.title', 'Stay in the Loop')}</h3>
          <p className="footer__description footer__description--small">
            {t('footer.newsletter.subtitle', 'Get new arrivals and artisan stories in your inbox.')}
          </p>
          {subscribed ? (
            <p className="footer__success">🎉 {t('footer.newsletter.success', 'Thank you for subscribing!')}</p>
          ) : (
            <form className="newsletter-form" onSubmit={handleSubscribe}>
              <div className="newsletter-form__group">
                <input
                  type="email"
                  placeholder={t('footer.newsletter.placeholder', 'Enter your email')}
                  className="newsletter-form__input"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError('');
                  }}
                  aria-label="Email for newsletter"
                />
                <button type="submit" className="newsletter-form__button">
                  {t('footer.newsletter.button', 'Subscribe')}
                </button>
              </div>
              {emailError && <p className="newsletter-form__error">{emailError}</p>}
            </form>
          )}
        </div>
      </div>

      {/* Copyright Section */}
      <div className="footer__bottom">
        <div className="footer__copyright">
          <p>
            &copy; {currentYear} <strong>HastKalaHub</strong>. {t('footer.rights', 'All rights reserved.')}.
          </p>
        </div>
        <div className="footer__meta">
          <p>
            {t('footer.craftedWith', 'Crafted with')} <span className="heart">❤️</span> {t('footer.inIndia', 'in India')}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
