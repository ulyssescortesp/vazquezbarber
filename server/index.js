import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  initDb,
  isPostgres,
  queryAll,
  queryOne,
  execute,
  isUniqueViolation,
  generateCode,
  generateTimeSlotsForDate,
} from './db.js';
import { createToken, requireAdmin, verifyPassword, hashPassword } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidDateStr(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(str);
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, database: isPostgres ? 'postgresql' : 'sqlite' });
});

// Public: List the 4 services
app.get('/api/services', async (req, res) => {
  try {
    const services = await queryAll('SELECT * FROM services ORDER BY sort_order ASC');
    res.json({ services });
  } catch (err) {
    console.error('Error loading services:', err);
    res.status(500).json({ error: 'No se pudieron cargar los servicios.' });
  }
});

// Public: List the 8 shop products
app.get('/api/products', async (req, res) => {
  try {
    const products = await queryAll('SELECT * FROM products ORDER BY sort_order ASC');
    res.json({ products });
  } catch (err) {
    console.error('Error loading products:', err);
    res.status(500).json({ error: 'No se pudieron cargar los productos.' });
  }
});

// Public: Create a pickup-only product order / message to admin
app.post('/api/product-orders', async (req, res) => {
  const { productId, quantity = 1, pickupDate, clientName, clientPhone, message = '' } = req.body || {};

  if (!productId || !pickupDate || !clientName?.trim() || !clientPhone?.trim()) {
    return res.status(400).json({
      error: 'Por favor completa producto, día de recolección, nombre y teléfono.',
    });
  }

  if (!isValidDateStr(pickupDate)) {
    return res.status(400).json({ error: 'Fecha de recolección inválida.' });
  }

  const qty = Math.max(1, Math.min(10, Number(quantity) || 1));
  const product = await queryOne('SELECT * FROM products WHERE id = ?', [Number(productId)]);
  if (!product) {
    return res.status(404).json({ error: 'Producto no encontrado.' });
  }

  const orderCode = generateCode('VP');
  const totalPrice = product.price * qty;

  try {
    await execute(
      `INSERT INTO product_orders
        (order_code, product_id, product_name, quantity, unit_price, total_price, pickup_date, client_name, client_phone, message, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        orderCode,
        product.id,
        product.name,
        qty,
        product.price,
        totalPrice,
        pickupDate,
        clientName.trim(),
        clientPhone.trim(),
        String(message || '').trim(),
      ]
    );

    const order = await queryOne('SELECT * FROM product_orders WHERE order_code = ?', [orderCode]);
    res.status(201).json({ order });
  } catch (err) {
    console.error('Error creating product order:', err);
    res.status(500).json({ error: 'No se pudo enviar tu solicitud de producto.' });
  }
});

// Public: Get available 30-minute slots for a specific date
app.get('/api/slots', async (req, res) => {
  try {
    const dateStr = req.query.date || getLocalDateString();
    if (!isValidDateStr(dateStr)) {
      return res.status(400).json({ error: 'Formato de fecha inválido. Usa YYYY-MM-DD.' });
    }

    const allSlots = generateTimeSlotsForDate(dateStr);
    const takenRows = await queryAll(
      `SELECT appointment_time, status FROM appointments
       WHERE appointment_date = ? AND status != 'cancelled'`,
      [dateStr]
    );

    const takenMap = new Map(takenRows.map((r) => [r.appointment_time, r.status]));

    const now = new Date();
    const todayStr = getLocalDateString(now);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const slots = allSlots.map((time) => {
      const [hh, mm] = time.split(':').map(Number);
      const slotMinutes = hh * 60 + mm;
      const isPast = dateStr < todayStr || (dateStr === todayStr && slotMinutes <= currentMinutes + 15);
      const takenStatus = takenMap.get(time);

      return {
        time,
        available: !isPast && !takenStatus,
        reason: isPast ? 'past' : takenStatus === 'blocked' ? 'blocked' : takenStatus ? 'booked' : null,
      };
    });

    res.json({ date: dateStr, slots });
  } catch (err) {
    console.error('Error loading slots:', err);
    res.status(500).json({ error: 'No se pudieron cargar los horarios.' });
  }
});

// Public: Book an appointment (with optional pickup product add-ons)
app.post('/api/appointments', async (req, res) => {
  const {
    serviceId,
    productIds = [],
    clientName,
    clientPhone,
    notes = '',
    date,
    time,
  } = req.body || {};

  if (!serviceId || !clientName?.trim() || !clientPhone?.trim() || !date || !time) {
    return res.status(400).json({
      error: 'Por favor completa servicio, fecha, horario, nombre y teléfono.',
    });
  }

  if (!isValidDateStr(date)) {
    return res.status(400).json({ error: 'Fecha inválida.' });
  }

  const validSlots = generateTimeSlotsForDate(date);
  if (!validSlots.includes(time)) {
    return res.status(400).json({ error: 'Horario fuera del horario de atención.' });
  }

  const service = await queryOne('SELECT * FROM services WHERE id = ?', [Number(serviceId)]);
  if (!service) {
    return res.status(404).json({ error: 'Servicio no encontrado.' });
  }

  const now = new Date();
  const todayStr = getLocalDateString(now);
  const [hh, mm] = time.split(':').map(Number);
  if (date < todayStr || (date === todayStr && hh * 60 + mm <= now.getHours() * 60 + now.getMinutes() + 10)) {
    return res.status(400).json({ error: 'Este horario ya pasó. Elige otro horario disponible.' });
  }

  // Resolve any optional add-on products
  const selectedProducts = [];
  let productsTotal = 0;
  if (Array.isArray(productIds) && productIds.length > 0) {
    const allProducts = await queryAll('SELECT id, name, price FROM products');
    const byId = new Map(allProducts.map((p) => [p.id, p]));
    const uniqueIds = [...new Set(productIds.map(Number))];
    for (const pid of uniqueIds) {
      const prod = byId.get(pid);
      if (prod) {
        selectedProducts.push({ id: prod.id, name: prod.name, price: prod.price });
        productsTotal += prod.price;
      }
    }
  }

  const bookingCode = generateCode('VB');

  try {
    await execute(
      `INSERT INTO appointments
        (booking_code, service_id, service_name, price, products_json, products_total, client_name, client_phone, notes, appointment_date, appointment_time, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')`,
      [
        bookingCode,
        service.id,
        service.name,
        service.price,
        JSON.stringify(selectedProducts),
        productsTotal,
        clientName.trim(),
        clientPhone.trim(),
        String(notes || '').trim(),
        date,
        time,
      ]
    );

    const appointment = await queryOne('SELECT * FROM appointments WHERE booking_code = ?', [
      bookingCode,
    ]);
    res.status(201).json({ appointment });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return res.status(409).json({
        error: 'Ese horario acaba de ser reservado. Por favor elige otro horario disponible.',
      });
    }
    console.error('Error creating appointment:', err);
    res.status(500).json({ error: 'No se pudo registrar la cita. Intenta de nuevo.' });
  }
});

