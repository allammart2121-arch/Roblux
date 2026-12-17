const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');

const defaultProducts = [
  {
    id: 'gc-400',
    title: 'Gift Card Roblox 400 Robux',
    category: 'Gift Card',
    subcategory: 'Gift Card Roblox',
    robuxAmount: 400,
    price: 5.00,
    stock: 50,
    badge: 'Popular',
    rating: 5.0,
    imageUrl: '',
    description: 'Tarjeta de regalo oficial de Roblox canjeable por 400 Robux directamente en tu cuenta.',
    deliveryTime: 'Código Digital (1-5 min)',
    popular: true
  },
  {
    id: 'gc-800',
    title: 'Gift Card Roblox 800 Robux',
    category: 'Gift Card',
    subcategory: 'Gift Card Roblox',
    robuxAmount: 800,
    price: 10.00,
    stock: 50,
    badge: 'Más Vendida',
    rating: 5.0,
    imageUrl: '',
    description: 'Tarjeta de regalo oficial de Roblox canjeable por 800 Robux directamente en tu cuenta.',
    deliveryTime: 'Código Digital (1-5 min)',
    popular: true
  },
  {
    id: 'gc-2000',
    title: 'Gift Card Roblox 2,000 Robux',
    category: 'Gift Card',
    subcategory: 'Gift Card Roblox',
    robuxAmount: 2000,
    price: 25.00,
    stock: 30,
    badge: 'Mejor Valor',
    rating: 5.0,
    imageUrl: '',
    description: 'Tarjeta de regalo oficial de Roblox canjeable por 2,000 Robux directamente en tu cuenta.',
    deliveryTime: 'Código Digital (1-5 min)',
    popular: true
  },
  {
    id: 'gc-4500',
    title: 'Gift Card Roblox 4,500 Robux',
    category: 'Gift Card',
    subcategory: 'Gift Card Roblox',
    robuxAmount: 4500,
    price: 50.00,
    stock: 20,
    badge: 'VIP',
    rating: 5.0,
    imageUrl: '',
    description: 'Tarjeta de regalo oficial de Roblox canjeable por 4,500 Robux directamente en tu cuenta.',
    deliveryTime: 'Código Digital (1-5 min)',
    popular: false
  }
];

async function seedDatabase() {
  const currentProducts = db.getProducts();
  const settings = db.getSettings();

  // Only seed starter Gift Cards once if empty or migrating from legacy predefined robux-* items
  const isLegacyOnly = currentProducts && currentProducts.length > 0 && currentProducts.every(p => p.id && p.id.startsWith('robux-'));
  if ((!currentProducts || currentProducts.length === 0 || isLegacyOnly) && !settings.giftCardsInitialized) {
    console.log('Seeding initial Roblox Gift Cards catalog into database...');
    db.saveProducts(defaultProducts);
    db.updateSettings({ giftCardsInitialized: true });
  }

  // Seed default admin account if not existing
  const adminEmail = 'admin@recargaroblox.com';
  const existingAdmin = db.findUserByEmail(adminEmail);
  if (!existingAdmin) {
    console.log('Creating default administrator account (admin@recargaroblox.com)...');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('admin123', salt);
    
    const adminUser = {
      id: uuidv4(),
      username: 'AdminMaster',
      email: adminEmail,
      robloxUsername: 'AdminRobloxOfficial',
      passwordHash,
      walletBalance: 1000.00,
      role: 'admin',
      createdAt: new Date().toISOString()
    };

    db.createUser(adminUser);
  }
}

module.exports = { seedDatabase, defaultProducts };
