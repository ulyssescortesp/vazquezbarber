import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  LogOut,
  ArrowLeft,
  Calendar,
  Clock,
  DollarSign,
  CheckCircle2,
  XCircle,
  Trash2,
  Search,
  RefreshCw,
  Ban,
  Phone,
  KeyRound,
  RotateCcw,
  ShoppingBag,
  PackageCheck,
  Package,
} from 'lucide-react';
import { api } from '../api.js';
import {
  toLocalDateString,
  formatLongSpanishDate,
  formatTime12h,
  formatPrice,
} from '../utils/dateFormat.js';
import BarberLogo from './BarberLogo.jsx';
import AdminScheduleTab from './AdminScheduleTab.jsx';
import AdminProductsTab from './AdminProductsTab.jsx';

const STATUS_BADGE = {
  confirmed: { label: 'Confirmada', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  completed: { label: 'Completada', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Cancelada', cls: 'bg-red-50 text-red-700 border-red-200' },
  blocked: { label: 'Bloqueado', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
};

const ORDER_STATUS_BADGE = {
  pending: { label: 'Pendiente', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  ready: { label: 'Listo para recoger', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  picked_up: { label: 'Entregado', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Cancelado', cls: 'bg-red-50 text-red-700 border-red-200' },
};

export default function AdminDashboard({
  admin,
  onBackToSite,
  onLogout,
  onProductsChanged,
  onScheduleChanged,
}) {
  const todayStr = toLocalDateString();
  const [activeTab, setActiveTab] = useState('appointments'); // 'appointments' | 'orders' | 'schedule' | 'products'

  const [dateFilter, setDateFilter] = useState('upcoming');
  const [customDate, setCustomDate] = useState(todayStr);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [appointments, setAppointments] = useState([]);
  const [productOrders, setProductOrders] = useState([]);
  const [stats, setStats] = useState({
    total_today: 0,
    pending_today: 0,
    completed_today: 0,
    revenue_today: 0,
    total_upcoming: 0,
    pending_product_orders: 0,
  });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [showBlockPanel, setShowBlockPanel] = useState(false);
  const [blockDate, setBlockDate] = useState(todayStr);
  const [blockTime, setBlockTime] = useState('13:00');
  const [blockReason, setBlockReason] = useState('Hora de comida');

  const [showPasswordPanel, setShowPasswordPanel] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const effectiveDate = dateFilter === 'custom' ? customDate : dateFilter;
      const [aptData, orderData] = await Promise.all([
        api.adminGetAppointments({
          date: effectiveDate,
          status: statusFilter,
          search,
        }),
        api.adminGetProductOrders(),
      ]);
      setAppointments(aptData.appointments || []);
      if (aptData.stats) setStats(aptData.stats);
      setProductOrders(orderData.orders || []);
    } catch (err) {
      if (err.status === 401) {
        onLogout();
      } else {
        setFeedback({ type: 'error', text: err.message });
      }
    } finally {
      setLoading(false);
    }
  }, [dateFilter, customDate, statusFilter, search, onLogout]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleStatusChange(id, nextStatus) {
    setFeedback(null);
    try {
      await api.adminUpdateStatus(id, nextStatus);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('¿Eliminar este registro permanentemente?')) return;
    setFeedback(null);
    try {
      await api.adminDeleteAppointment(id);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleOrderStatus(id, status) {
    setFeedback(null);
    try {
      await api.adminUpdateProductOrder(id, status);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleDeleteOrder(id) {
    if (!window.confirm('¿Eliminar este pedido de producto?')) return;
    setFeedback(null);
    try {
      await api.adminDeleteProductOrder(id);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleBlockSlot(e) {
    e.preventDefault();
    setFeedback(null);
    try {
      await api.adminBlockSlot(blockDate, blockTime, blockReason);
      setFeedback({
        type: 'success',
        text: `Horario ${formatTime12h(blockTime)} del ${blockDate} bloqueado correctamente.`,
      });
      setShowBlockPanel(false);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await api.adminChangePassword(currentPassword, newPassword);
      setFeedback({ type: 'success', text: res.message });
      setCurrentPassword('');
      setNewPassword('');
      setShowPasswordPanel(false);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  const [blockTimeOptions, setBlockTimeOptions] = useState([]);
  const [blockDayClosed, setBlockDayClosed] = useState(false);

  useEffect(() => {
    if (!showBlockPanel || !blockDate) return;
    let active = true;
    api
      .getSlots(blockDate)
      .then((data) => {
        if (!active) return;
        const options = (data.slots || []).filter((s) => s.available).map((s) => s.time);
        setBlockDayClosed(Boolean(data.closed));
        setBlockTimeOptions(options);
        setBlockTime((prev) => (options.includes(prev) ? prev : options[0] || ''));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showBlockPanel, blockDate]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917] pb-16">
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/92 backdrop-blur-xl border-b border-[#E7DFD2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BarberLogo className="w-10 h-10 shrink-0" />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1C1917] leading-none">
                Panel Vazquez<span className="brass-gradient-text">Barber</span>
              </h1>
              <span className="text-xs text-[#78716C]">
                Sesión de dueño: <strong className="text-[#996523]">{admin?.username}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onBackToSite}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#1C1917] bg-white hover:bg-[#F3EDE3] border border-[#E2D6C3] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Ver Sitio
            </button>
            <button
              onClick={() => setShowPasswordPanel((v) => !v)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#57534E] bg-white hover:bg-[#F3EDE3] border border-[#E2D6C3] transition-colors cursor-pointer"
              title="Cambiar contraseña"
            >
              <KeyRound className="w-4 h-4" />
              <span className="hidden sm:inline">Contraseña</span>
            </button>
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {feedback && (
          <div
            className={`p-4 rounded-2xl text-sm border ${
              feedback.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {showPasswordPanel && (
          <form
            onSubmit={handleChangePassword}
            className="soft-card rounded-2xl p-5 flex flex-col sm:flex-row gap-3 items-end"
          >
            <div className="flex-1 w-full">
              <label className="text-xs text-[#57534E] font-medium block mb-1">
                Contraseña actual
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] focus:outline-none focus:border-[#B87E33]"
              />
            </div>
            <div className="flex-1 w-full">
              <label className="text-xs text-[#57534E] font-medium block mb-1">
                Nueva contraseña (mín. 6)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] focus:outline-none focus:border-[#B87E33]"
              />
            </div>
            <button
              type="submit"
              className="primary-button px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer w-full sm:w-auto"
            >
              Guardar
            </button>
          </form>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="soft-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-[#78716C] text-xs font-medium">
              <span>Citas de Hoy</span>
              <Calendar className="w-4 h-4 text-[#B87E33]" />
            </div>
            <div className="text-3xl font-bold text-[#1C1917] mt-2">{stats.total_today}</div>
            <div className="text-xs text-[#78716C] mt-1">{stats.completed_today} completadas</div>
          </div>

          <div className="soft-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-[#78716C] text-xs font-medium">
              <span>Pendientes Hoy</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-3xl font-bold text-amber-700 mt-2">{stats.pending_today}</div>
            <div className="text-xs text-[#78716C] mt-1">Por atender hoy</div>
          </div>

          <div className="soft-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-[#78716C] text-xs font-medium">
              <span>Pedidos Tienda</span>
              <ShoppingBag className="w-4 h-4 text-[#B87E33]" />
            </div>
            <div className="text-3xl font-bold text-[#1C1917] mt-2">
              {stats.pending_product_orders || 0}
            </div>
            <div className="text-xs text-[#78716C] mt-1">Por recoger en tienda</div>
          </div>

          <div className="soft-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-[#78716C] text-xs font-medium">
              <span>Ingresos Hoy (Est.)</span>
              <DollarSign className="w-4 h-4 text-[#B87E33]" />
            </div>
            <div className="text-3xl font-bold text-[#996523] mt-2">
              {formatPrice(stats.revenue_today)}
            </div>
            <div className="text-xs text-[#78716C] mt-1">Citas + productos en cita</div>
          </div>
        </div>

        {/* Main Section Switcher: Citas vs Pedidos Tienda */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 border-b border-[#E7DFD2] pb-3 [&>button]:justify-center">
          <button
            onClick={() => setActiveTab('appointments')}
            className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'appointments'
                ? 'bg-[#1C1917] text-[#FAF7F2] shadow-sm'
                : 'bg-white text-[#57534E] border border-[#E7DFD2] hover:border-[#C88D42]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Citas ({appointments.length})
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[#1C1917] text-[#FAF7F2] shadow-sm'
                : 'bg-white text-[#57534E] border border-[#E7DFD2] hover:border-[#C88D42]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>
              Pedidos<span className="hidden sm:inline"> Tienda</span> ({productOrders.length})
            </span>
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'schedule'
                ? 'bg-[#1C1917] text-[#FAF7F2] shadow-sm'
                : 'bg-white text-[#57534E] border border-[#E7DFD2] hover:border-[#C88D42]'
            }`}
          >
            <Clock className="w-4 h-4" />
            Horarios
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'products'
                ? 'bg-[#1C1917] text-[#FAF7F2] shadow-sm'
                : 'bg-white text-[#57534E] border border-[#E7DFD2] hover:border-[#C88D42]'
            }`}
          >
            <Package className="w-4 h-4" />
            Productos
          </button>
        </div>

        {activeTab === 'appointments' ? (
          <>
            {/* Appointments Filters */}
            <div className="soft-card rounded-3xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: todayStr, label: 'Hoy' },
                    { key: 'upcoming', label: 'Próximas' },
                    { key: 'all', label: 'Historial Completo' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setDateFilter(tab.key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        dateFilter === tab.key
                          ? 'bg-[#1C1917] text-[#FAF7F2]'
                          : 'bg-[#F3EDE3] text-[#57534E] hover:bg-[#E7DFD2]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}

                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => {
                      if (e.target.value) {
                        setCustomDate(e.target.value);
                        setDateFilter('custom');
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs border bg-white text-[#1C1917] focus:outline-none ${
                      dateFilter === 'custom' ? 'border-[#B87E33]' : 'border-[#E2D6C3]'
                    }`}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setShowBlockPanel((v) => !v)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    Bloquear Horario
                  </button>

                  <button
                    onClick={loadData}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#1C1917] bg-white hover:bg-[#F3EDE3] border border-[#E2D6C3] transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Actualizar
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar por nombre, teléfono o código (ej. VB-...)..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] placeholder-[#A8A29E] focus:outline-none focus:border-[#B87E33]"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] focus:outline-none focus:border-[#B87E33]"
                >
                  <option value="all">Todos los estados</option>
                  <option value="confirmed">Confirmadas</option>
                  <option value="completed">Completadas</option>
                  <option value="cancelled">Canceladas</option>
                  <option value="blocked">Bloqueados</option>
                </select>
              </div>

              {showBlockPanel && (
                <form
                  onSubmit={handleBlockSlot}
                  className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E2D6C3] grid sm:grid-cols-4 gap-3 items-end"
                >
                  <div>
                    <label className="text-xs text-[#57534E] font-medium block mb-1">Fecha</label>
                    <input
                      type="date"
                      required
                      value={blockDate}
                      onChange={(e) => setBlockDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917]"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#57534E] font-medium block mb-1">
                      Horario
                    </label>
                    <select
                      value={blockTime}
                      onChange={(e) => setBlockTime(e.target.value)}
                      disabled={blockTimeOptions.length === 0}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917]"
                    >
                      {blockTimeOptions.length === 0 && (
                        <option value="">
                          {blockDayClosed ? 'Día cerrado' : 'Sin horarios libres'}
                        </option>
                      )}
                      {blockTimeOptions.map((t) => (
                        <option key={t} value={t}>
                          {formatTime12h(t)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#57534E] font-medium block mb-1">Motivo</label>
                    <input
                      type="text"
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="brass-button py-2.5 px-4 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    Bloquear Turno
                  </button>
                </form>
              )}
            </div>

            {/* Appointments List */}
            <div className="space-y-3">
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-24 rounded-2xl bg-[#EFE8DC] animate-pulse" />
                  ))}
                </div>
              ) : appointments.length === 0 ? (
                <div className="soft-card rounded-3xl p-12 text-center">
                  <Calendar className="w-10 h-10 text-[#A8A29E] mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-[#1C1917]">
                    No hay citas en este filtro
                  </h3>
                  <p className="text-sm text-[#78716C] mt-1">
                    Cuando un cliente reserve desde la página principal, aparecerá aquí al instante.
                  </p>
                </div>
              ) : (
                appointments.map((apt) => {
                  const badge = STATUS_BADGE[apt.status] || STATUS_BADGE.confirmed;
                  const cleanPhone = apt.client_phone.replace(/\D/g, '');
                  let addedProducts = [];
                  try {
                    addedProducts = JSON.parse(apt.products_json || '[]');
                  } catch {
                    addedProducts = [];
                  }

                  return (
                    <motion.div
                      key={apt.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="soft-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <div className="shrink-0 w-24 py-2.5 px-2 rounded-2xl bg-[#F3EDE3] border border-[#E2D6C3] text-center">
                          <span className="text-sm font-bold text-[#996523] block">
                            {formatTime12h(apt.appointment_time)}
                          </span>
                          <span className="text-[11px] text-[#78716C] block mt-0.5">
                            {apt.appointment_date}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-base font-bold text-[#1C1917]">{apt.client_name}</h4>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                            <span className="text-[11px] font-mono text-[#78716C]">
                              {apt.booking_code}
                            </span>
                          </div>

                          <p className="text-sm text-[#44403C]">
                            {apt.service_name}{' '}
                            {apt.price > 0 && (
                              <span className="text-[#996523] font-semibold">
                                • {formatPrice(apt.price + (apt.products_total || 0))}
                              </span>
                            )}
                          </p>

                          {addedProducts.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {addedProducts.map((p) => (
                                <span
                                  key={p.id}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E2D6C3] text-[#8C5B20]"
                                >
                                  <ShoppingBag className="w-3 h-3" />
                                  {p.name} ({formatPrice(p.price)})
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#78716C]">
                            <span>{formatLongSpanishDate(apt.appointment_date)}</span>
                            {apt.client_phone !== '-' && (
                              <a
                                href={`tel:${cleanPhone}`}
                                className="inline-flex items-center gap-1 text-[#292524] hover:text-[#996523] font-medium"
                              >
                                <Phone className="w-3 h-3" />
                                {apt.client_phone}
                              </a>
                            )}
                            {apt.notes && (
                              <span className="text-[#57534E] italic">“{apt.notes}”</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 md:justify-end">
                        {apt.status === 'confirmed' && (
                          <>
                            <button
                              onClick={() => handleStatusChange(apt.id, 'completed')}
                              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Completar
                            </button>
                            <button
                              onClick={() => handleStatusChange(apt.id, 'cancelled')}
                              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Cancelar
                            </button>
                          </>
                        )}

                        {(apt.status === 'cancelled' || apt.status === 'completed') && (
                          <button
                            onClick={() => handleStatusChange(apt.id, 'confirmed')}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#1C1917] bg-white hover:bg-[#F3EDE3] border border-[#E2D6C3] cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reactivar
                          </button>
                        )}

                        <button
                          onClick={() => handleDelete(apt.id)}
                          className="p-2 rounded-xl text-[#78716C] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Eliminar registro"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </>
        ) : activeTab === 'schedule' ? (
          <AdminScheduleTab onChanged={onScheduleChanged} />
        ) : activeTab === 'products' ? (
          <AdminProductsTab onChanged={onProductsChanged} />
        ) : (
          /* Pedidos Tienda (Pickup Product Orders) */
          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="h-24 rounded-2xl bg-[#EFE8DC] animate-pulse" />
                ))}
              </div>
            ) : productOrders.length === 0 ? (
              <div className="soft-card rounded-3xl p-12 text-center">
                <ShoppingBag className="w-10 h-10 text-[#A8A29E] mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-[#1C1917]">
                  Aún no hay pedidos de tienda
                </h3>
                <p className="text-sm text-[#78716C] mt-1">
                  Cuando un cliente aparte un producto para recoger, su mensaje y fecha aparecerán aquí.
                </p>
              </div>
            ) : (
              productOrders.map((order) => {
                const badge = ORDER_STATUS_BADGE[order.status] || ORDER_STATUS_BADGE.pending;
                const cleanPhone = order.client_phone.replace(/\D/g, '');

                return (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="soft-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="shrink-0 w-24 py-2.5 px-2 rounded-2xl bg-[#F3EDE3] border border-[#E2D6C3] text-center">
                        <span className="text-[10px] uppercase tracking-wider text-[#78716C] block">
                          Recoge
                        </span>
                        <span className="text-xs font-bold text-[#996523] block mt-0.5">
                          {order.pickup_date}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-base font-bold text-[#1C1917]">
                            {order.client_name}
                          </h4>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-[11px] font-mono text-[#78716C]">
                            {order.order_code}
                          </span>
                        </div>

                        <p className="text-sm text-[#44403C]">
                          {order.product_name} × {order.quantity}{' '}
                          <span className="text-[#996523] font-semibold">
                            • {formatPrice(order.total_price)}
                          </span>
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#78716C]">
                          <span>{formatLongSpanishDate(order.pickup_date)}</span>
                          <a
                            href={`tel:${cleanPhone}`}
                            className="inline-flex items-center gap-1 text-[#292524] hover:text-[#996523] font-medium"
                          >
                            <Phone className="w-3 h-3" />
                            {order.client_phone}
                          </a>
                          {order.message && (
                            <span className="text-[#57534E] italic">“{order.message}”</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:justify-end">
                      {order.status === 'pending' && (
                        <button
                          onClick={() => handleOrderStatus(order.id, 'ready')}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 cursor-pointer"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          Marcar Listo
                        </button>
                      )}
                      {(order.status === 'pending' || order.status === 'ready') && (
                        <button
                          onClick={() => handleOrderStatus(order.id, 'picked_up')}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Entregado
                        </button>
                      )}
                      {order.status !== 'cancelled' && order.status !== 'picked_up' && (
                        <button
                          onClick={() => handleOrderStatus(order.id, 'cancelled')}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancelar
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteOrder(order.id)}
                        className="p-2 rounded-xl text-[#78716C] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Eliminar pedido"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
}
