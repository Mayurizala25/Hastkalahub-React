import React, { Suspense, lazy, useEffect } from "react";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { authAPI, clearAuthStorage, getAuthSession, isTokenExpired } from "./api";
import { LanguageProvider } from "./context/LanguageContext";
import { SocketProvider } from "./context/SocketContext";

// ─────────────────────────────────────────────────────────────
// ✅ ARTIST pages — direct imports (files exist)
// ─────────────────────────────────────────────────────────────
import ArtistLayout           from "./ARTIST/components/Artistlayout";
import ArtistDashboard        from "./ARTIST/pages/Artistdashboard";
import ManageArtistProducts   from "./ARTIST/pages/ManageProducts";
import ArtistOrders           from "./ARTIST/pages/ArtistOrders";
import ArtistProfile          from "./ARTIST/pages/ArtistProfile";
import ArtistSettings         from "./ARTIST/pages/ArtistSettings";
import ArtistLogin            from "./ARTIST/pages/Artistlogin";
import ArtistRegister         from "./ARTIST/pages/Artistregister";
import ArtistForgotPassword   from "./ARTIST/pages/Artistforgotpassword";
import ArtistEarnings         from "./ARTIST/pages/Artistearnings";

// ─────────────────────────────────────────────────────────────
// ✅ Layout — Header & Footer live inside userside/components/
//    Place Header.jsx at:  src/userside/components/Header/Header.jsx
//    Place Footer.jsx at:  src/userside/components/Footer/Footer.jsx
// ─────────────────────────────────────────────────────────────
import Header from "./userside/components/Header";
import Footer from "./userside/components/Footer";

// ─────────────────────────────────────────────────────────────
// ⏳ ADMIN pages — lazy loaded
// ─────────────────────────────────────────────────────────────
const AdminLogin       = lazy(() => import("./admin/pages/AdminLogin"));
const AdminForgotPassword = lazy(() => import("./admin/pages/AdminForgotPassword"));
const AdminDashboard   = lazy(() => import("./admin/pages/AdminDashboard"));
const AdminLayout      = lazy(() => import("./admin/components/AdminLayout"));
const ManageUsers      = lazy(() => import("./admin/pages/ManageUsers"));
const ManageProducts   = lazy(() => import("./admin/pages/ManageProducts"));
const ManageCategories = lazy(() => import("./admin/pages/ManageCategories"));
const ManageArtists    = lazy(() => import("./admin/pages/ManageArtists"));
const ManageOrders     = lazy(() => import("./admin/pages/ManageOrders"));
const ManageSettings   = lazy(() => import("./admin/pages/ManageSettings"));

// ─────────────────────────────────────────────────────────────
// ⏳ FRONTEND pages — lazy loaded
//    All files go in:  src/userside/pages/
// ─────────────────────────────────────────────────────────────
const Homepage         = lazy(() => import("./userside/pages/Home"));
const Login            = lazy(() => import("./userside/pages/Login"));
const Register         = lazy(() => import("./userside/pages/Register"));
const ForgotPassword   = lazy(() => import("./userside/pages/ForgotPassword"));
const Products         = lazy(() => import("./userside/pages/Products"));
const CategoryProducts = lazy(() => import("./userside/pages/CategoryProducts"));
const ProductDetails   = lazy(() => import("./userside/pages/ProductDetails"));
const Cart             = lazy(() => import("./userside/pages/Cart"));
const Checkout         = lazy(() => import("./userside/pages/Checkout"));
const Account          = lazy(() => import("./userside/pages/Account"));
const Dashboard        = lazy(() => import("./userside/pages/Dashboard"));
const About            = lazy(() => import("./userside/pages/About"));
const Contact          = lazy(() => import("./userside/pages/Contact"));
const Wishlist         = lazy(() => import("./userside/pages/Wishlist"));
const OrderSuccess     = lazy(() => import("./userside/pages/OrderSuccess"));
const NotFound         = lazy(() => import("./userside/pages/NotFound"));
const OtpVerification  = lazy(() => import("./userside/pages/OtpVerification"));

