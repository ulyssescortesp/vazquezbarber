import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, Star, ArrowRight, CheckCircle2 } from 'lucide-react';
import { api } from '../api.js';
import { toLocalDateString, formatTime12h } from '../utils/dateFormat.js';
import TiltCard3D from './TiltCard3D.jsx';
import BarberLogo from './BarberLogo.jsx';

const SMOOTH_EASE = [0.22, 1, 0.36, 1];

export default function Hero({ onOpenBooking, slotMinutes = 30 }) {
  const [nextSlots, setNextSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const todayStr = toLocalDateString();

  useEffect(() => {
    let active = true;
    api
      .getSlots(todayStr)
      .then((data) => {
        if (!active) return;
        const available = (data.slots || []).filter((s) => s.available).slice(0, 6);
        setNextSlots(available);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [todayStr]);

  return (
    <section
      id="inicio"
      className="relative min-h-[92vh] flex items-center pt-28 pb-16 sm:pt-32 sm:pb-24 overflow-hidden"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 right-0 w-[620px] h-[620px] rounded-full bg-[#E8D5B7]/45 blur-[130px]" />
        <div className="absolute bottom-0 -left-24 w-[460px] h-[460px] rounded-full bg-[#F0E3CE]/60 blur-[110px]" />
      </div>

      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Editorial Copy */}
          <div className="lg:col-span-6 space-y-7">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: SMOOTH_EASE }}
              className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/85 border border-[#E2D6C3] text-[#8C5B20] text-xs sm:text-sm font-semibold shadow-sm"
            >
              <span className="barber-ribbon w-2 h-4 rounded-full inline-block" />
              Barbería Moderna • Citas cada {slotMinutes} minutos
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.1, ease: SMOOTH_EASE }}
              className="font-display text-5xl sm:text-6xl lg:text-[4.25rem] font-bold tracking-tight text-[#1C1917] leading-[1.03]"
            >
              El arte del corte,{' '}
              <span className="italic brass-gradient-text font-semibold">
                a tu tiempo
              </span>{' '}
              y sin esperas.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.18, ease: SMOOTH_EASE }}
              className="text-base sm:text-lg text-[#57534E] max-w-xl leading-relaxed"
            >
              En <strong className="text-[#1C1917]">VazquezBarber</strong> unimos la
              tradición de la barbería clásica con un ambiente luminoso y moderno. Reserva tu
              turno directo desde tu celular, sin necesidad de crear cuenta.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.26, ease: SMOOTH_EASE }}
              className="flex flex-col sm:flex-row gap-3.5 pt-1"
            >
              <button
                onClick={() => onOpenBooking(null)}
                className="primary-button px-7 py-4 rounded-2xl font-semibold text-base flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <Calendar className="w-5 h-5 text-[#E5B873]" />
                Agendar Cita Ahora
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#servicios"
                className="px-7 py-4 rounded-2xl font-semibold text-base text-[#1C1917] border border-[#DDD2C0] bg-white/75 hover:bg-white hover:border-[#C88D42] transition-all duration-300 flex items-center justify-center shadow-sm"
              >
                Ver Servicios y Precios
              </a>
            </motion.div>

            {/* Quick trust metrics */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.9, delay: 0.38, ease: SMOOTH_EASE }}
              className="grid grid-cols-3 gap-4 pt-6 border-t border-[#E7DFD2] max-w-lg"
            >
              <div>
                <div className="flex items-center gap-1 text-[#1C1917] font-bold text-xl sm:text-2xl">
                  4.9 <Star className="w-4 h-4 fill-[#C88D42] text-[#C88D42]" />
                </div>
                <p className="text-xs text-[#78716C] mt-0.5">Clientes satisfechos</p>
              </div>
              <div>
                <div className="text-[#1C1917] font-bold text-xl sm:text-2xl">{slotMinutes} min</div>
                <p className="text-xs text-[#78716C] mt-0.5">Turnos puntuales</p>
              </div>
              <div>
                <div className="text-[#1C1917] font-bold text-xl sm:text-2xl">0 filas</div>
                <p className="text-xs text-[#78716C] mt-0.5">Reserva sin cuenta</p>
              </div>
            </motion.div>
          </div>

          {/* Right Visual Collage + Interactive Live Availability Card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease: SMOOTH_EASE }}
            className="lg:col-span-6 relative"
          >
            <div className="relative rounded-[2rem] overflow-hidden shadow-[0_30px_70px_-25px_rgba(28,25,23,0.28)] border border-white/80 aspect-[4/3] sm:aspect-[16/11]">
              <img
                src="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1200&q=85"
                alt="Interior de barbería moderna VazquezBarber"
                className="w-full h-full object-cover transition-transform duration-1000 ease-out hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/55 via-transparent to-transparent" />
              <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-white/92 backdrop-blur-md text-xs font-semibold text-[#1C1917] flex items-center gap-2 shadow-sm">
                <BarberLogo className="w-5 h-5" />
                Sillón listo para ti
              </div>
            </div>

            <div className="mt-5 sm:-mt-16 sm:mx-5 relative z-10">
              <TiltCard3D maxTilt={6} className="rounded-3xl">
                <div className="soft-card rounded-3xl p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Disponibilidad en vivo hoy
                      </span>
                      <h3 className="text-lg sm:text-xl font-bold text-[#1C1917] mt-1.5">
                        Toca un horario para reservar
                      </h3>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-[#F3EDE3] border border-[#E2D6C3] flex items-center justify-center text-[#996523]">
                      <Clock className="w-5 h-5" />
                    </div>
                  </div>

                  {loadingSlots ? (
                    <div className="grid grid-cols-3 gap-2 my-3">
                      {[...Array(6)].map((_, i) => (
                        <div
                          key={i}
                          className="h-10 rounded-xl bg-[#F3EDE3] animate-pulse"
                        />
                      ))}
                    </div>
                  ) : nextSlots.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2 my-3">
                      {nextSlots.map((slot) => (
                        <button
                          key={slot.time}
                          onClick={() => onOpenBooking(null, todayStr, slot.time)}
                          className="py-2.5 px-2 rounded-xl bg-[#FAF7F2] border border-[#E5DBC9] hover:border-[#B87E33] hover:bg-[#1C1917] hover:text-white text-xs sm:text-sm font-semibold text-[#1C1917] transition-all duration-300 cursor-pointer"
                        >
                          {formatTime12h(slot.time)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="py-4 px-4 rounded-2xl bg-[#FAF7F2] border border-[#E7DFD2] text-center my-3">
                      <p className="text-sm text-[#292524] font-medium">
                        Agenda de hoy completa o cerrada.
                      </p>
                      <button
                        onClick={() => onOpenBooking(null)}
                        className="text-xs font-semibold text-[#996523] hover:underline mt-1 cursor-pointer"
                      >
                        Ver horarios disponibles para mañana →
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFE8DC] text-xs text-[#78716C]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#B87E33]" />
                      Confirmación instantánea con código
                    </span>
                    <span className="text-[#78716C]">Pago directo en barbería</span>
                  </div>
                </div>
              </TiltCard3D>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
