import { useEffect, useState } from 'react';
import { Ban, CalendarOff, ChevronDown, Clock, Loader2, Save, RotateCcw } from 'lucide-react';
import { api } from '../api.js';
import { DAY_NAMES, WEEK_ORDER } from '../utils/schedule.js';
import { toLocalDateString, formatLongSpanishDate, formatTime12h } from '../utils/dateFormat.js';

const SLOT_OPTIONS = [30, 45, 60];

function buildDaySlots(openTime, closeTime, interval) {
  if (!openTime || !closeTime) return [];
  const [oh, om] = openTime.split(':').map(Number);
  const [ch, cm] = closeTime.split(':').map(Number);
  const start = oh * 60 + om;
  const end = ch * 60 + cm;
  const slots = [];
  for (let t = start; t + interval <= end; t += interval) {
    const hh = String(Math.floor(t / 60)).padStart(2, '0');
    const mm = String(t % 60).padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

const FEEDBACK_STYLES = {
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  error: 'bg-red-50 border-red-200 text-red-700',
};

export default function AdminScheduleTab({ onChanged }) {
  const todayStr = toLocalDateString();
  const [hours, setHours] = useState([]);
  const [slotMinutes, setSlotMinutes] = useState(30);
  const [closedDates, setClosedDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [closeDate, setCloseDate] = useState(todayStr);
  const [closeReason, setCloseReason] = useState('');
  const [closing, setClosing] = useState(false);
  const [expandedDay, setExpandedDay] = useState(null);

  function applySchedule(data) {
    setHours(data.hours || []);
    setSlotMinutes(data.slot_minutes || 30);
    setClosedDates(data.closed_dates || []);
  }

  useEffect(() => {
    api
      .getSchedule()
      .then(applySchedule)
      .catch((err) => setFeedback({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  function updateDay(day, patch) {
    setHours((prev) => prev.map((h) => (h.day === day ? { ...h, ...patch } : h)));
  }

  function toggleBlockedTime(day, time) {
    setHours((prev) =>
      prev.map((h) => {
        if (h.day !== day) return h;
        const list = h.blocked_times || [];
        const next = list.includes(time)
          ? list.filter((t) => t !== time)
          : [...list, time].sort();
        return { ...h, blocked_times: next };
      })
    );
  }

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    try {
      const data = await api.adminSaveSchedule({ hours, slot_minutes: slotMinutes });
      applySchedule(data);
      setFeedback({ type: 'success', text: 'Horario guardado. Los clientes ya ven los nuevos horarios.' });
      onChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleCloseDate(e) {
    e.preventDefault();
    setClosing(true);
    setFeedback(null);
    try {
      const data = await api.adminCloseDate(closeDate, closeReason);
      applySchedule(data);
      setCloseReason('');
      const count = data.existing_appointments || 0;
      setFeedback(
        count > 0
          ? {
              type: 'warning',
              text: `Día cerrado. Ojo: ya hay ${count} cita(s) confirmada(s) el ${formatLongSpanishDate(
                closeDate
              )}. Avisa a esos clientes y cancela sus citas en la pestaña Citas.`,
            }
          : { type: 'success', text: `${formatLongSpanishDate(closeDate)} cerrado. Nadie podrá reservar ese día.` }
      );
      onChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setClosing(false);
    }
  }

  async function handleReopen(date) {
    setFeedback(null);
    try {
      const data = await api.adminReopenDate(date);
      applySchedule(data);
      setFeedback({ type: 'success', text: `${formatLongSpanishDate(date)} vuelve a estar abierto.` });
      onChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  if (loading) {
    return (
      <div className="soft-card rounded-3xl p-10 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#B87E33]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div className={`rounded-2xl border px-4 py-3 text-sm ${FEEDBACK_STYLES[feedback.type]}`}>
          {feedback.text}
        </div>
      )}

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Weekly hours */}
        <div className="lg:col-span-3 soft-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="font-display text-2xl font-bold text-[#1C1917] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#B87E33]" />
              Horario semanal
            </h3>
            <p className="text-xs text-[#78716C] mt-1">
              Elige qué días abres y a qué hora. Las citas se generan solas dentro de ese horario.
            </p>
          </div>

          <div className="divide-y divide-[#EFE8DC]">
            {WEEK_ORDER.map((day) => {
              const h = hours.find((x) => x.day === day);
              if (!h) return null;
              const blocked = h.blocked_times || [];
              const isExpanded = expandedDay === day && h.is_open;
              const daySlots = isExpanded ? buildDaySlots(h.open_time, h.close_time, slotMinutes) : [];
              return (
                <div key={day} className="py-3 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="w-24 text-sm font-semibold text-[#1C1917]">{DAY_NAMES[day]}</span>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={h.is_open}
                      onClick={() => updateDay(day, { is_open: !h.is_open })}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        h.is_open
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-stone-100 border-stone-200 text-stone-500'
                      }`}
                    >
                      <span
                        className={`w-7 h-4 rounded-full relative transition-colors ${
                          h.is_open ? 'bg-emerald-500' : 'bg-stone-300'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all ${
                            h.is_open ? 'left-3.5' : 'left-0.5'
                          }`}
                        />
                      </span>
                      {h.is_open ? 'Abierto' : 'Cerrado'}
                    </button>

                    <div
                      className={`flex items-center gap-2 text-sm transition-opacity ${
                        h.is_open ? '' : 'opacity-40 pointer-events-none'
                      }`}
                    >
                      <input
                        type="time"
                        step={900}
                        value={h.open_time}
                        onChange={(e) => e.target.value && updateDay(day, { open_time: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E2D6C3] text-[#1C1917] focus:outline-none focus:border-[#B87E33]"
                      />
                      <span className="text-[#A8A29E]">a</span>
                      <input
                        type="time"
                        step={900}
                        value={h.close_time}
                        onChange={(e) => e.target.value && updateDay(day, { close_time: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E2D6C3] text-[#1C1917] focus:outline-none focus:border-[#B87E33]"
                      />
                    </div>

                    {h.is_open && (
                      <button
                        type="button"
                        onClick={() => setExpandedDay(isExpanded ? null : day)}
                        className={`ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          blocked.length > 0
                            ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                            : 'bg-white border-[#E2D6C3] text-[#57534E] hover:border-[#B87E33] hover:text-[#1C1917]'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        {blocked.length > 0
                          ? `${blocked.length} bloqueado${blocked.length > 1 ? 's' : ''}`
                          : 'Bloquear horario'}
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        />
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7DFD2] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-[#57534E]">
                          Toca las horas que quieres bloquear todos los{' '}
                          <strong className="text-[#1C1917]">{DAY_NAMES[day].toLowerCase()}</strong>:
                        </p>
                        {blocked.length > 0 && (
                          <button
                            type="button"
                            onClick={() => updateDay(day, { blocked_times: [] })}
                            className="text-xs font-semibold text-[#996523] hover:underline shrink-0 cursor-pointer"
                          >
                            Desbloquear todos
                          </button>
                        )}
                      </div>
                      {daySlots.length === 0 ? (
                        <p className="text-xs text-[#A8A29E]">
                          Ajusta las horas de apertura y cierre para ver los turnos.
                        </p>
                      ) : (
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-1.5">
                          {daySlots.map((t) => {
                            const isBlocked = blocked.includes(t);
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => toggleBlockedTime(day, t)}
                                className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                                  isBlocked
                                    ? 'bg-amber-100 border-amber-300 text-amber-900 line-through'
                                    : 'bg-white border-[#E7DFD2] text-[#1C1917] hover:border-[#B87E33]'
                                }`}
                              >
                                {isBlocked && <Ban className="w-3 h-3 shrink-0" />}
                                {formatTime12h(t)}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7DFD2] p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div>
              <p className="text-sm font-semibold text-[#1C1917]">Frecuencia de citas</p>
              <p className="text-xs text-[#78716C]">
                Cada cuánto empieza una cita. Recomendado: 30 minutos.
              </p>
            </div>
            <div className="flex gap-2">
              {SLOT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSlotMinutes(opt)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    slotMinutes === opt
                      ? 'bg-[#1C1917] text-[#FAF7F2]'
                      : 'bg-white border border-[#E2D6C3] text-[#57534E] hover:border-[#C88D42]'
                  }`}
                >
                  {opt} min
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="primary-button w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Guardar horario
          </button>
        </div>

        {/* Closed specific days */}
        <div className="lg:col-span-2 soft-card rounded-3xl p-5 sm:p-6 space-y-5 self-start">
          <div>
            <h3 className="font-display text-2xl font-bold text-[#1C1917] flex items-center gap-2">
              <CalendarOff className="w-5 h-5 text-[#B87E33]" />
              Cerrar un día
            </h3>
            <p className="text-xs text-[#78716C] mt-1">
              Vacaciones, días festivos o cualquier día sin citas. Nadie podrá reservar ese día.
            </p>
          </div>

          <form onSubmit={handleCloseDate} className="space-y-3">
            <input
              type="date"
              required
              min={todayStr}
              value={closeDate}
              onChange={(e) => setCloseDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] focus:outline-none focus:border-[#B87E33]"
            />
            <input
              type="text"
              maxLength={120}
              placeholder="Motivo (opcional), ej. Vacaciones"
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] placeholder-[#A8A29E] focus:outline-none focus:border-[#B87E33]"
            />
            <button
              type="submit"
              disabled={closing}
              className="brass-button w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {closing && <Loader2 className="w-4 h-4 animate-spin" />}
              Cerrar este día
            </button>
          </form>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#996523] mb-2">
              Días cerrados próximos
            </p>
            {closedDates.length === 0 ? (
              <p className="text-sm text-[#A8A29E]">No hay días cerrados.</p>
            ) : (
              <ul className="space-y-2">
                {closedDates.map((c) => (
                  <li
                    key={c.date}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white border border-[#E7DFD2] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {formatLongSpanishDate(c.date)}
                      </p>
                      {c.reason && <p className="text-xs text-[#78716C] truncate">{c.reason}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleReopen(c.date)}
                      className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reabrir
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
