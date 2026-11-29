import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type OrderStatus = 'pendiente' | 'confirmado' | 'preparado' | 'enviado' | 'entregado';

interface OrderItem {
  name: string;
  qty: number;
  price: number;
}

interface OrderRecord {
  id: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  itemCount: number;
  total: number;
  paymentMethod: string;
  status: OrderStatus;
  createdAtLabel: string;
  items: OrderItem[];
}

interface StoredCredential {
  username: string;
  salt: string;
  hash: Buffer;
}

interface AuthedRequest extends Request {
  adminUser?: string;
}

const VALID_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'pendiente',
  'confirmado',
  'preparado',
  'enviado',
  'entregado',
]);

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const ENV_ADMIN_USERNAME = process.env.ADMIN_USERNAME?.trim() || '';
const ENV_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const ENV_CONFIGURED = ENV_ADMIN_USERNAME.length > 0 && ENV_ADMIN_PASSWORD.length > 0;

function hashPassword(password: string, saltHex: string): Buffer {
  return crypto.scryptSync(password, saltHex, 64);
}

function createStoredCredential(username: string, password: string): StoredCredential {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    username,
    salt,
    hash: hashPassword(password, salt),
  };
}

let activeAdminCredential: StoredCredential | null = ENV_CONFIGURED
  ? createStoredCredential(ENV_ADMIN_USERNAME, ENV_ADMIN_PASSWORD)
  : null;

