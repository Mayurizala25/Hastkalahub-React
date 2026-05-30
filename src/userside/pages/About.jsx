// src/userside/pages/About.jsx
import { Link } from "react-router-dom";
import "../styles/About.css";

export default function About() {
  return (
    <div className="about-page">

      {/* HERO */}
      <section className="about-hero">
        <div className="container about-hero-inner">
          <div className="about-hero-text">
            <span className="about-badge">HastKalaHub</span>

            <h1>
              Bringing Gujarat’s Handmade Heritage to the World
            </h1>

            <p>
              HastKalaHub is a marketplace where local artisans from Gujarat
              can showcase and sell their handmade products globally.
              We connect skilled artists with people who value real craftsmanship.
            </p>

            <Link to="/contact" className="btn btn-primary-brown">
              Contact Us
            </Link>
          </div>
        </div>
      </section>

      {/* STORY */}
      <section className="about-story">
        <div className="container">
          <h2 className="section-title">Our Story</h2>

          <p>
            Gujarat is known for its rich culture and handmade art like Bandhani,
            pottery, embroidery, and more. But many artisans don’t get the right
            platform to sell their work.
          </p>

          <p>
            HastKalaHub helps them reach customers directly without middlemen,
            so both artists and buyers benefit.
          </p>
        </div>
      </section>

      {/* MISSION & VISION */}
      <section className="about-mv">
        <div className="container mv-grid">

          <div className="mv-card">
            <h2>Our Mission</h2>
            <p>
              To support local artisans by giving them a platform where their
              talent is recognized and their products reach more people.
            </p>
          </div>

          <div className="mv-card mv-card--accent">
            <h2>Our Vision</h2>
            <p>
              To become a trusted platform for handmade products and promote
              Gujarat’s culture worldwide.
            </p>
          </div>

        </div>
      </section>

      {/* FEATURES */}
      <section className="about-features">
        <div className="container">
          <h2 className="section-title">Why Choose Us?</h2>

          <div className="features-grid">

            <div className="feature-card">
              <h3>Direct Artist Contact</h3>
              <p>Connect with artists directly for custom work.</p>
            </div>

            <div className="feature-card">
              <h3>Authentic Products</h3>
              <p>Every item is handmade and unique.</p>
            </div>

            <div className="feature-card">
              <h3>Support Local</h3>
              <p>Your purchase helps artisans grow.</p>
            </div>

            <div className="feature-card">
              <h3>Global Reach</h3>
              <p>Local art available worldwide.</p>
            </div>

          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="about-cta">
        <div className="container about-cta-inner">
          <h2>Join as an Artist</h2>

          <p>
            Share your creativity with the world and grow your business.
          </p>

          <Link to="/artist-login" className="btn btn-primary-brown">
            Join Now
          </Link>
        </div>
      </section>

    </div>
  );
}