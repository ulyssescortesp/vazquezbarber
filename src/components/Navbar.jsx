import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { Calendar, ShieldCheck, Menu, X } from 'lucide-react';
import BarberLogo from './BarberLogo.jsx';

export default function Navbar({
  onOpenBooking,
  onOpenAdmin,
  isAdminLoggedIn,
  onGoToAdminView,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: 'Servicios', href: '#servicios' },
    { label: 'Tienda', href: '#tienda' },
    { label: 'Galería', href: '#galeria' },
    { label: 'Horarios', href: '#horarios' },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ease-out ${
        scrolled
          ? 'bg-[#FAF7F2]/88 backdrop-blur-xl border-b border-[#E7DFD2] py-3 shadow-[0_10px_30px_-18px_rgba(28,25,23,0.18)]'
          : 'bg-transparent py-5'
      }`}
    >
      <motion.div
        style={{ scaleX: smoothProgress }}
        className="origin-left absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#C88D42] via-[#1C1917] to-[#C88D42]"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
        {/* Brand with Original VB Heritage Crest */}
        <a href="#inicio" className="flex items-center gap-2 sm:gap-3 group min-w-0">
          <BarberLogo className="w-9 h-9 sm:w-11 sm:h-11 drop-shadow-sm group-hover:scale-105 transition-transform duration-500 ease-out shrink-0" />
          <div className="min-w-0">
            <span className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#1C1917] block leading-none">
              Vazquez<span className="brass-gradient-text">Barber</span>
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors duration-300 relative after:content-[''] after:absolute after:left-0 after:-bottom-1 after:h-[1.5px] after:w-0 after:bg-[#B87E33] hover:after:w-full after:transition-all after:duration-300"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-3">
          {isAdminLoggedIn ? (
            <button
              onClick={onGoToAdminView}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#996523] border border-[#C88D42]/40 bg-[#C88D42]/10 hover:bg-[#C88D42]/20 transition-colors duration-300 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              Panel Admin
            </button>
          ) : (
            <button
              onClick={onOpenAdmin}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#78716C] hover:text-[#1C1917] hover:bg-[#E7DFD2]/60 transition-colors duration-300 cursor-pointer"
              title="Panel de Administración"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </button>
          )}

          <button
            onClick={() => onOpenBooking(null)}
            className="primary-button flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-[#E5B873]" />
            Reservar Cita
          </button>
        </div>

        {/* Mobile menu toggle */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            onClick={() => onOpenBooking(null)}
            className="primary-button min-w-[6.25rem] px-5 min-[380px]:px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Calendar className="hidden min-[380px]:block w-4 h-4 text-[#E5B873]" />
            Reservar
          </button>
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-xl text-[#1C1917] hover:bg-[#E7DFD2]/70 transition-colors cursor-pointer"
            aria-label="Abrir menú"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden overflow-hidden bg-[#FAF7F2]/98 backdrop-blur-xl border-b border-[#E7DFD2]"
          >
            <div className="px-4 py-5 flex flex-col gap-2">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-3 rounded-xl text-base font-medium text-[#292524] hover:bg-[#F3EDE3] hover:text-[#996523] transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <div className="h-px bg-[#E7DFD2] my-1" />
              <button
                onClick={() => {
                  setMobileOpen(false);
                  if (isAdminLoggedIn) {
                    onGoToAdminView();
                  } else {
                    onOpenAdmin();
                  }
                }}
                className="flex items-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold text-[#996523] bg-[#C88D42]/12 border border-[#C88D42]/30 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Panel de Administración
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
