const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const config = require('../config/config');

class LocalDB {
  constructor() {
    this.dbPath = config.DB_PATH;
    this.dirPath = path.dirname(this.dbPath);
    this.pool = null;
    this.usePostgres = false;
    this._pgWriteChain = Promise.resolve();
    this.data = {
      users: [],
      products: [],
      orders: [],
      transactions: [],
      pushSubscriptions: [],
      settings: {
        usdtRate: 792.00,
        robuxUnitPrice: 0.01,
        robuxExtraFee: 0.60,
        giftCardsCatalogActive: true,
        comingSoonMode: true,
        pagoMovilBank: 'MERCANTIL ( 0105)',
        pagoMovilPhone: '04128952564',
        pagoMovilId: '36145039',
        usdtWalletAddress: 'TYu8x9KP2mN4vLqW1zRsA6bC8dE9fG0hJ',
        pagoMovilActive: true,
        cardActive: false,
        cryptoActive: false,
        supportPhone: '+58 4128952564',
        bannerNotice: 'Gift Cards digitales con código canjeable. Paga directo desde el carrito por Pago Móvil.',
        adminNotificationsEnabled: true,
        ntfyTopic: '',
        telegramBotToken: '',
        telegramChatId: ''
      }
    };
    this.initLocalFile();
  }

  initLocalFile() {
    try {
      if (!fs.existsSync(this.dirPath)) {
        fs.mkdirSync(this.dirPath, { recursive: true });
      }

      if (fs.existsSync(this.dbPath)) {
        const fileContent = fs.readFileSync(this.dbPath, 'utf8');
        if (fileContent.trim()) {
          const parsed = JSON.parse(fileContent);
          this.data = {
            ...this.data,
            ...parsed,
            pushSubscriptions: Array.isArray(parsed.pushSubscriptions) ? parsed.pushSubscriptions : [],
            settings: { ...this.data.settings, ...(parsed.settings || {}) }
          };
        } else {
          this.saveLocalFile();
        }
      } else {
        this.saveLocalFile();
      }
    } catch (error) {
      console.error('Error initializing local database file:', error);
    }
  }