// ─────────────────────────────────────────────────────────────
// Loading fallback
// ─────────────────────────────────────────────────────────────
const PageLoader = () => (
  <div style={{
    minHeight: "100vh", display: "flex",
    alignItems: "center", justifyContent: "center",
    background: "#f5f0e8", fontFamily: "sans-serif",
    color: "#7a6f62", fontSize: 14,
  }}>
    Loading…
  </div>
);

// ─────────────────────────────────────────────────────────────
// Layouts
// ─────────────────────────────────────────────────────────────
const FrontendLayout = () => (
  <>
    <Header />
    <main className="main-content">
      <Outlet />
    </main>
    <Footer />
  </>
);

const AuthLayout = () => (
  <div className="auth-container">
    <Outlet />
  </div>
);

const getSafeSession = () => {
  const session = getAuthSession();
  if (!session.token) return { token: null, role: null };

  if (isTokenExpired(session.token)) {
    clearAuthStorage();
    return { token: null, role: null };
  }

  return session;
};

const isCustomerRole = (role) => ['user', 'customer'].includes(role);

// ─────────────────────────────────────────────────────────────
// Route Guards
// ─────────────────────────────────────────────────────────────
const GuestOnly = ({ children }) => {
  const { token, role } = getSafeSession();
  if (!token) return children;
  if (role === "admin") return <Navigate to="/admin/dashboard" replace />;
  if (role === "artist") return <Navigate to="/artist/dashboard" replace />;
  return <Navigate to="/dashboard" replace />;
};

const RequireUser = ({ children }) => {
  const location = useLocation();
  const { token, role } = getSafeSession();
  const isUser = Boolean(token) && (isCustomerRole(role) || role === "admin");
  return isUser ? children : <Navigate to="/login" state={{ from: location }} replace />;
};

const RequireAdmin = ({ children }) => {
  const location = useLocation();
  const { token, role } = getSafeSession();
  const isAdmin = Boolean(token) && role === "admin";
  return isAdmin ? children : <Navigate to="/login" state={{ from: location }} replace />;
};

const RequireArtist = ({ children }) => {
  const location = useLocation();
  const { token, role } = getSafeSession();
  const isArtist = Boolean(token) && ["artist", "admin"].includes(role);
  return isArtist ? children : <Navigate to="/login" state={{ from: location }} replace />;
};

const ArtistGuestOnly = ({ children }) => {
  const { token, role } = getSafeSession();
  const isArtistLoggedIn = Boolean(token) && role === "artist";
  return isArtistLoggedIn ? <Navigate to="/artist/dashboard" replace /> : children;
};

const AdminGuestOnly = ({ children }) => {
  const { token, role } = getSafeSession();
  if (!token) return children;
  if (role === "artist") return <Navigate to="/artist/dashboard" replace />;
  if (role === "user") return <Navigate to="/user/dashboard" replace />;
  return <Navigate to="/admin/dashboard" replace />;
};
// ─────────────────────────────────────────────────────────────
// App
// ─────────────────────────────────────────────────────────────
import { Toaster } from "react-hot-toast";

