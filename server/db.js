import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import { hashPassword } from './auth.js';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'vazquezbarber.db');

// Load local .env when present (ignored on Render, where env vars are set in the dashboard)
try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch {
  // No local .env file - fall back to process environment / SQLite
}

export const isPostgres = Boolean(process.env.DATABASE_URL);

let sqliteDb = null;
let pgPool = null;

if (isPostgres) {
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
} else {
  sqliteDb = new DatabaseSync(DB_PATH);
  sqliteDb.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
}

function toPgSql(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

export async function queryAll(sql, params = []) {
  if (isPostgres) {
    const res = await pgPool.query(toPgSql(sql), params);
    return res.rows;
  }
  return sqliteDb.prepare(sql).all(...params);
}

export async function queryOne(sql, params = []) {
  if (isPostgres) {
    const res = await pgPool.query(toPgSql(sql), params);
    return res.rows[0] || null;
  }
  return sqliteDb.prepare(sql).get(...params) || null;
}

export async function execute(sql, params = []) {
  if (isPostgres) {
    const res = await pgPool.query(toPgSql(sql), params);
    return { changes: res.rowCount, rows: res.rows };
  }
  const info = sqliteDb.prepare(sql).run(...params);
  return { changes: info.changes, lastInsertRowid: info.lastInsertRowid };
}

export function isUniqueViolation(err) {
  return err?.code === '23505' || String(err?.message || '').includes('UNIQUE');
}

const INITIAL_SERVICES = [
  [
    'corte-clasico-fade',
    'Corte Clásico o Fade',
    'Corte personalizado con máquina y tijera, degradado limpio a tu gusto, perfilado con navaja y peinado con producto profesional.',
    250,
    30,
    'Esencial',
    1,
  ],
  [
    'arreglo-barba',
    'Diseño y Perfilado de Barba',
    'Delineado de precisión con navaja, ritual de toalla caliente con aceites esenciales y aplicación de bálsamo hidratante.',
    180,
    30,
    null,
    2,
  ],
  [
    'combo-corte-barba',
    'Combo Corte + Barba',
    'Nuestro servicio estrella: corte moderno o clásico combinado con diseño completo de barba y toalla caliente.',
    380,
    30,
    'Más Popular',
    3,
  ],
  [
    'servicio-vip-vazquez',
    'Experiencia VIP Vazquez',
    'Corte, perfilado de barba, mascarilla negra purificante, masaje capilar relajante y lavado con shampoo premium.',
    500,
    30,
    'VIP',
    4,
  ],
];

const INITIAL_PRODUCTS = [
  [
    'pomada-mate',
    'Pomada Mate Natural',
    'Fijación media-alta con acabado completamente mate y aroma sutil a madera de cedro.',
    220,
    'Cabello',
    'https://images.unsplash.com/photo-1626808642875-0aa545482dfb?auto=format&fit=crop&w=700&q=80',
    1,
  ],
  [
    'cera-brillo-clasico',
    'Cera de Brillo Clásico',
    'Fijación flexible con brillo elegante para peinados pulidos y pompadour. Se retira fácil con agua.',
    210,
    'Cabello',
    'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=700&q=80',
    2,
  ],
  [
    'aceite-barba-argan',
    'Aceite Nutritivo para Barba',
    'Fórmula ligera de argán y jojoba que suaviza, hidrata la piel y deja un aroma fresco.',
    260,
    'Barba',
    'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=700&q=80',
    3,
  ],
  [
    'balsamo-barba',
    'Bálsamo Moldeador de Barba',
    'Controla el vello rebelde con manteca de karité natural mientras da forma y volumen.',
    240,
    'Barba',
    'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=700&q=80',
    4,
  ],
  [
    'shampoo-menta',
    'Shampoo Energizante de Menta',
    'Limpieza profunda con extracto de menta fresca para fortalecer cabello y barba.',
    230,
    'Cuidado',
    'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=700&q=80',
    5,
  ],
  [
    'polvo-texturizador',
    'Polvo Texturizador Volumen',
    'Volumen instantáneo y textura ligera sin residuos para estilos modernos y despeinados.',
    250,
    'Cabello',
    'https://images.unsplash.com/photo-1585232351009-aa87416fca90?auto=format&fit=crop&w=700&q=80',
    6,
  ],
  [
    'locion-aftershave',
    'Loción Aftershave Calmante',
    'Alivia la piel después del afeitado, cierra poros y deja una fragancia clásica limpia.',
    195,
    'Afeitado',
    'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=700&q=80',
    7,
  ],
  [
    'cepillo-barba-jabali',
    'Cepillo de Cerdas de Jabalí',
    'Mango de madera natural con cerdas suaves para distribuir aceites y moldear tu barba.',
    280,
    'Accesorios',
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=700&q=80',
    8,
  ],
];

// [day (0 = Sunday), is_open, open_time, close_time]
const DEFAULT_HOURS = [
  [0, 1, '10:00', '15:00'],
  [1, 1, '09:00', '20:00'],
  [2, 1, '09:00', '20:00'],
  [3, 1, '09:00', '20:00'],
  [4, 1, '09:00', '20:00'],
  [5, 1, '09:00', '20:00'],
  [6, 1, '09:00', '20:00'],
];

export const SLOT_MINUTE_OPTIONS = [30, 45, 60];
const DEFAULT_SLOT_MINUTES = 30;

export async function initDb() {
  if (isPostgres) {
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS services (
        id SERIAL PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        price INTEGER NOT NULL,
        duration_minutes INTEGER NOT NULL DEFAULT 30,
        badge TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        price INTEGER NOT NULL,
        category TEXT NOT NULL,
        image_url TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        image_version INTEGER NOT NULL DEFAULT 1
      );

      ALTER TABLE products ADD COLUMN IF NOT EXISTS image_version INTEGER NOT NULL DEFAULT 1;

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS business_hours (
        day INTEGER PRIMARY KEY,
        is_open INTEGER NOT NULL DEFAULT 1,
        open_time TEXT NOT NULL,
        close_time TEXT NOT NULL,
        blocked_times_json TEXT NOT NULL DEFAULT '[]'
      );

      ALTER TABLE business_hours ADD COLUMN IF NOT EXISTS blocked_times_json TEXT NOT NULL DEFAULT '[]';

      CREATE TABLE IF NOT EXISTS closed_dates (
        closed_date TEXT PRIMARY KEY,
        reason TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS appointments (
        id SERIAL PRIMARY KEY,
        booking_code TEXT UNIQUE NOT NULL,
        service_id INTEGER REFERENCES services(id),
        service_name TEXT NOT NULL,
        price INTEGER NOT NULL DEFAULT 0,
        products_json TEXT NOT NULL DEFAULT '[]',
        products_total INTEGER NOT NULL DEFAULT 0,
        client_name TEXT NOT NULL,
        client_phone TEXT NOT NULL,
        notes TEXT DEFAULT '',
        appointment_date TEXT NOT NULL,
        appointment_time TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'completed', 'cancelled', 'blocked')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS products_json TEXT NOT NULL DEFAULT '[]';
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS products_total INTEGER NOT NULL DEFAULT 0;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_slot
        ON appointments (appointment_date, appointment_time)
        WHERE status != 'cancelled';

      CREATE TABLE IF NOT EXISTS product_orders (
        id SERIAL PRIMARY KEY,
        order_code TEXT UNIQUE NOT NULL,
        product_id INTEGER REFERENCES products(id),
        product_name TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        unit_price INTEGER NOT NULL,
        total_price INTEGER NOT NULL,
        pickup_date TEXT NOT NULL,
        client_name TEXT NOT NULL,
        client_phone TEXT NOT NULL,
        message TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready', 'picked_up', 'cancelled')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  } else {
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS services (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        price INTEGER NOT NULL,
        duration_minutes INTEGER NOT NULL DEFAULT 30,
        badge TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        price INTEGER NOT NULL,
        category TEXT NOT NULL,
        image_url TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        image_version INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS business_hours (
        day INTEGER PRIMARY KEY,
        is_open INTEGER NOT NULL DEFAULT 1,
        open_time TEXT NOT NULL,
        close_time TEXT NOT NULL,
        blocked_times_json TEXT NOT NULL DEFAULT '[]'
      );

      CREATE TABLE IF NOT EXISTS closed_dates (
        closed_date TEXT PRIMARY KEY,
        reason TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE TABLE IF NOT EXISTS appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_code TEXT UNIQUE NOT NULL,
        service_id INTEGER,
        service_name TEXT NOT NULL,
        price INTEGER NOT NULL DEFAULT 0,
        products_json TEXT NOT NULL DEFAULT '[]',
        products_total INTEGER NOT NULL DEFAULT 0,
        client_name TEXT NOT NULL,
        client_phone TEXT NOT NULL,
        notes TEXT DEFAULT '',
        appointment_date TEXT NOT NULL,
        appointment_time TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'completed', 'cancelled', 'blocked')),
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (service_id) REFERENCES services(id)
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_slot
        ON appointments (appointment_date, appointment_time)
        WHERE status != 'cancelled';

      CREATE TABLE IF NOT EXISTS product_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_code TEXT UNIQUE NOT NULL,
        product_id INTEGER,
        product_name TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        unit_price INTEGER NOT NULL,
        total_price INTEGER NOT NULL,
        pickup_date TEXT NOT NULL,
        client_name TEXT NOT NULL,
        client_phone TEXT NOT NULL,
        message TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready', 'picked_up', 'cancelled')),
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (product_id) REFERENCES products(id)
      );

      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );
    `);

    // Migrate existing SQLite appointments table if created before product add-ons
    const cols = sqliteDb.prepare('PRAGMA table_info(appointments)').all().map((c) => c.name);
    if (!cols.includes('products_json')) {
      sqliteDb.exec("ALTER TABLE appointments ADD COLUMN products_json TEXT NOT NULL DEFAULT '[]';");
    }
    if (!cols.includes('products_total')) {
      sqliteDb.exec('ALTER TABLE appointments ADD COLUMN products_total INTEGER NOT NULL DEFAULT 0;');
    }

    const productCols = sqliteDb.prepare('PRAGMA table_info(products)').all().map((c) => c.name);
    if (!productCols.includes('image_version')) {
      sqliteDb.exec('ALTER TABLE products ADD COLUMN image_version INTEGER NOT NULL DEFAULT 1;');
    }

    const hoursCols = sqliteDb.prepare('PRAGMA table_info(business_hours)').all().map((c) => c.name);
    if (!hoursCols.includes('blocked_times_json')) {
      sqliteDb.exec("ALTER TABLE business_hours ADD COLUMN blocked_times_json TEXT NOT NULL DEFAULT '[]';");
    }
  }

  // Seed 4 services
  const serviceRow = await queryOne('SELECT COUNT(*) AS count FROM services');
  if (Number(serviceRow?.count || 0) === 0) {
    for (const s of INITIAL_SERVICES) {
      await execute(
        `INSERT INTO services (slug, name, description, price, duration_minutes, badge, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        s
      );
    }
  }

  // Seed the starter products only once, so products the admin deletes never come back
  const seededFlag = await queryOne("SELECT value FROM settings WHERE key = 'products_seeded'");
  if (!seededFlag) {
    const productRow = await queryOne('SELECT COUNT(*) AS count FROM products');
    if (Number(productRow?.count || 0) === 0) {
      for (const p of INITIAL_PRODUCTS) {
        await execute(
          `INSERT INTO products (slug, name, description, price, category, image_url, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          p
        );
      }
    }
    await execute(
      "INSERT INTO settings (key, value) VALUES ('products_seeded', '1') ON CONFLICT (key) DO NOTHING"
    );
  }

  // Seed default weekly hours and slot interval
  const hoursRow = await queryOne('SELECT COUNT(*) AS count FROM business_hours');
  if (Number(hoursRow?.count || 0) === 0) {
    for (const h of DEFAULT_HOURS) {
      await execute(
        'INSERT INTO business_hours (day, is_open, open_time, close_time) VALUES (?, ?, ?, ?)',
        h
      );
    }
  }
  await execute(
    "INSERT INTO settings (key, value) VALUES ('slot_minutes', ?) ON CONFLICT (key) DO NOTHING",
    [String(DEFAULT_SLOT_MINUTES)]
  );

  // Seed default admin account
  const adminRow = await queryOne('SELECT COUNT(*) AS count FROM admins');
  if (Number(adminRow?.count || 0) === 0) {
    const defaultUser = process.env.ADMIN_USERNAME || 'admin';
    const defaultPass = process.env.ADMIN_PASSWORD || 'vazquez2026';
    await execute('INSERT INTO admins (username, password_hash) VALUES (?, ?)', [
      defaultUser,
      hashPassword(defaultPass),
    ]);
  }
}

export function timeToMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(total) {
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export async function getSlotMinutes() {
  const row = await queryOne("SELECT value FROM settings WHERE key = 'slot_minutes'");
  const value = Number(row?.value);
  return SLOT_MINUTE_OPTIONS.includes(value) ? value : DEFAULT_SLOT_MINUTES;
}

function parseBlockedTimes(jsonStr) {
  try {
    const arr = JSON.parse(jsonStr || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export async function getBusinessHours() {
  const rows = await queryAll(
    'SELECT day, is_open, open_time, close_time, blocked_times_json FROM business_hours ORDER BY day ASC'
  );
  return rows.map((r) => ({
    day: Number(r.day),
    is_open: Boolean(Number(r.is_open)),
    open_time: r.open_time,
    close_time: r.close_time,
    blocked_times: parseBlockedTimes(r.blocked_times_json),
  }));
}

export async function getScheduleForDate(dateStr) {
  const closedRow = await queryOne('SELECT reason FROM closed_dates WHERE closed_date = ?', [dateStr]);
  if (closedRow) {
    return { closed: true, reason: closedRow.reason || 'Cerrado', slots: [] };
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const dayOfWeek = new Date(year, month - 1, day).getDay();
  const hours = await queryOne(
    'SELECT is_open, open_time, close_time, blocked_times_json FROM business_hours WHERE day = ?',
    [dayOfWeek]
  );
  if (!hours || !Number(hours.is_open)) {
    return { closed: true, reason: 'Cerrado', slots: [] };
  }

  const interval = await getSlotMinutes();
  const end = timeToMinutes(hours.close_time);
  const blockedSet = new Set(parseBlockedTimes(hours.blocked_times_json));
  const slots = [];
  for (let t = timeToMinutes(hours.open_time); t + interval <= end; t += interval) {
    const timeStr = minutesToTime(t);
    if (!blockedSet.has(timeStr)) {
      slots.push(timeStr);
    }
  }
  return { closed: false, reason: null, slots };
}

export function generateCode(prefix = 'VB') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}