  async initAsync() {
    const databaseUrl = (process.env.DATABASE_URL || '').trim();
    if (!databaseUrl) {
      console.log('ℹ️ DATABASE_URL no configurada — usando almacenamiento local (db.json).');
      return;
    }

    try {
      const needsSsl = !databaseUrl.includes('localhost') && !databaseUrl.includes('127.0.0.1');
      this.pool = new Pool({
        connectionString: databaseUrl,
        ssl: needsSsl ? { rejectUnauthorized: false } : false,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000
      });

      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS robuxshop_store (
          store_key TEXT PRIMARY KEY,
          store_value JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      const res = await this.pool.query(
        'SELECT store_value FROM robuxshop_store WHERE store_key = $1',
        ['main_db']
      );

      this.usePostgres = true;

      if (res.rows.length > 0 && res.rows[0].store_value) {
        const remote = res.rows[0].store_value;
        this.data = {
          ...this.data,
          ...remote,
          users: Array.isArray(remote.users) ? remote.users : [],
          products: Array.isArray(remote.products) ? remote.products : [],
          orders: Array.isArray(remote.orders) ? remote.orders : [],
          transactions: Array.isArray(remote.transactions) ? remote.transactions : [],
          pushSubscriptions: Array.isArray(remote.pushSubscriptions) ? remote.pushSubscriptions : [],
          settings: { ...this.data.settings, ...(remote.settings || {}) }
        };
        this.saveLocalFile();
        console.log(
          `✅ Base de datos PostgreSQL conectada (${this.data.users.length} usuarios, ${this.data.orders.length} pedidos, ${this.data.products.length} productos).`
        );
      } else {
        await this.persistToPostgresNow();
        console.log('✅ Base de datos PostgreSQL inicializada con el catálogo actual.');
      }
    } catch (error) {
      console.error('❌ Error conectando a PostgreSQL, usando db.json local como respaldo:', error.message);
      this.usePostgres = false;
      if (this.pool) {
        this.pool.end().catch(() => {});
        this.pool = null;
      }
    }
  }

  getStorageInfo() {
    return {
      mode: this.usePostgres ? 'postgres' : 'local_file',
      persistent: this.usePostgres
    };
  }

  saveLocalFile() {
    try {
      fs.writeFileSync(this.dbPath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (error) {
      console.error('Error saving local database file:', error);
    }
  }

  async persistToPostgresNow() {
    if (!this.usePostgres || !this.pool) return;
    const snapshot = JSON.stringify(this.data);
    await this.pool.query(
      `INSERT INTO robuxshop_store (store_key, store_value, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (store_key)
       DO UPDATE SET store_value = EXCLUDED.store_value, updated_at = NOW()`,
      ['main_db', snapshot]
    );
  }

  save() {
    this.saveLocalFile();
    if (this.usePostgres && this.pool) {
      const snapshot = JSON.stringify(this.data);
      this._pgWriteChain = this._pgWriteChain
        .then(async () => {
          try {
            await this.pool.query(
              `INSERT INTO robuxshop_store (store_key, store_value, updated_at)
               VALUES ($1, $2::jsonb, NOW())
               ON CONFLICT (store_key)
               DO UPDATE SET store_value = EXCLUDED.store_value, updated_at = NOW()`,
              ['main_db', snapshot]
            );
          } catch (firstErr) {
            // Retry once on transient connection reset
            await this.pool.query(
              `INSERT INTO robuxshop_store (store_key, store_value, updated_at)
               VALUES ($1, $2::jsonb, NOW())
               ON CONFLICT (store_key)
               DO UPDATE SET store_value = EXCLUDED.store_value, updated_at = NOW()`,
              ['main_db', snapshot]
            );
          }
        })
        .catch((error) => {
          console.error('Error syncing write to PostgreSQL:', error.message);
        });
    }
  }

  async flush() {
    if (this.usePostgres && this.pool) {
      await this._pgWriteChain;
    }
  }

  // Settings
  getSettings() {
    return this.data.settings || {};
  }

  updateSettings(newSettings) {
    this.data.settings = { ...this.data.settings, ...newSettings };
    this.save();
    return this.data.settings;
  }

  // Users (newest first)
  getAllUsers() {
    return [...this.data.users]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .map(({ passwordHash, ...safeUser }) => safeUser);
  }

  findUserByEmail(email) {
    if (!email) return null;
    const normalized = String(email).trim().toLowerCase();
    return this.data.users.find(u => u.email && u.email.trim().toLowerCase() === normalized);
  }

  findUserByWhatsApp(whatsapp) {
    if (!whatsapp) return null;
    const trimmed = String(whatsapp).trim();
    // Only perform fuzzy digit matching when input looks like a phone number
    const looksLikePhone = /^[\d\s+\-().]+$/.test(trimmed);
    const cleanSearch = trimmed.replace(/\D/g, '');
    const searchCore = cleanSearch.replace(/^0+/, '');

    return this.data.users.find(u => {
      if (!u.whatsapp) return false;
      if (u.whatsapp.trim().toLowerCase() === trimmed.toLowerCase()) return true;
      if (!looksLikePhone || !cleanSearch) return false;

      const cleanUser = String(u.whatsapp).replace(/\D/g, '');
      const userCore = cleanUser.replace(/^0+/, '');

      if (cleanUser && cleanUser === cleanSearch) return true;
      if (userCore && searchCore && userCore === searchCore) return true;

      if (userCore.length >= 10 && searchCore.length >= 10) {
        if (userCore.endsWith(searchCore) || searchCore.endsWith(userCore)) {
          return true;
        }
      }
      return false;
    });
  }

  findUserByIdentifier(identifier) {
    if (!identifier) return null;
    const trimmed = String(identifier).trim();

    // 1. Exact username first (avoids usernames containing digits colliding with phones)
    const byUsername = this.findUserByUsername(trimmed);
    if (byUsername) return byUsername;

    // 2. Exact email
    const byEmail = this.findUserByEmail(trimmed);
    if (byEmail) return byEmail;

    // 3. WhatsApp / phone number
    const byWhatsApp = this.findUserByWhatsApp(trimmed);
    if (byWhatsApp) return byWhatsApp;

    return null;
  }

  findUserById(id) {
    return this.data.users.find(u => u.id === id);
  }

  findUserByUsername(username) {
    if (!username) return null;
    const normalized = String(username).trim().toLowerCase();
    return this.data.users.find(u => u.username && u.username.trim().toLowerCase() === normalized);
  }

  createUser(user) {
    if (!user.role) user.role = 'user';
    this.data.users.unshift(user);
    this.save();
    return user;
  }

  updateUser(id, updates) {
    const index = this.data.users.findIndex(u => u.id === id);
    if (index !== -1) {
      this.data.users[index] = { ...this.data.users[index], ...updates };
      this.save();
      return this.data.users[index];
    }
    return null;
  }

  updateUserBalance(id, deltaAmount) {
    const user = this.findUserById(id);
    if (!user) return null;
    const currentBalance = parseFloat(user.walletBalance || 0);
    const newBalance = Math.max(0, currentBalance + parseFloat(deltaAmount));
    return this.updateUser(id, { walletBalance: Number(newBalance.toFixed(2)) });
  }

  setUserBalance(id, exactBalance) {
    const user = this.findUserById(id);
    if (!user) return null;
    return this.updateUser(id, { walletBalance: Number(Math.max(0, exactBalance).toFixed(2)) });
  }

  // Products
  getProducts() {
    return this.data.products;
  }

  getProductById(id) {
    return this.data.products.find(p => p.id === id);
  }

  saveProducts(productsList) {
    this.data.products = productsList;
    this.save();
  }

  addProduct(product) {
    this.data.products.unshift(product);
    this.save();
    return product;
  }

  updateProduct(id, updates) {
    const index = this.data.products.findIndex(p => p.id === id);
    if (index !== -1) {
      this.data.products[index] = { ...this.data.products[index], ...updates };
      this.save();
      return this.data.products[index];
    }
    return null;
  }

  deleteProduct(id) {
    const index = this.data.products.findIndex(p => p.id === id);
    if (index !== -1) {
      const deleted = this.data.products.splice(index, 1);
      this.save();
      return deleted[0];
    }
    return null;
  }

  updateProductStock(id, quantityToDeduct) {
    const product = this.getProductById(id);
    if (product) {
      product.stock = Math.max(0, product.stock - quantityToDeduct);
      this.save();
      return product;
    }
    return null;
  }

  // Orders (newest first)
  createOrder(order) {
    this.data.orders.unshift(order);
    this.save();
    return order;
  }

  getOrdersByUserId(userId) {
    return this.data.orders
      .filter(o => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }

  getAllOrders() {
    return [...this.data.orders].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }

  updateOrderStatus(orderId, status, extraFields = {}) {
    const order = this.data.orders.find(o => o.id === orderId);
    if (order) {
      if (status) order.status = status;
      Object.assign(order, extraFields);
      order.updatedAt = new Date().toISOString();
      this.save();
      return order;
    }
    return null;
  }

  // Transactions
  createTransaction(tx) {
    this.data.transactions.unshift(tx);
    this.save();
    return tx;
  }

  getTransactionById(id) {
    return this.data.transactions.find(t => t.id === id);
  }

  getAllTransactions() {
    return this.data.transactions;
  }

  updateTransactionStatus(id, status, notes = '') {
    const tx = this.getTransactionById(id);
    if (tx) {
      tx.status = status;
      if (notes) tx.notes = notes;
      tx.updatedAt = new Date().toISOString();
      this.save();
      return tx;
    }
    return null;
  }

  getTransactionsByUserId(userId) {
    return this.data.transactions.filter(t => t.userId === userId);
  }

  // Web Push Subscriptions (Admin background notifications)
  getPushSubscriptions() {
    if (!Array.isArray(this.data.pushSubscriptions)) {
      this.data.pushSubscriptions = [];
    }
    return this.data.pushSubscriptions;
  }

  savePushSubscription(subscription) {
    if (!subscription || !subscription.endpoint) return null;
    const list = this.getPushSubscriptions();
    const existingIdx = list.findIndex(s => s.endpoint === subscription.endpoint);
    const record = {
      endpoint: subscription.endpoint,
      expirationTime: subscription.expirationTime || null,
      keys: subscription.keys || {},
      userAgent: subscription.userAgent || '',
      updatedAt: new Date().toISOString()
    };
    if (existingIdx !== -1) {
      list[existingIdx] = record;
    } else {
      list.push(record);
    }
    this.save();
    return record;
  }

  removePushSubscription(endpoint) {
    if (!endpoint) return false;
    const list = this.getPushSubscriptions();
    const next = list.filter(s => s.endpoint !== endpoint);
    if (next.length !== list.length) {
      this.data.pushSubscriptions = next;
      this.save();
      return true;
    }
    return false;
  }
}

const db = new LocalDB();
module.exports = db;
