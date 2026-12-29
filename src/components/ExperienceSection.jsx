import { motion } from 'framer-motion';
import { Clock, Smartphone, Award, MapPin } from 'lucide-react';
import { groupHoursForDisplay } from '../utils/schedule.js';
import { formatLongSpanishDate } from '../utils/dateFormat.js';

const SMOOTH_EASE = [0.22, 1, 0.36, 1];

const FALLBACK_HOURS = [
  { label: 'Lunes a Sábado', value: '9:00 AM - 8:00 PM', closed: false },
  { label: 'Domingo', value: '10:00 AM - 3:00 PM', closed: false },
];

const HIGHLIGHTS = [
  {
    icon: Clock,
    title: 'Puntualidad en cada cita',
    desc: 'Nuestro calendario bloquea tu horario al instante para que llegues directo al sillón sin esperas.',
  },
  {
    icon: Smartphone,
    title: 'Reserva desde tu móvil',
    desc: 'Sin registros ni contraseñas para clientes. Elige servicio, día y hora en menos de 30 segundos.',
  },
  {
    icon: Award,
    title: 'Productos de primera',
    desc: 'Navajas de precisión, toallas calientes aromáticas y ceras profesionales para cuidar tu piel y cabello.',
  },
];

export default function ExperienceSection({ onOpenBooking, schedule = null }) {
  const hourRows = schedule?.hours?.length ? groupHoursForDisplay(schedule.hours) : FALLBACK_HOURS;
  const slotMinutes = schedule?.slot_minutes || 30;
  const upcomingClosed = (schedule?.closed_dates || []).slice(0, 3);

  return (
    <section id="experiencia" className="py-20 sm:py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-3 gap-6">
          {HIGHLIGHTS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.75, delay: idx * 0.1, ease: SMOOTH_EASE }}
                className="soft-card rounded-3xl p-7 hover:-translate-y-1 transition-transform duration-500 ease-out"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#F3EDE3] border border-[#E2D6C3] flex items-center justify-center text-[#996523] mb-5">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#1C1917]">{item.title}</h3>
                <p className="text-sm text-[#57534E] mt-2.5 leading-relaxed">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Schedule & Location Banner */}
        <motion.div
          id="horarios"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: SMOOTH_EASE }}
          className="mt-14 soft-card rounded-[2rem] p-7 sm:p-10 grid lg:grid-cols-12 gap-8 items-center relative overflow-hidden"
        >
          <div className="barber-ribbon absolute top-0 left-0 right-0 h-1.5 opacity-85" />

          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs uppercase tracking-[0.26em] text-[#996523] font-bold">
              Horarios de Atención
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1917]">
              Te esperamos en VazquezBarber
            </h2>
            <p className="text-[#57534E] text-sm sm:text-base max-w-xl leading-relaxed">
              Atendemos con cita previa en intervalos de {slotMinutes} minutos para dedicarte el tiempo
              y la calidad que merece tu estilo.
            </p>
            <div className="flex items-center gap-2 text-sm text-[#292524] font-medium pt-1">
              <MapPin className="w-4 h-4 text-[#B87E33] shrink-0" />
              <span>Av. Principal #240, Zona Centro • Estacionamiento disponible</span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FAF7F2] rounded-2xl p-5 sm:p-6 border border-[#E7DFD2] space-y-3">
            {hourRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 text-sm py-2 border-b border-[#EAE2D6]"
              >
                <span className="text-[#57534E] font-medium">{row.label}</span>
                <span className={row.closed ? 'text-[#A8A29E] font-semibold' : 'text-[#1C1917] font-bold'}>
                  {row.value}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between text-sm py-2">
              <span className="text-[#57534E] font-medium">Frecuencia de citas</span>
              <span className="text-[#996523] font-bold">Cada {slotMinutes} minutos</span>
            </div>
            {upcomingClosed.length > 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800 space-y-0.5">
                <p className="font-bold">Días cerrados próximos</p>
                {upcomingClosed.map((c) => (
                  <p key={c.date}>
                    {formatLongSpanishDate(c.date)}
                    {c.reason ? ` - ${c.reason}` : ''}
                  </p>
                ))}
              </div>
            )}

            <button
              onClick={() => onOpenBooking(null)}
              className="brass-button w-full mt-3 py-3.5 rounded-xl font-semibold text-sm cursor-pointer"
            >
              Apartar mi horario ahora
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
