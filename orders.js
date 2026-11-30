const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

// POST /api/orders  { items: [{ productId, quantity }], shippingName, shippingAddress }
// Prices and stock are always read from the database, never trusted from the client.
router.post('/', requireAuth, (req, res) => {
  const { items, shippingName, shippingAddress } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty' });
  }
  if (!shippingName || !String(shippingName).trim() || !shippingAddress || !String(shippingAddress).trim()) {
    return res.status(400).json({ error: 'Shipping name and address are required' });
  }

  // Merge duplicate product ids and validate quantities
  const wanted = new Map();
  for (const it of items) {
    const productId = Number(it.productId);
    const quantity = Number(it.quantity);
    if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return res.status(400).json({ error: 'Invalid item in cart' });
    }
    wanted.set(productId, (wanted.get(productId) || 0) + quantity);
  }

  const createOrder = db.transaction(() => {
    const getProduct = db.prepare('SELECT * FROM products WHERE id = ?');
    const lines = [];
    let total = 0;

    for (const [productId, quantity] of wanted) {
      const product = getProduct.get(productId);
      if (!product) throw httpError(400, 'A product in your cart no longer exists');
      if (product.stock < quantity) {
        throw httpError(400, `Only ${product.stock} left in stock for "${product.name}"`);
      }
      lines.push({ product, quantity });
      total += product.price * quantity;
    }

    const orderId = db
      .prepare('INSERT INTO orders (user_id, total, shipping_name, shipping_address) VALUES (?, ?, ?, ?)')
      .run(req.user.id, total, String(shippingName).trim(), String(shippingAddress).trim()).lastInsertRowid;

    const insertItem = db.prepare(
      'INSERT INTO order_items (order_id, product_id, name, price, quantity) VALUES (?, ?, ?, ?, ?)'
    );
    const reduceStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
    for (const { product, quantity } of lines) {
      insertItem.run(orderId, product.id, product.name, product.price, quantity);
      reduceStock.run(quantity, product.id);
    }
    return { orderId, total };
  });

  try {
    const { orderId, total } = createOrder();
    res.status(201).json({ orderId: Number(orderId), total, status: 'Processing' });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    throw e;
  }
});

function loadOrders(userId, orderId) {
  const orders = orderId
    ? db.prepare('SELECT * FROM orders WHERE user_id = ? AND id = ?').all(userId, orderId)
    : db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(userId);
  const getItems = db.prepare('SELECT product_id, name, price, quantity FROM order_items WHERE order_id = ?');
  return orders.map((o) => ({ ...o, items: getItems.all(o.id) }));
}

router.get('/', requireAuth, (req, res) => {
  res.json({ orders: loadOrders(req.user.id) });
});

router.get('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(404).json({ error: 'Order not found' });
  const [order] = loadOrders(req.user.id, id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json({ order });
});

module.exports = router;
