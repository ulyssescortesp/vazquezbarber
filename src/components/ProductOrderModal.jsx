import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Store,
  Calendar,
  User,
  Phone,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Minus,
  Plus,
} from 'lucide-react';
import { api } from '../api.js';
import { getNextDays, formatLongSpanishDate, formatPrice } from '../utils/dateFormat.js';
import { getClosedDateInfo } from '../utils/schedule.js';

export default function ProductOrderModal({ product, schedule = null, onClose }) {
  const days = useMemo(() => getNextDays(14), []);
  const firstOpenDate =
    days.find((d) => !getClosedDateInfo(schedule, d.dateStr))?.dateStr || days[0].dateStr;
  const [quantity, setQuantity] = useState(1);
  const [pickupDate, setPickupDate] = useState(days[0].dateStr);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    if (!product) return;
    setQuantity(1);
    setPickupDate(firstOpenDate);
    setError('');
    setConfirmedOrder(null);
    setMessage('');
  }, [product, days]);

  const pickupClosed = Boolean(getClosedDateInfo(schedule, pickupDate));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!clientName.trim() || !clientPhone.trim()) {
      setError('Ingresa tu nombre y teléfono para avisarte cuando esté listo.');
      return;
    }
    if (pickupClosed) {
      setError('La barbería está cerrada ese día. Elige otra fecha para recoger.');
      return;
    }

    setSubmitting(true);
    try {
      const { order } = await api.createProductOrder({
        productId: product.id,
        quantity,
        pickupDate,
        clientName,
        clientPhone,
        message,
      });
      setConfirmedOrder(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {product && (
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
            className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FAF7F2] border border-[#E7DFD2] shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E7DFD2]">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#996523]">
                  <Store className="w-3.5 h-3.5" />
                  Solo recolección en barbería
                </span>
                <h3 className="font-display text-2xl font-bold text-[#1C1917] leading-tight">
                  {confirmedOrder ? '¡Solicitud Enviada!' : 'Apartar Producto'}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-[#78716C] hover:text-[#1C1917] hover:bg-[#E7DFD2]/70 transition-colors cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {confirmedOrder ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-3 space-y-5"
                >
                  <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div>
                    <span className="inline-block px-3 py-1 rounded-full bg-[#C88D42]/15 border border-[#C88D42]/35 text-[#8C5B20] text-xs font-bold tracking-widest">
                      PEDIDO: {confirmedOrder.order_code}
                    </span>
                    <h4 className="text-xl font-bold text-[#1C1917] mt-3">
                      ¡Mensaje enviado al barbero!
                    </h4>
                    <p className="text-sm text-[#57534E] mt-1">
                      Tu producto quedará apartado para que lo recojas y pagues en barbería.
                    </p>
                  </div>

                  <div className="bg-white border border-[#E7DFD2] rounded-2xl p-4 text-left space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#78716C]">Producto</span>
                      <span className="font-semibold text-[#1C1917]">
                        {confirmedOrder.product_name} × {confirmedOrder.quantity}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#78716C]">Día de recolección</span>
                      <span className="font-semibold text-[#996523]">
                        {formatLongSpanishDate(confirmedOrder.pickup_date)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#EFE8DC]">
                      <span className="text-[#78716C]">Total al recoger</span>
                      <span className="font-bold text-[#1C1917]">
                        {formatPrice(confirmedOrder.total_price)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={onClose}
                    className="primary-button w-full py-3 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    Listo
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Product Summary Card */}
                  <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-white border border-[#E7DFD2]">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-[#1C1917] truncate">
                        {product.name}
                      </h4>
                      <span className="text-sm font-bold text-[#996523]">
                        {formatPrice(product.price)} c/u
                      </span>
                    </div>
                    <div className="flex items-center gap-2 bg-[#FAF7F2] border border-[#E7DFD2] rounded-xl px-2 py-1">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                        aria-label="Menos"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-bold text-[#1C1917] w-5 text-center">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                        className="p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                        aria-label="Más"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Pickup Day */}
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#996523] mb-2">
                      <Calendar className="w-3.5 h-3.5" />
                      ¿Qué día pasarás a recogerlo?
                    </label>
                    <input
                      type="date"
                      required
                      min={days[0].dateStr}
                      value={pickupDate}
                      onChange={(e) => e.target.value && setPickupDate(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] focus:outline-none focus:border-[#B87E33]"
                    />
                    {pickupClosed && (
                      <p className="text-xs text-amber-700 mt-1.5">
                        La barbería está cerrada ese día. Elige otra fecha para recoger.
                      </p>
                    )}
                  </div>

                  {/* Customer Info & Message to Admin */}
                  <div className="space-y-3">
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
                        placeholder="Tu teléfono / WhatsApp"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] placeholder-[#A8A29E] focus:outline-none focus:border-[#B87E33]"
                      />
                    </div>

                    <div className="relative">
                      <MessageSquare className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-3.5" />
                      <textarea
                        rows={2}
                        placeholder="Mensaje para el barbero (ej. Paso alrededor de las 4 PM...)"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] placeholder-[#A8A29E] focus:outline-none focus:border-[#B87E33] resize-none"
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-[#E7DFD2] flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs text-[#78716C] block">Total al recoger</span>
                      <span className="text-lg font-bold text-[#1C1917]">
                        {formatPrice(product.price * quantity)}
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="primary-button px-6 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Enviando...
                        </>
                      ) : (
                        'Enviar solicitud al dueño'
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
