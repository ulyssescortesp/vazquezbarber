import { motion } from 'framer-motion';
import { Clock, CalendarPlus } from 'lucide-react';
import { formatPrice } from '../utils/dateFormat.js';
import TiltCard3D from './TiltCard3D.jsx';

const SMOOTH_EASE = [0.22, 1, 0.36, 1];

const SERVICE_IMAGES = [
  'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=800&q=80',
];

export default function ServicesSection({ services, loading, onSelectService }) {
  return (
    <section id="servicios" className="py-20 sm:py-28 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.75, ease: SMOOTH_EASE }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <span className="text-xs uppercase tracking-[0.26em] text-[#996523] font-bold">
            Menú de Barbería
          </span>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#1C1917] mt-3">
            4 Servicios con Sello VazquezBarber
          </h2>
          <p className="text-[#57534E] mt-4 text-base leading-relaxed">
            Cada cita dura 30 minutos con atención personalizada. Selecciona tu servicio y
            aparta tu horario en segundos.
          </p>
        </motion.div>

        {/* 4 Interactive 3D Service Cards with Photos */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-[430px] rounded-3xl bg-[#F3EDE3] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map((service, idx) => {
              const isPopular = service.badge === 'Más Popular';
              const imgUrl = SERVICE_IMAGES[idx % SERVICE_IMAGES.length];

              return (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.75,
                    delay: idx * 0.09,
                    ease: SMOOTH_EASE,
                  }}
                >
                  <TiltCard3D maxTilt={7} className="rounded-3xl">
                    <div
                      className={`h-full rounded-3xl overflow-hidden flex flex-col justify-between transition-shadow duration-500 ${
                        isPopular
                          ? 'bg-white border-2 border-[#C88D42] shadow-[0_24px_55px_-20px_rgba(184,126,51,0.32)]'
                          : 'bg-white border border-[#E7DFD2] shadow-[0_18px_42px_-24px_rgba(28,25,23,0.16)] hover:shadow-[0_24px_55px_-20px_rgba(28,25,23,0.22)]'
                      }`}
                    >
                      {/* Service Image */}
                      <div>
                        <div className="relative h-48 overflow-hidden bg-[#EFE8DC] group">
                          <img
                            src={imgUrl}
                            alt={service.name}
                            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/45 via-transparent to-transparent" />

                          {service.badge && (
                            <span
                              className={`absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm ${
                                isPopular
                                  ? 'bg-[#C88D42] text-white'
                                  : 'bg-white/92 text-[#1C1917]'
                              }`}
                            >
                              {service.badge}
                            </span>
                          )}

                          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 text-xs font-semibold text-white bg-[#1C1917]/75 backdrop-blur-md px-2.5 py-1 rounded-full">
                            <Clock className="w-3.5 h-3.5 text-[#E5B873]" />
                            {service.duration_minutes} min
                          </span>
                        </div>

                        <div className="p-6 pb-4">
                          <h3 className="text-xl font-bold text-[#1C1917] leading-snug">
                            {service.name}
                          </h3>
                          <p className="text-sm text-[#57534E] mt-2.5 leading-relaxed">
                            {service.description}
                          </p>
                        </div>
                      </div>

                      {/* Price & CTA */}
                      <div className="px-6 pb-6 pt-4 mt-2 border-t border-[#F2ECE2]">
                        <div className="flex items-baseline justify-between mb-4">
                          <span className="text-xs uppercase tracking-wider text-[#8A8178] font-medium">
                            Precio
                          </span>
                          <span className="text-2xl font-bold text-[#1C1917]">
                            {formatPrice(service.price)}
                          </span>
                        </div>

                        <button
                          onClick={() => onSelectService(service)}
                          className={`w-full py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer ${
                            isPopular
                              ? 'brass-button'
                              : 'primary-button'
                          }`}
                        >
                          <CalendarPlus className="w-4 h-4" />
                          Agendar Cita
                        </button>
                      </div>
                    </div>
                  </TiltCard3D>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
