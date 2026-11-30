const path = require('path');
const Database = require('better-sqlite3');

const db = new Database(process.env.DB_FILE || path.join(__dirname, 'store.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price INTEGER NOT NULL,          -- price in rupees
  category TEXT NOT NULL,
  emoji TEXT NOT NULL,             -- used as the product "image"
  stock INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Processing',
  shipping_name TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  name TEXT NOT NULL,              -- snapshot at purchase time
  price INTEGER NOT NULL,          -- snapshot at purchase time
  quantity INTEGER NOT NULL
);
`);

// Seed sample products on first run
if (db.prepare('SELECT COUNT(*) AS n FROM products').get().n === 0) {
  const insert = db.prepare(
    'INSERT INTO products (name, description, price, category, emoji, stock) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const seed = [
    ['Wireless Headphones', 'Over-ear Bluetooth headphones with noise cancellation and 30-hour battery life.', 2999, 'Electronics', '🎧', 25],
    ['Smart Watch', 'Fitness tracker with heart-rate monitor, GPS and a bright AMOLED display.', 4499, 'Electronics', '⌚', 15],
    ['Mechanical Keyboard', 'Compact RGB mechanical keyboard with hot-swappable switches.', 3499, 'Electronics', '⌨️', 20],
    ['Portable Speaker', 'Waterproof Bluetooth speaker with deep bass and 12-hour playtime.', 1799, 'Electronics', '🔊', 30],
    ['Classic Denim Jacket', 'Timeless unisex denim jacket with a comfortable relaxed fit.', 1999, 'Fashion', '🧥', 18],
    ['Running Shoes', 'Lightweight breathable running shoes with cushioned soles.', 2599, 'Fashion', '👟', 22],
    ['Canvas Backpack', 'Durable 25L backpack with laptop sleeve and water-resistant lining.', 1299, 'Fashion', '🎒', 40],
    ['Sunglasses', 'UV400 polarized sunglasses with a lightweight metal frame.', 899, 'Fashion', '🕶️', 35],
    ['Ceramic Coffee Mug Set', 'Set of four handcrafted 300ml ceramic mugs, microwave and dishwasher safe.', 749, 'Home', '☕', 50],
    ['Desk Lamp', 'Adjustable LED desk lamp with three brightness levels and USB charging port.', 1099, 'Home', '💡', 28],
    ['Indoor Plant Pot', 'Minimal matte ceramic planter with drainage tray, ideal for succulents.', 499, 'Home', '🪴', 60],
    ['JavaScript: The Good Parts', 'A classic programming book for writing cleaner, more reliable JavaScript.', 599, 'Books', '📘', 45],
    ['Clean Code', 'A handbook of agile software craftsmanship for professional developers.', 849, 'Books', '📗', 32],
    ['Notebook Pack (3)', 'Three A5 dotted notebooks with 120 pages of thick, ink-friendly paper.', 349, 'Books', '📓', 70],
  ];
  const tx = db.transaction((rows) => rows.forEach((r) => insert.run(...r)));
  tx(seed);
}

module.exports = db;