// Admin: Login
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Ingresa usuario y contraseña.' });
    }

    const admin = await queryOne('SELECT * FROM admins WHERE username = ?', [username.trim()]);
    if (!admin || !verifyPassword(password, admin.password_hash)) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }

    const token = createToken({ id: admin.id, username: admin.username });
    res.json({
      token,
      admin: { id: admin.id, username: admin.username },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Error al iniciar sesión.' });
  }
});

// Admin: Verify current session
app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ admin: { id: req.admin.id, username: req.admin.username } });
});

// Admin: Change password
app.post('/api/admin/change-password', requireAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
    }

    const admin = await queryOne('SELECT * FROM admins WHERE id = ?', [req.admin.id]);
    if (!admin || !verifyPassword(currentPassword, admin.password_hash)) {
      return res.status(401).json({ error: 'La contraseña actual es incorrecta.' });
    }

    await execute('UPDATE admins SET password_hash = ? WHERE id = ?', [
      hashPassword(newPassword),
      admin.id,
    ]);
    res.json({ message: 'Contraseña actualizada correctamente.' });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'No se pudo actualizar la contraseña.' });
  }
});

// Admin: List appointments + dashboard summary
app.get('/api/admin/appointments', requireAdmin, async (req, res) => {
  try {
    const { date, status, search } = req.query;
    const conditions = [];
    const params = [];

    if (date && date !== 'all') {
      if (date === 'upcoming') {
        conditions.push('appointment_date >= ?');
        params.push(getLocalDateString());
      } else if (isValidDateStr(date)) {
        conditions.push('appointment_date = ?');
        params.push(date);
      }
    }

    if (status && status !== 'all') {
      conditions.push('status = ?');
      params.push(status);
    }

    if (search && search.trim()) {
      conditions.push(
        '(LOWER(client_name) LIKE LOWER(?) OR LOWER(client_phone) LIKE LOWER(?) OR LOWER(booking_code) LIKE LOWER(?))'
      );
      const q = `%${search.trim()}%`;
      params.push(q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const appointments = await queryAll(
      `SELECT * FROM appointments
       ${whereClause}
       ORDER BY appointment_date ASC, appointment_time ASC`,
      params
    );

    const today = getLocalDateString();
    const todayStats = await queryOne(
      `SELECT
         COUNT(CASE WHEN status IN ('confirmed', 'completed') THEN 1 END) AS total_today,
         COUNT(CASE WHEN status = 'confirmed' THEN 1 END) AS pending_today,
         COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed_today,
         COALESCE(SUM(CASE WHEN status IN ('confirmed', 'completed') THEN price + products_total ELSE 0 END), 0) AS revenue_today
       FROM appointments
       WHERE appointment_date = ?`,
      [today]
    );

    const upcomingRow = await queryOne(
      `SELECT COUNT(*) AS count FROM appointments
       WHERE appointment_date >= ? AND status = 'confirmed'`,
      [today]
    );

    const pendingOrdersRow = await queryOne(
      `SELECT COUNT(*) AS count FROM product_orders WHERE status IN ('pending', 'ready')`
    );

    res.json({
      appointments,
      stats: {
        total_today: Number(todayStats?.total_today || 0),
        pending_today: Number(todayStats?.pending_today || 0),
        completed_today: Number(todayStats?.completed_today || 0),
        revenue_today: Number(todayStats?.revenue_today || 0),
        total_upcoming: Number(upcomingRow?.count || 0),
        pending_product_orders: Number(pendingOrdersRow?.count || 0),
        today,
      },
    });
  } catch (err) {
    console.error('Error listing appointments:', err);
    res.status(500).json({ error: 'No se pudieron cargar las citas.' });
  }
});

// Admin: Update appointment status
app.patch('/api/admin/appointments/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Estado inválido.' });
  }

  const existing = await queryOne('SELECT * FROM appointments WHERE id = ?', [Number(id)]);
  if (!existing) {
    return res.status(404).json({ error: 'Cita no encontrada.' });
  }

  try {
    await execute('UPDATE appointments SET status = ? WHERE id = ?', [status, Number(id)]);
    const updated = await queryOne('SELECT * FROM appointments WHERE id = ?', [Number(id)]);
    res.json({ appointment: updated });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return res.status(409).json({
        error: 'No se puede reactivar porque ese horario ya fue reservado por otro cliente.',
      });
    }
    res.status(500).json({ error: 'Error al actualizar la cita.' });
  }
});

