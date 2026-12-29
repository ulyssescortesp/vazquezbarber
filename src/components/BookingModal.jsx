import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Calendar,
  Clock,
  User,
  Phone,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Loader2,
  ShoppingBag,
  ChevronDown,
  Check,
} from 'lucide-react';
import { api } from '../api.js';
import {
  getNextDays,
  formatLongSpanishDate,
  formatTime12h,
  formatPrice,
} from '../utils/dateFormat.js';
import { getClosedDateInfo } from '../utils/schedule.js';

export default function BookingModal({
  isOpen,
  onClose,
  services,
  products = [],
  schedule = null,
  initialService,
  initialDate,
  initialTime,
}) {
  const days = useMemo(() => getNextDays(14), []);
  const [selectedServiceId, setSelectedServiceId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(days[0].dateStr);
  const [selectedTime, setSelectedTime] = useState('');
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [dayClosed, setDayClosed] = useState(null);
  const slotMinutes = schedule?.slot_minutes || 30;
  const firstOpenDate =
    days.find((d) => !getClosedDateInfo(schedule, d.dateStr))?.dateStr || days[0].dateStr;

  // Subtle optional product add-ons
  const [showAddons, setShowAddons] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState([]);

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setConfirmedBooking(null);
    setSelectedServiceId(initialService?.id || services[0]?.id || null);
    setSelectedDate(initialDate || firstOpenDate);
    setSelectedTime(initialTime || '');
    setSelectedProductIds([]);
    setShowAddons(false);
  }, [isOpen, initialService, initialDate, initialTime, services, days]);

  useEffect(() => {
    if (!isOpen || !selectedDate) return;
    let active = true;
    setLoadingSlots(true);
    setError('');

    api
      .getSlots(selectedDate)
      .then((data) => {
        if (!active) return;
        const fetched = data.slots || [];
        setSlots(fetched);
        setDayClosed(data.closed ? { reason: data.reason || 'Cerrado' } : null);
        setSelectedTime((prev) => {
          if (prev && fetched.some((s) => s.time === prev && s.available)) {
            return prev;
          }
          return '';
        });
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, selectedDate]);

  const activeService = services.find((s) => s.id === selectedServiceId) || services[0];

  const selectedProducts = useMemo(
    () => products.filter((p) => selectedProductIds.includes(p.id)),
    [products, selectedProductIds]
  );

  const productsTotal = useMemo(
    () => selectedProducts.reduce((sum, p) => sum + p.price, 0),
    [selectedProducts]
  );

  const grandTotal = (activeService?.price || 0) + productsTotal;

  function toggleProduct(id) {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!selectedServiceId) {
      setError('Selecciona un servicio.');
      return;
    }
    if (!selectedTime) {
      setError('Por favor selecciona un horario disponible.');
      return;
    }
    if (!clientName.trim() || !clientPhone.trim()) {
      setError('Ingresa tu nombre y número de teléfono.');
      return;
    }

    setSubmitting(true);
    try {
      const { appointment } = await api.createAppointment({
        serviceId: selectedServiceId,
        productIds: selectedProductIds,
        date: selectedDate,
        time: selectedTime,
        clientName,
        clientPhone,
        notes,
      });
      setConfirmedBooking(appointment);
      setClientName('');
      setClientPhone('');
      setNotes('');
      setSelectedProductIds([]);
    } catch (err) {
      setError(err.message);
      api.getSlots(selectedDate).then((data) => setSlots(data.slots || [])).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  }

  const confirmedProducts = useMemo(() => {
    if (!confirmedBooking?.products_json) return [];
    try {
      return JSON.parse(confirmedBooking.products_json);
    } catch {
      return [];
    }
  }, [confirmedBooking]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#1C1917]/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FAF7F2] border border-[#E7DFD2] shadow-2xl"
          >
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 sm:px-7 py-4 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E7DFD2]">
              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#1C1917] leading-none">
                  {confirmedBooking ? '¡Cita Confirmada!' : 'Reservar tu Cita'}
                </h3>
                <p className="text-xs text-[#78716C] mt-1">
                  {confirmedBooking
                    ? 'Tu lugar quedó apartado en VazquezBarber'
                    : `Sin cuenta necesaria • Turnos cada ${slotMinutes} minutos`}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-[#78716C] hover:text-[#1C1917] hover:bg-[#E7DFD2]/70 transition-colors cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-7">
              {confirmedBooking ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="text-center py-4 space-y-6"
                >
                  <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>

                  <div>
                    <span className="inline-block px-3.5 py-1 rounded-full bg-[#C88D42]/15 border border-[#C88D42]/35 text-[#8C5B20] text-xs font-bold tracking-widest">
                      CÓDIGO: {confirmedBooking.booking_code}
                    </span>
                    <h4 className="text-2xl font-bold text-[#1C1917] mt-3">
                      ¡Te esperamos, {confirmedBooking.client_name}!
                    </h4>
                    <p className="text-sm text-[#57534E] mt-1">
                      Guarda una captura de pantalla de tu código de reserva.
                    </p>
                  </div>

                  <div className="bg-white border border-[#E7DFD2] rounded-2xl p-5 text-left space-y-3 text-sm max-w-md mx-auto shadow-sm">
                    <div className="flex justify-between">
                      <span className="text-[#78716C]">Servicio</span>
                      <span className="font-semibold text-[#1C1917]">
                        {confirmedBooking.service_name}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#78716C]">Fecha</span>
                      <span className="font-semibold text-[#1C1917]">
                        {formatLongSpanishDate(confirmedBooking.appointment_date)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#78716C]">Horario</span>
                      <span className="font-semibold text-[#996523]">
                        {formatTime12h(confirmedBooking.appointment_time)}
                      </span>
                    </div>
                    {confirmedProducts.length > 0 && (
                      <div className="pt-2 border-t border-[#EFE8DC]">
                        <span className="text-xs text-[#78716C] block mb-1">
                          Productos para recoger en tu cita:
                        </span>
                        <ul className="space-y-1 text-xs text-[#1C1917]">
                          {confirmedProducts.map((p) => (
                            <li key={p.id} className="flex justify-between">
                              <span>{p.name}</span>
                              <span className="font-semibold">{formatPrice(p.price)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-[#EFE8DC]">
                      <span className="text-[#78716C]">Total a pagar en barbería</span>
                      <span className="font-bold text-[#1C1917] text-base">
                        {formatPrice(
                          confirmedBooking.price + (confirmedBooking.products_total || 0)
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                    <button
                      onClick={() => setConfirmedBooking(null)}
                      className="px-5 py-3 rounded-xl text-sm font-semibold text-[#57534E] border border-[#DDD2C0] bg-white hover:bg-[#F3EDE3] transition-colors cursor-pointer"
                    >
                      Agendar otra cita
                    </button>
                    <button
                      onClick={onClose}
                      className="primary-button px-7 py-3 rounded-xl text-sm font-semibold cursor-pointer"
                    >
                      Listo, volver al inicio
                    </button>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Step 1: Service selector */}
                  <div>
                    <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#996523] mb-3">
                      <Sparkles className="w-3.5 h-3.5" />
                      1. Elige tu servicio
                    </label>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {services.map((svc) => {
                        const active = svc.id === selectedServiceId;
                        return (
                          <button
                            type="button"
                            key={svc.id}
                            onClick={() => setSelectedServiceId(svc.id)}
                            className={`text-left p-3.5 rounded-2xl border transition-all duration-300 cursor-pointer ${
                              active
                                ? 'bg-white border-[#B87E33] ring-2 ring-[#C88D42]/25 shadow-sm'
                                : 'bg-white/60 border-[#E7DFD2] hover:border-[#C88D42]/50 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-sm text-[#1C1917]">
                                {svc.name}
                              </span>
                              <span className="text-sm font-bold text-[#996523] shrink-0">
                                {formatPrice(svc.price)}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#78716C]">
                              Duración: {svc.duration_minutes} min
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Date Picker */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#996523]">
                        <Calendar className="w-3.5 h-3.5" />
                        2. Selecciona el día
                      </label>
                      <input
                        type="date"
                        min={days[0].dateStr}
                        value={selectedDate}
                        onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                        className="text-xs bg-white border border-[#E2D6C3] rounded-lg px-2.5 py-1.5 text-[#1C1917] focus:outline-none focus:border-[#B87E33]"
                      />
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-2">
                      {days.map((d) => {
                        const active = d.dateStr === selectedDate;
                        const closed = Boolean(getClosedDateInfo(schedule, d.dateStr));
                        return (
                          <button
                            type="button"
                            key={d.dateStr}
                            disabled={closed}
                            onClick={() => setSelectedDate(d.dateStr)}
                            className={`shrink-0 w-16 py-2.5 rounded-2xl border flex flex-col items-center justify-center transition-all duration-300 ${
                              closed
                                ? 'bg-[#F3EDE3]/60 text-[#B8AFA3] border-[#EAE2D6] cursor-not-allowed'
                                : active
                                ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917] font-bold shadow-md cursor-pointer'
                                : 'bg-white text-[#292524] border-[#E7DFD2] hover:border-[#B87E33] cursor-pointer'
                            }`}
                          >
                            <span className="text-[10px] uppercase tracking-wider opacity-75">
                              {d.isToday ? 'Hoy' : d.weekdayShort}
                            </span>
                            <span className="text-lg font-bold leading-tight">{d.dayNum}</span>
                            <span className="text-[10px] uppercase opacity-70">
                              {closed ? 'Cerrado' : d.monthShort}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 3: Time Slots */}
                  <div>
                    <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#996523] mb-3">
                      <Clock className="w-3.5 h-3.5" />
                      3. Horario disponible ({formatLongSpanishDate(selectedDate)})
                    </label>

                    {loadingSlots ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {[...Array(8)].map((_, i) => (
                          <div key={i} className="h-10 rounded-xl bg-[#EFE8DC] animate-pulse" />
                        ))}
                      </div>
                    ) : dayClosed ? (
                      <div className="rounded-2xl border border-[#E7DFD2] bg-[#F3EDE3]/60 px-4 py-5 text-center">
                        <p className="text-sm font-semibold text-[#1C1917]">
                          La barbería está cerrada este día
                        </p>
                        <p className="text-xs text-[#78716C] mt-1">
                          {dayClosed.reason && dayClosed.reason !== 'Cerrado'
                            ? `${dayClosed.reason}. `
                            : ''}
                          Elige otra fecha para tu cita.
                        </p>
                      </div>
                    ) : slots.length === 0 ? (
                      <p className="text-sm text-[#78716C]">No hay horarios para este día.</p>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto pr-1">
                        {slots.map((slot) => {
                          const isSelected = selectedTime === slot.time;
                          return (
                            <button
                              type="button"
                              key={slot.time}
                              disabled={!slot.available}
                              onClick={() => setSelectedTime(slot.time)}
                              className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all duration-300 ${
                                !slot.available
                                  ? 'bg-[#F3EDE3]/60 border-[#EAE2D6] text-[#B8AFA3] line-through cursor-not-allowed'
                                  : isSelected
                                  ? 'bg-[#C88D42] text-white border-[#B87E33] shadow-sm cursor-pointer'
                                  : 'bg-white text-[#1C1917] border-[#E7DFD2] hover:border-[#B87E33] hover:bg-[#FAF7F2] cursor-pointer'
                              }`}
                            >
                              {formatTime12h(slot.time)}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Subtle Collapsible Optional Products Add-On */}
                  {products.length > 0 && (
                    <div className="rounded-2xl border border-[#E7DFD2] bg-white/70 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setShowAddons((v) => !v)}
                        className="w-full px-4 py-3 flex items-center justify-between text-left text-xs font-semibold text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <ShoppingBag className="w-3.5 h-3.5 text-[#B87E33]" />
                          ¿Agregar algún producto para recoger en tu cita?{' '}
                          <span className="text-[#A8A29E] font-normal">(Opcional)</span>
                          {selectedProductIds.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#C88D42]/15 text-[#996523] text-[11px] font-bold">
                              {selectedProductIds.length}
                            </span>
                          )}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-300 ${
                            showAddons ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      <AnimatePresence>
                        {showAddons && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden border-t border-[#EFE8DC]"
                          >
                            <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {products.map((prod) => {
                                const checked = selectedProductIds.includes(prod.id);
                                return (
                                  <button
                                    type="button"
                                    key={prod.id}
                                    onClick={() => toggleProduct(prod.id)}
                                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                                      checked
                                        ? 'bg-[#FAF7F2] border-[#B87E33] text-[#1C1917]'
                                        : 'bg-white border-[#EFE8DC] text-[#57534E] hover:border-[#D5C7B4]'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2 truncate">
                                      <span
                                        className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                          checked
                                            ? 'bg-[#1C1917] border-[#1C1917] text-white'
                                            : 'border-[#D5C7B4]'
                                        }`}
                                      >
                                        {checked && <Check className="w-3 h-3" />}
                                      </span>
                                      <span className="truncate font-medium">{prod.name}</span>
                                    </span>
                                    <span className="font-semibold text-[#996523] shrink-0">
                                      +{formatPrice(prod.price)}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* Step 4: Customer info */}
                  <div className="space-y-3 pt-2 border-t border-[#E7DFD2]">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#996523]">
                      4. Tus datos de contacto
                    </label>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="relative">
                        <User className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          placeholder="Tu nombre completo"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] placeholder-[#A8A29E] focus:outline-none focus:border-[#B87E33]"
                        />
                      </div>

                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          placeholder="Teléfono / WhatsApp"
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] placeholder-[#A8A29E] focus:outline-none focus:border-[#B87E33]"
                        />
                      </div>
                    </div>

                    <div className="relative">
                      <FileText className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-3.5" />
                      <input
                        type="text"
                        placeholder="Nota opcional (ej. Mid fade, barba corta...)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] placeholder-[#A8A29E] focus:outline-none focus:border-[#B87E33]"
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Footer CTA */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#E7DFD2]">
                    <div>
                      <span className="text-xs text-[#78716C] block">
                        Resumen{selectedProducts.length > 0 ? ` (+${selectedProducts.length} prod.)` : ''}
                      </span>
                      <span className="text-sm font-semibold text-[#1C1917]">
                        {activeService?.name} •{' '}
                        <span className="text-[#996523] font-bold">
                          {formatPrice(grandTotal)}
                        </span>
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="primary-button px-7 py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Confirmando...
                        </>
                      ) : (
                        'Confirmar Reservación'
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