function safeEqualText(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyPassword(password: string, cred: StoredCredential): boolean {
  const candidateHash = hashPassword(password, cred.salt);
  return crypto.timingSafeEqual(candidateHash, cred.hash);
}

function signAdminToken(username: string): string {
  const payload = {
    sub: username,
    role: 'admin',
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifyAdminToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const bufSig = Buffer.from(sigB64, 'utf8');
  const bufExpected = Buffer.from(expectedSig, 'utf8');
  if (bufSig.length !== bufExpected.length || !crypto.timingSafeEqual(bufSig, bufExpected)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (
      parsed.role !== 'admin' ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed.sub;
  } catch {
    return null;
  }
}

function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Acceso no autorizado. Inicia sesión como administrador.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const username = verifyAdminToken(token);
  if (!username) {
    res.status(401).json({ error: 'Sesión expirada o token inválido.' });
    return;
  }
  req.adminUser = username;
  next();
}

// Simple per-IP rate limiter for auth endpoints
const authAttempts = new Map<string, { count: number; resetAt: number }>();
function checkAuthRateLimit(req: Request, res: Response): boolean {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 20) {
    res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos antes de reintentar.' });
    return false;
  }
  entry.count += 1;
  return true;
}

// Server-side orders store (never exposed to unauthenticated clients)
let orderSeq = 9843;
const ordersStore: OrderRecord[] = [
  {
    id: 'ORD-9842',
    customerName: 'Salón Bella Vista (Dra. Morales)',
    phone: '+57 310 452 8890',
    city: 'Bogotá, Cundinamarca',
    address: 'Calle 93 # 14-20, Local 104',
    itemCount: 13,
    total: 580000,
    paymentMethod: 'Pago confirmado (PSE)',
    status: 'confirmado',
    createdAtLabel: '10:42 AM',
    items: [
      { name: 'Tratamiento Capilar Reparador Intensivo Plex Pro', qty: 6, price: 38500 },
      { name: 'Lámpara UV/LED Dual Pro 48W Sensor Táctil', qty: 4, price: 64500 },
      { name: 'Shampoo Clarificante Anti-Residuos 1L', qty: 3, price: 32000 },
    ],
  },
  {
    id: 'ORD-9841',
    customerName: 'Spa & Estética Lumina Norte',
    phone: '+57 315 789 3312',
    city: 'Medellín, Antioquia',
    address: 'Av. El Poblado Cra 43A # 5-15',
    itemCount: 18,
    total: 1290000,
    paymentMethod: 'Transferencia Bancolombia',
    status: 'preparado',
    createdAtLabel: '09:15 AM',
    items: [
      { name: 'Mascarilla Nutritive Masquintense 500ml', qty: 10, price: 38900 },
      { name: 'Kit Profesional GelColor + Top Coat', qty: 8, price: 54200 },
    ],
  },
  {
    id: 'ORD-9840',
    customerName: 'Studio Glow Nails & Art',
    phone: '+57 301 924 1105',
    city: 'Cali, Valle del Cauca',
    address: 'Av. 6N # 24-40, Piso 2',
    itemCount: 9,
    total: 340000,
    paymentMethod: 'Contraentrega B2B',
    status: 'enviado',
    createdAtLabel: 'Ayer',
    items: [
      { name: 'Lámpara UV/LED Dual Pro 48W Sensor Táctil', qty: 4, price: 64500 },
      { name: 'ProSpa Sérum Protector Manos 112ml', qty: 5, price: 16800 },
    ],
  },
];

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/admin/status', (_req, res) => {
    res.json({
      requiresSetup: !ENV_CONFIGURED && activeAdminCredential === null,
      envConfigured: ENV_CONFIGURED,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (!checkAuthRateLimit(req, res)) return;
    if (ENV_CONFIGURED || activeAdminCredential !== null) {
      res.status(409).json({
        error: 'El acceso administrador ya está configurado. Inicia sesión con tus credenciales.',
      });
      return;
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (rawUsername.length < 3 || rawUsername.length > 50) {
      res.status(400).json({ error: 'El usuario debe tener entre 3 y 50 caracteres.' });
      return;
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }

    activeAdminCredential = createStoredCredential(rawUsername, rawPassword);
    const token = signAdminToken(activeAdminCredential.username);
    res.status(201).json({
      token,
      username: activeAdminCredential.username,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!checkAuthRateLimit(req, res)) return;

    if (!activeAdminCredential) {
      res.status(409).json({
        error: 'Aún no se ha configurado el usuario administrador inicial.',
        requiresSetup: true,
      });
      return;
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawUsername || !rawPassword) {
      res.status(400).json({ error: 'Ingresa tu usuario y contraseña.' });
      return;
    }

    const userMatch = safeEqualText(rawUsername, activeAdminCredential.username);
    const passMatch = verifyPassword(rawPassword, activeAdminCredential);

    if (!userMatch || !passMatch) {
      res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
      return;
    }

    const token = signAdminToken(activeAdminCredential.username);
    res.json({
      token,
      username: activeAdminCredential.username,
    });
  });

  app.get('/api/admin/me', requireAdminAuth, (req: AuthedRequest, res) => {
    res.json({ username: req.adminUser });
  });

  app.get('/api/orders', requireAdminAuth, (_req, res) => {
    res.json({ orders: ordersStore });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body as {
      customerName?: unknown;
      phone?: unknown;
      city?: unknown;
      address?: unknown;
      paymentMethod?: unknown;
      couponCode?: unknown;
      items?: unknown;
    };

    const customerName =
      typeof body?.customerName === 'string' ? body.customerName.trim().slice(0, 120) : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
    const city = typeof body?.city === 'string' ? body.city.trim().slice(0, 100) : '';
    const address = typeof body?.address === 'string' ? body.address.trim().slice(0, 180) : '';
    const paymentMethod =
      typeof body?.paymentMethod === 'string' ? body.paymentMethod.trim().slice(0, 80) : '';
    const couponCode =
      typeof body?.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : null;

    if (!customerName || !phone || !city || !address || !paymentMethod) {
      res.status(400).json({ error: 'Faltan datos obligatorios de entrega o método de pago.' });
      return;
    }

    if (!Array.isArray(body?.items) || body.items.length === 0 || body.items.length > 100) {
      res.status(400).json({ error: 'El pedido debe contener al menos un producto válido.' });
      return;
    }

    const cleanItems: OrderItem[] = [];
    for (const raw of body.items) {
      if (!raw || typeof raw !== 'object') {
        res.status(400).json({ error: 'Formato de producto inválido en el pedido.' });
        return;
      }
      const itemObj = raw as { name?: unknown; qty?: unknown; price?: unknown };
      const name = typeof itemObj.name === 'string' ? itemObj.name.trim().slice(0, 140) : '';
      const qty = typeof itemObj.qty === 'number' ? Math.floor(itemObj.qty) : 0;
      const price = typeof itemObj.price === 'number' ? Math.round(itemObj.price) : 0;

      if (!name || !Number.isFinite(qty) || qty < 1 || qty > 500 || !Number.isFinite(price) || price <= 0) {
        res.status(400).json({ error: 'Cantidad o precio inválido en un artículo del pedido.' });
        return;
      }
      cleanItems.push({ name, qty, price });
    }

    const subtotal = cleanItems.reduce((acc, item) => acc + item.price * item.qty, 0);
    const itemCount = cleanItems.reduce((acc, item) => acc + item.qty, 0);
    const hasCoupon = couponCode === 'LUMINA15PRO' || couponCode === 'VIPB2B';
    const hasDiscount = subtotal >= 120000 || hasCoupon;
    const discountVal = hasDiscount ? Math.round(subtotal * 0.15) : 0;
    const total = subtotal - discountVal;

    const now = new Date();
    const timeLabel = now.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newOrder: OrderRecord = {
      id: `ORD-${orderSeq++}`,
      customerName,
      phone,
      city,
      address,
      itemCount,
      total,
      paymentMethod,
      status: 'pendiente',
      createdAtLabel: `Hoy ${timeLabel}`,
      items: cleanItems,
    };

    ordersStore.unshift(newOrder);
    res.status(201).json({ order: newOrder });
  });

  app.patch('/api/orders/:id', requireAdminAuth, (req, res) => {
    const orderId = String(req.params.id || '').trim();
    const status = req.body?.status as OrderStatus;

    if (!VALID_STATUSES.has(status)) {
      res.status(400).json({ error: 'Estado de pedido inválido.' });
      return;
    }

    const target = ordersStore.find((o) => o.id === orderId);
    if (!target) {
      res.status(404).json({ error: 'Pedido no encontrado.' });
      return;
    }

    target.status = status;
    res.json({ order: target });
  });

  // Vite dev middleware vs production dist static serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Centro Cosmeticos server listening on http://0.0.0.0:${port}`);
  });
}

createApp();
