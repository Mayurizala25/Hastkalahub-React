import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import '../styles/userLayout.css';

const UserLayout = () => {
  return (
    <div className="user-layout">
      <Header />
      <main className="user-layout__main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default UserLayout;
