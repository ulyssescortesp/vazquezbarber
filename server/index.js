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
  getScheduleForDate,
  getSlotMinutes,
  getBusinessHours,
  timeToMinutes,
  SLOT_MINUTE_OPTIONS,
} from './db.js';
import { createToken, requireAdmin, verifyPassword, hashPassword } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_IMAGE_CHARS = 2_500_000;

app.use(cors());
// Product photos are sent as compressed base64, so allow larger JSON bodies
app.use(express.json({ limit: '3mb' }));

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidDateStr(str) {
  return typeof str === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(str);
}

async function getPublicSchedule() {
  const [slotMinutes, hours, closed] = await Promise.all([
    getSlotMinutes(),
    getBusinessHours(),
    queryAll(
      'SELECT closed_date, reason FROM closed_dates WHERE closed_date >= ? ORDER BY closed_date ASC',
      [getLocalDateString()]
    ),
  ]);
  return {
    slot_minutes: slotMinutes,
    hours,
    closed_dates: closed.map((c) => ({ date: c.closed_date, reason: c.reason || '' })),
  };
}

// Stored data-URL images are served from their own cacheable endpoint to keep /api/products small
async function listProducts() {
  const rows = await queryAll(
    `SELECT id, slug, name, description, price, category, sort_order, image_version,
       CASE WHEN image_url LIKE 'data:%' THEN '' ELSE image_url END AS image_url,
       CASE WHEN image_url LIKE 'data:%' THEN 1 ELSE 0 END AS has_data_image
     FROM products ORDER BY sort_order ASC, id ASC`
  );
  return rows.map(({ has_data_image, ...p }) => ({
    ...p,
    image_url: Number(has_data_image)
      ? `/api/products/${p.id}/image?v=${p.image_version}`
      : p.image_url,
  }));
}

function validateImage(image) {
  const value = String(image).trim();
  if (value.startsWith('data:image/')) {
    if (value.length > MAX_IMAGE_CHARS) {
      return 'La imagen es demasiado grande. Usa una foto más pequeña.';
    }
    if (!/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)) {
      return 'Formato de imagen no válido. Usa JPG, PNG o WEBP.';
    }
    return null;
  }
  if (/^https?:\/\/\S+$/i.test(value) && value.length <= 2000) {
    return null;
  }
  return 'Sube una foto o pega un enlace de imagen que empiece con https://';
}

function parseProductInput(body, { requireImage }) {
  const name = String(body?.name || '').trim();
  const description = String(body?.description || '').trim();
  const category = String(body?.category || '').trim();
  const price = Number(body?.price);

  if (!name || name.length > 80) {
    return { error: 'El nombre es obligatorio (máximo 80 caracteres).' };
  }
  if (!description || description.length > 400) {
    return { error: 'La descripción es obligatoria (máximo 400 caracteres).' };
  }
  if (!category || category.length > 40) {
    return { error: 'La categoría es obligatoria (máximo 40 caracteres).' };
  }
  if (!Number.isInteger(price) || price < 0 || price > 100000) {
    return { error: 'El precio debe ser un número entero en pesos.' };
  }

  let image;
  if (body?.image) {
    const imageError = validateImage(body.image);
    if (imageError) return { error: imageError };
    image = String(body.image).trim();
  } else if (requireImage) {
    return { error: 'Agrega una imagen del producto.' };
  }

  return { value: { name, description, category, price, image } };
}

function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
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

// Public: List shop products
app.get('/api/products', async (req, res) => {
  try {
    res.json({ products: await listProducts() });
  } catch (err) {
    console.error('Error loading products:', err);
    res.status(500).json({ error: 'No se pudieron cargar los productos.' });
  }
});

// Public: Product photo uploaded by the admin
app.get('/api/products/:id/image', async (req, res) => {
  try {
    const row = await queryOne('SELECT image_url FROM products WHERE id = ?', [Number(req.params.id)]);
    if (!row?.image_url) return res.status(404).end();
    const match = /^data:(image\/[a-z+]+);base64,(.+)$/s.exec(row.image_url);
    if (!match) return res.redirect(row.image_url);
    res.set('Content-Type', match[1]);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(Buffer.from(match[2], 'base64'));
  } catch (err) {
    console.error('Error loading product image:', err);
    res.status(500).end();
  }
});

