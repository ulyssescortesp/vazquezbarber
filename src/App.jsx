import { useState, useEffect } from 'react';
import { api, getAdminToken, setAdminToken } from './api.js';
import CursorSpotlight from './components/CursorSpotlight.jsx';
import LuxuryCursor from './components/LuxuryCursor.jsx';
import ScrollBackground from './components/ScrollBackground.jsx';
import Navbar from './components/Navbar.jsx';
import Hero from './components/Hero.jsx';
import ServicesSection from './components/ServicesSection.jsx';
import ShopSection from './components/ShopSection.jsx';
import GallerySection from './components/GallerySection.jsx';
import ExperienceSection from './components/ExperienceSection.jsx';
import Footer from './components/Footer.jsx';
import BookingModal from './components/BookingModal.jsx';
import ProductOrderModal from './components/ProductOrderModal.jsx';
import AdminLoginModal from './components/AdminLoginModal.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';

export default function App() {
  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [bookingModal, setBookingModal] = useState({
    open: false,
    service: null,
    date: null,
    time: null,
  });

  const [selectedShopProduct, setSelectedShopProduct] = useState(null);

  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminUser, setAdminUser] = useState(null);
  const [view, setView] = useState('public'); // 'public' | 'admin'

  const [schedule, setSchedule] = useState(null);
  const slotMinutes = schedule?.slot_minutes || 30;

  function loadProducts() {
    return api
      .getProducts()
      .then((data) => setProducts(data.products || []))
      .catch((err) => console.error('Error loading products:', err))
      .finally(() => setLoadingProducts(false));
  }

  function loadSchedule() {
    return api
      .getSchedule()
      .then((data) => setSchedule(data))
      .catch((err) => console.error('Error loading schedule:', err));
  }

  useEffect(() => {
    api
      .getServices()
      .then((data) => setServices(data.services || []))
      .catch((err) => console.error('Error loading services:', err))
      .finally(() => setLoadingServices(false));

    loadProducts();
    loadSchedule();
  }, []);

  useEffect(() => {
    if (!getAdminToken()) return;
    api
      .adminMe()
      .then((data) => setAdminUser(data.admin))
      .catch(() => {
        setAdminToken(null);
        setAdminUser(null);
      });
  }, []);

  function openBooking(service = null, date = null, time = null) {
    setBookingModal({ open: true, service, date, time });
  }

  function handleAdminLoginSuccess(admin) {
    setAdminUser(admin);
    setAdminLoginOpen(false);
    setView('admin');
  }

  function handleAdminLogout() {
    setAdminToken(null);
    setAdminUser(null);
    setView('public');
  }

  if (view === 'admin' && adminUser) {
    return (
      <AdminDashboard
        admin={adminUser}
        onBackToSite={() => setView('public')}
        onLogout={handleAdminLogout}
        onProductsChanged={loadProducts}
        onScheduleChanged={loadSchedule}
      />
    );
  }

  return (
    <div className="min-h-screen text-[#1C1917] relative">
      <ScrollBackground />
      <CursorSpotlight />
      <LuxuryCursor />

      <Navbar
        onOpenBooking={openBooking}
        onOpenAdmin={() => setAdminLoginOpen(true)}
        isAdminLoggedIn={Boolean(adminUser)}
        onGoToAdminView={() => setView('admin')}
      />

      <main className="relative z-20">
        <Hero onOpenBooking={openBooking} slotMinutes={slotMinutes} />
        <ServicesSection
          services={services}
          loading={loadingServices}
          onSelectService={(svc) => openBooking(svc)}
        />
        <ShopSection
          products={products}
          loading={loadingProducts}
          onSelectProduct={(prod) => setSelectedShopProduct(prod)}
        />
        <GallerySection />
        <ExperienceSection onOpenBooking={openBooking} schedule={schedule} />
      </main>

      <Footer
        onOpenAdmin={() => setAdminLoginOpen(true)}
        isAdminLoggedIn={Boolean(adminUser)}
        onGoToAdminView={() => setView('admin')}
      />

      <BookingModal
        isOpen={bookingModal.open}
        onClose={() => setBookingModal((prev) => ({ ...prev, open: false }))}
        services={services}
        products={products}
        schedule={schedule}
        initialService={bookingModal.service}
        initialDate={bookingModal.date}
        initialTime={bookingModal.time}
      />

      <ProductOrderModal
        product={selectedShopProduct}
        schedule={schedule}
        onClose={() => setSelectedShopProduct(null)}
      />

      <AdminLoginModal
        isOpen={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onLoginSuccess={handleAdminLoginSuccess}
      />
    </div>
  );
}