// Admin: Block a 30-minute time slot
app.post('/api/admin/block-slot', requireAdmin, async (req, res) => {
  const { date, time, reason = 'Horario bloqueado por el barbero' } = req.body || {};
  if (!date || !time || !isValidDateStr(date)) {
    return res.status(400).json({ error: 'Fecha y horario requeridos.' });
  }

  const code = generateCode('BLK');
  try {
    await execute(
      `INSERT INTO appointments
        (booking_code, service_id, service_name, price, products_json, products_total, client_name, client_phone, notes, appointment_date, appointment_time, status)
       VALUES (?, NULL, 'Horario Bloqueado', 0, '[]', 0, 'Administrador', '-', ?, ?, ?, 'blocked')`,
      [code, reason.trim(), date, time]
    );

    const record = await queryOne('SELECT * FROM appointments WHERE booking_code = ?', [code]);
    res.status(201).json({ appointment: record });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return res.status(409).json({ error: 'Ese horario ya está ocupado o bloqueado.' });
    }
    res.status(500).json({ error: 'No se pudo bloquear el horario.' });
  }
});

// Admin: Delete an appointment or blocked slot
app.delete('/api/admin/appointments/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const info = await execute('DELETE FROM appointments WHERE id = ?', [Number(id)]);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Cita no encontrada.' });
  }
  res.json({ deleted: true });
});

// Admin: List pickup product orders
app.get('/api/admin/product-orders', requireAdmin, async (req, res) => {
  try {
    const orders = await queryAll(
      `SELECT * FROM product_orders ORDER BY pickup_date ASC, created_at DESC`
    );
    res.json({ orders });
  } catch (err) {
    console.error('Error listing product orders:', err);
    res.status(500).json({ error: 'No se pudieron cargar los pedidos.' });
  }
});

// Admin: Update product order status
app.patch('/api/admin/product-orders/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!['pending', 'ready', 'picked_up', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Estado inválido.' });
  }
  const existing = await queryOne('SELECT * FROM product_orders WHERE id = ?', [Number(id)]);
  if (!existing) {
    return res.status(404).json({ error: 'Pedido no encontrado.' });
  }
  await execute('UPDATE product_orders SET status = ? WHERE id = ?', [status, Number(id)]);
  const updated = await queryOne('SELECT * FROM product_orders WHERE id = ?', [Number(id)]);
  res.json({ order: updated });
});

// Admin: Delete product order
app.delete('/api/admin/product-orders/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const info = await execute('DELETE FROM product_orders WHERE id = ?', [Number(id)]);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Pedido no encontrado.' });
  }
  res.json({ deleted: true });
});

// Serve built frontend in production
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(
        `VazquezBarber API corriendo en http://localhost:${PORT} (DB: ${
          isPostgres ? 'PostgreSQL' : 'SQLite local'
        })`
      );
    });
  })
  .catch((err) => {
    console.error('Error initializing database:', err);
    process.exit(1);
  });