function App() {
  useEffect(() => {
    const restoreSession = async () => {
      const { token } = getSafeSession();
      if (!token) return;

      try {
        const response = await authAPI.getProfile();
        const profile = response.data?.data;
        if (!profile) throw new Error("Missing profile");

        sessionStorage.setItem("user", JSON.stringify(profile));
        sessionStorage.setItem("userData", JSON.stringify(profile));
        sessionStorage.setItem("userRole", profile.role);
        sessionStorage.setItem("userId", profile._id || profile.id);
        sessionStorage.setItem("userName", profile.name || "");
        sessionStorage.setItem("userEmail", profile.email || "");
      } catch {
        clearAuthStorage();
      }
    };

    restoreSession();
  }, []);

  return (
    <LanguageProvider>
      <SocketProvider user={JSON.parse(sessionStorage.getItem("user") || "null")}>
        <Toaster position="top-right" reverseOrder={false} />
        <Suspense fallback={<PageLoader />}>
        <Routes>

        {/* ── 1. Admin Login ── */}
        <Route path="/admin-login"
          element={<AdminGuestOnly><AdminLogin /></AdminGuestOnly>} />
        <Route path="/admin-forgot-password"
          element={<AdminGuestOnly><AdminForgotPassword /></AdminGuestOnly>} />

        {/* ── 2. Artist Auth (no Header/Footer) ── */}
        <Route element={<AuthLayout />}>
          <Route path="/artist-login"
            element={<ArtistGuestOnly><ArtistLogin /></ArtistGuestOnly>} />
          <Route path="/artist-register"
            element={<ArtistGuestOnly><ArtistRegister /></ArtistGuestOnly>} />
          <Route path="/artist-forgot-password"
            element={<ArtistForgotPassword />} />
        </Route>

        {/* ── 3. Frontend (Header + Footer) ── */}
        <Route path="/" element={<FrontendLayout />}>
          {/* Public */}
          <Route index                     element={<Homepage />} />
          <Route path="marketplace"      element={<Products />} />
          <Route path="products"           element={<Products />} />
          <Route path="artists"            element={<Products />} />
          <Route path="categories"         element={<Products />} />
          <Route path="category/:category" element={<CategoryProducts />} />
          <Route path="product/:id"        element={<ProductDetails />} />
          <Route path="about"              element={<About />} />
          <Route path="contact"            element={<Contact />} />
          <Route path="cart"               element={<Cart />} />
          <Route path="forgot-password"    element={<ForgotPassword />} />

          {/* Guest-only auth */}
          <Route path="login"    element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="register" element={<GuestOnly><Register /></GuestOnly>} />
          <Route path="verify-email" element={<GuestOnly><OtpVerification /></GuestOnly>} />
          <Route path="verify-otp" element={<GuestOnly><OtpVerification /></GuestOnly>} />

          {/* Protected */}
          <Route path="checkout"      element={<RequireUser><Checkout /></RequireUser>} />
          <Route path="dashboard"     element={<RequireUser><Dashboard /></RequireUser>} />
          <Route path="user/dashboard" element={<RequireUser><Dashboard /></RequireUser>} />
          <Route path="account"       element={<Navigate to="/profile" replace />} />
          <Route path="profile"       element={<RequireUser><Account initialTab="profile" /></RequireUser>} />
          <Route path="orders"        element={<RequireUser><Account initialTab="orders" /></RequireUser>} />
          <Route path="settings"      element={<RequireUser><Account initialTab="settings" /></RequireUser>} />
          <Route path="wishlist"      element={<RequireUser><Wishlist /></RequireUser>} />
          <Route path="order-success" element={<RequireUser><OrderSuccess /></RequireUser>} />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* ── 4. Admin Panel ── */}
        <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route index               element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard"   element={<AdminDashboard />} />
          <Route path="admindashboard" element={<AdminDashboard />} />
          <Route path="users"        element={<ManageUsers />} />
          <Route path="products"     element={<ManageProducts />} />
          <Route path="categories"   element={<ManageCategories />} />
          <Route path="artists"      element={<ManageArtists />} />
          <Route path="orders"       element={<ManageOrders />} />
          <Route path="settings"     element={<ManageSettings />} />
        </Route>

        {/* ── 5. Artist Panel ── */}
        <Route path="/artist" element={<RequireArtist><ArtistLayout /></RequireArtist>}>
          <Route index            element={<Navigate to="/artist/dashboard" replace />} />
          <Route path="dashboard" element={<ArtistDashboard />} />
          <Route path="products"  element={<ManageArtistProducts />} />
          <Route path="orders"    element={<ArtistOrders />} />
          <Route path="profile"   element={<ArtistProfile />} />
          <Route path="settings"  element={<ArtistSettings />} />
          <Route path="earnings"  element={<ArtistEarnings />} />
        </Route>

        {/* ── 6. Global fallback ── */}
        <Route path="/artist-dashboard" element={<Navigate to="/artist/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </Suspense>
      </SocketProvider>
    </LanguageProvider>
  );
}

export default App;