// Public: Weekly hours, slot interval and upcoming closed days
app.get('/api/schedule', async (req, res) => {
  try {
    res.json(await getPublicSchedule());
  } catch (err) {
    console.error('Error loading schedule:', err);
    res.status(500).json({ error: 'No se pudo cargar el horario.' });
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

  if (pickupDate < getLocalDateString()) {
    return res.status(400).json({ error: 'Elige un día de recolección a partir de hoy.' });
  }

  const pickupSchedule = await getScheduleForDate(pickupDate);
  if (pickupSchedule.closed) {
    return res.status(400).json({
      error: 'La barbería está cerrada ese día. Elige otro día para recoger tu producto.',
    });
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

// Public: Get available slots for a specific date
app.get('/api/slots', async (req, res) => {
  try {
    const dateStr = req.query.date || getLocalDateString();
    if (!isValidDateStr(dateStr)) {
      return res.status(400).json({ error: 'Formato de fecha inválido. Usa YYYY-MM-DD.' });
    }

    const schedule = await getScheduleForDate(dateStr);
    if (schedule.closed) {
      return res.json({ date: dateStr, closed: true, reason: schedule.reason, slots: [] });
    }

    const allSlots = schedule.slots;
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

    res.json({ date: dateStr, closed: false, reason: null, slots });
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

  const daySchedule = await getScheduleForDate(date);
  if (daySchedule.closed) {
    return res.status(400).json({ error: 'La barbería está cerrada ese día. Elige otra fecha.' });
  }
  if (!daySchedule.slots.includes(time)) {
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

// Admin: Save weekly hours and slot interval
app.put('/api/admin/schedule', requireAdmin, async (req, res) => {
  try {
    const { hours, slot_minutes: slotMinutesInput } = req.body || {};
    const interval = Number(slotMinutesInput);
    if (!SLOT_MINUTE_OPTIONS.includes(interval)) {
      return res.status(400).json({ error: 'Frecuencia de citas inválida.' });
    }
    if (!Array.isArray(hours) || hours.length !== 7) {
      return res.status(400).json({ error: 'Debes enviar el horario de los 7 días.' });
    }

    const seen = new Set();
    for (const h of hours) {
      const day = Number(h?.day);
      if (!Number.isInteger(day) || day < 0 || day > 6 || seen.has(day)) {
        return res.status(400).json({ error: 'Horario inválido.' });
      }
      seen.add(day);
      if (!TIME_RE.test(h.open_time || '') || !TIME_RE.test(h.close_time || '')) {
        return res.status(400).json({ error: `Revisa las horas del ${DAY_NAMES[day]}.` });
      }
      if (h.is_open && timeToMinutes(h.close_time) - timeToMinutes(h.open_time) < interval) {
        return res.status(400).json({
          error: `El ${DAY_NAMES[day]} la hora de cierre debe ser al menos ${interval} minutos después de la apertura.`,
        });
      }
    }

    for (const h of hours) {
      const rawBlocked = Array.isArray(h.blocked_times) ? h.blocked_times : [];
      const blockedTimes = [...new Set(rawBlocked.filter((t) => TIME_RE.test(t || '')))].sort();
      await execute(
        `INSERT INTO business_hours (day, is_open, open_time, close_time, blocked_times_json) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (day) DO UPDATE SET
           is_open = excluded.is_open,
           open_time = excluded.open_time,
           close_time = excluded.close_time,
           blocked_times_json = excluded.blocked_times_json`,
        [Number(h.day), h.is_open ? 1 : 0, h.open_time, h.close_time, JSON.stringify(blockedTimes)]
      );
    }
    await execute(
      `INSERT INTO settings (key, value) VALUES ('slot_minutes', ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
      [String(interval)]
    );

    res.json(await getPublicSchedule());
  } catch (err) {
    console.error('Error saving schedule:', err);
    res.status(500).json({ error: 'No se pudo guardar el horario.' });
  }
});

// Admin: Close a whole day (no bookings allowed)
app.post('/api/admin/closed-dates', requireAdmin, async (req, res) => {
  try {
    const { date, reason = '' } = req.body || {};
    if (!isValidDateStr(date)) {
      return res.status(400).json({ error: 'Selecciona una fecha válida.' });
    }
    if (date < getLocalDateString()) {
      return res.status(400).json({ error: 'No puedes cerrar un día que ya pasó.' });
    }

    await execute(
      `INSERT INTO closed_dates (closed_date, reason) VALUES (?, ?)
       ON CONFLICT (closed_date) DO UPDATE SET reason = excluded.reason`,
      [date, String(reason).trim().slice(0, 120)]
    );
    const existing = await queryOne(
      "SELECT COUNT(*) AS count FROM appointments WHERE appointment_date = ? AND status = 'confirmed'",
      [date]
    );

    res.status(201).json({
      ...(await getPublicSchedule()),
      existing_appointments: Number(existing?.count || 0),
    });
  } catch (err) {
    console.error('Error closing date:', err);
    res.status(500).json({ error: 'No se pudo cerrar el día.' });
  }
});

// Admin: Reopen a closed day
app.delete('/api/admin/closed-dates/:date', requireAdmin, async (req, res) => {
  try {
    await execute('DELETE FROM closed_dates WHERE closed_date = ?', [req.params.date]);
    res.json(await getPublicSchedule());
  } catch (err) {
    console.error('Error reopening date:', err);
    res.status(500).json({ error: 'No se pudo reabrir el día.' });
  }
});

// Admin: Create a shop product
app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const parsed = parseProductInput(req.body, { requireImage: true });
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const { name, description, category, price, image } = parsed.value;

  try {
    const slug = `${slugify(name) || 'producto'}-${generateCode('P').slice(2).toLowerCase()}`;
    const maxRow = await queryOne('SELECT COALESCE(MAX(sort_order), 0) AS max FROM products');
    await execute(
      `INSERT INTO products (slug, name, description, price, category, image_url, sort_order, image_version)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [slug, name, description, price, category, image, Number(maxRow?.max || 0) + 1]
    );
    const created = await queryOne('SELECT id FROM products WHERE slug = ?', [slug]);
    res.status(201).json({ id: created?.id });
  } catch (err) {
    console.error('Error creating product:', err);
    res.status(500).json({ error: 'No se pudo guardar el producto.' });
  }
});

// Admin: Update a shop product (image is optional; omitted keeps the current one)
app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const parsed = parseProductInput(req.body, { requireImage: false });
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const { name, description, category, price, image } = parsed.value;

  try {
    const info = image
      ? await execute(
          `UPDATE products SET name = ?, description = ?, price = ?, category = ?, image_url = ?,
             image_version = image_version + 1
           WHERE id = ?`,
          [name, description, price, category, image, id]
        )
      : await execute(
          'UPDATE products SET name = ?, description = ?, price = ?, category = ? WHERE id = ?',
          [name, description, price, category, id]
        );
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }
    res.json({ id });
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ error: 'No se pudo actualizar el producto.' });
  }
});

// Admin: Delete a shop product (past orders keep their product name)
app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  try {
    await execute('UPDATE product_orders SET product_id = NULL WHERE product_id = ?', [id]);
    const info = await execute('DELETE FROM products WHERE id = ?', [id]);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }
    res.json({ deleted: true });
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({ error: 'No se pudo eliminar el producto.' });
  }
});

// Admin: Block a single time slot
app.post('/api/admin/block-slot', requireAdmin, async (req, res) => {
  const { date, time, reason = 'Horario bloqueado por el barbero' } = req.body || {};
  if (!isValidDateStr(date) || !TIME_RE.test(time || '')) {
    return res.status(400).json({ error: 'Fecha y horario requeridos.' });
  }

  const code = generateCode('BLK');
  try {
    await execute(
      `INSERT INTO appointments
        (booking_code, service_id, service_name, price, products_json, products_total, client_name, client_phone, notes, appointment_date, appointment_time, status)
       VALUES (?, NULL, 'Horario Bloqueado', 0, '[]', 0, 'Administrador', '-', ?, ?, ?, 'blocked')`,
      [code, String(reason).trim(), date, time]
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
