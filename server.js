const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');

const app = express();

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || require('crypto').randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
}));
app.use(express.static(path.join(__dirname, 'public')));

// Turns the "steps" text from the database into a proper list
function formatProduct(p) {
  return {
    ...p,
    steps: p.making_steps ? p.making_steps.split('|') : []
  };
}

// ---------- Products ----------
app.get('/api/products', (req, res) => {
  const products = db.prepare('SELECT * FROM products ORDER BY id').all();
  res.json(products.map(formatProduct));
});

app.get('/api/products/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(formatProduct(product));
});
// ---------- Craft map ----------
const indiaMapData = require('@svg-maps/india');
const INDIA = indiaMapData.default || indiaMapData;

app.get('/api/map', (req, res) => {
  res.json({ viewBox: INDIA.viewBox, locations: INDIA.locations });
});
// ---------- Login and registration ----------
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in first' });
  }
  next();
}

app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Please fill in all fields' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const hash = bcrypt.hashSync(password, 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name.trim(), email.trim().toLowerCase(), hash);
    req.session.userId = Number(result.lastInsertRowid);
    res.json({ message: 'Registered' });
  } catch (err) {
    res.status(400).json({ error: 'That email is already registered' });
  }
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get((email || '').trim().toLowerCase());

  if (!user || !bcrypt.compareSync(password || '', user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  req.session.userId = user.id;
  res.json({ message: 'Logged in' });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ message: 'Logged out' }));
});

app.get('/api/me', (req, res) => {
  if (!req.session.userId) {
    return res.json({ user: null });
  }
  const user = db
    .prepare('SELECT id, name, email FROM users WHERE id = ?')
    .get(req.session.userId);
  res.json({ user: user || null });
});

// ---------- Orders ----------
const PAYMENT_METHODS = ['UPI', 'Debit Card', 'Credit Card', 'Netbanking', 'Cash on Delivery'];

app.post('/api/orders', requireLogin, (req, res) => {
    const { items, address, paymentMethod, upiApp } = req.body;

  if (!Array.isArray(items) || items.length === 0 || !address || !address.trim()) {
    return res.status(400).json({ error: 'Your cart and a delivery address are required' });
  }
  
  const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm'];
  const methodLabel = (paymentMethod === 'UPI' && UPI_APPS.includes(upiApp))
    ? `UPI (${upiApp})`
    : paymentMethod;

  // DEMO payment: nothing is charged, and card, UPI or bank details never reach the server
  const isCod = paymentMethod === 'Cash on Delivery';
  const paymentStatus = isCod ? 'Pay on delivery' : 'Paid';
  const paymentRef = isCod
    ? null
    : 'TT' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

  try {
    db.exec('BEGIN');

    let total = 0;
    const lines = [];

    for (const item of items) {
      const qty = parseInt(item.quantity, 10);
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.id);

      if (!product || !(qty > 0)) {
        throw new Error('Something in your cart is not valid');
      }
      if (product.stock < qty) {
        throw new Error(`Not enough stock for ${product.name}`);
      }

      total += product.price * qty;
      lines.push({ product, qty });
    }

    const orderResult = db
      .prepare('INSERT INTO orders (user_id, total, address, payment_method, payment_status, payment_ref) VALUES (?, ?, ?, ?, ?, ?)')
      .run(req.session.userId, total, address.trim(), methodLabel, paymentStatus, paymentRef);
    const orderId = Number(orderResult.lastInsertRowid);

    for (const { product, qty } of lines) {
      db.prepare('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)')
        .run(orderId, product.id, qty, product.price);
      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?')
        .run(qty, product.id);
    }

    db.exec('COMMIT');
    res.json({ orderId, total, paymentStatus, paymentRef });
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch (e) {}
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/orders', requireLogin, (req, res) => {
  const orders = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
    .all(req.session.userId);

  const itemStmt = db.prepare(`
    SELECT oi.quantity, oi.price, p.name
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = ?
  `);

  res.json(orders.map(o => ({ ...o, items: itemStmt.all(o.id) })));
});
// ---------- Admin orders (only for users marked as admin in the database) ----------
function requireAdmin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in first' });
  }
  const user = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(req.session.userId);
  if (!user || !user.is_admin) {
    return res.status(403).json({ error: 'Admin access only' });
  }
  next();
}

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, u.name AS customer_name, u.email AS customer_email
    FROM orders o
    JOIN users u ON u.id = o.user_id
    ORDER BY o.id DESC
  `).all();

  const itemStmt = db.prepare(`
    SELECT oi.quantity, oi.price, p.name
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = ?
  `);

  res.json(orders.map(o => ({ ...o, items: itemStmt.all(o.id) })));
});
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`TerraTales is running at http://localhost:${PORT}`);
});