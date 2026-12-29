import { ShieldCheck } from 'lucide-react';
import BarberLogo from './BarberLogo.jsx';

export default function Footer({ onOpenAdmin, isAdminLoggedIn, onGoToAdminView }) {
  return (
    <footer className="border-t border-[#E7DFD2] py-10 mt-8 bg-[#F3EDE3]/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BarberLogo className="w-9 h-9 shrink-0" />
          <span className="font-display text-xl font-bold text-[#1C1917]">
            Vazquez<span className="brass-gradient-text">Barber</span>
          </span>
        </div>

        <p className="text-xs text-[#78716C] text-center">
          © {new Date().getFullYear()} VazquezBarber. Todos los derechos reservados.
        </p>

        <button
          onClick={isAdminLoggedIn ? onGoToAdminView : onOpenAdmin}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#78716C] hover:text-[#996523] transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          {isAdminLoggedIn ? 'Panel de Administrador' : 'Acceso Dueño'}
        </button>
      </div>
    </footer>
  );
}
