import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import WhatsAppButton from '../components/WhatsAppButton';

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-cream font-sans">
      {/* Sticky Header */}
      <Header />

      {/* Main Pages Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 md:px-8">
        <Outlet />
      </main>

      {/* WhatsApp chat support float */}
      <WhatsAppButton />

      {/* Footer */}
      <Footer />
    </div>
  );
}
