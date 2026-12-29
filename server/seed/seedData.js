const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');

const DEFAULT_RATE = 792;

const robloxCatalogEntries = [
  { id: 'rbx-50', robuxAmount: 50, priceBs: 750, badge: '' },
  { id: 'rbx-100', robuxAmount: 100, priceBs: 1350, badge: '' },
  { id: 'rbx-300', robuxAmount: 300, priceBs: 3800, badge: '' },
  { id: 'rbx-360', robuxAmount: 360, priceBs: 4200, badge: '' },
  { id: 'rbx-500', robuxAmount: 500, priceBs: 6000, badge: '' },
  { id: 'rbx-555', robuxAmount: 555, priceBs: 6450, badge: '' },
  { id: 'rbx-800', robuxAmount: 800, priceBs: 11200, badge: '' },
  { id: 'rbx-1000', robuxAmount: 1000, priceBs: 12000, badge: 'Más vendido', popular: true },
  { id: 'rbx-2000', robuxAmount: 2000, priceBs: 23700, badge: '' },
  { id: 'rbx-2500', robuxAmount: 2500, priceBs: 29500, badge: '' },
  { id: 'rbx-3000', robuxAmount: 3000, priceBs: 35500, badge: '' },
  { id: 'rbx-4500', robuxAmount: 4500, priceBs: 59500, badge: '' },
  { id: 'rbx-5250', robuxAmount: 5250, priceBs: 59000, badge: '' },
  { id: 'rbx-10000', robuxAmount: 10000, priceBs: 116000, badge: '' },
  { id: 'rbx-11000', robuxAmount: 11000, priceBs: 117750, badge: '' }
];

function formatThousands(num) {
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

const defaultRobloxProducts = robloxCatalogEntries.map(item => ({
  id: item.id,
  title: `Gift Card ${formatThousands(item.robuxAmount)} Robux`,
  category: 'Roblox',
  subcategory: 'Gift Card Roblox',
  robuxAmount: item.robuxAmount,
  usdValue: 0,
  priceBs: item.priceBs,
  price: Number((item.priceBs / DEFAULT_RATE).toFixed(2)),
  stock: 99,
  badge: item.badge,
  rating: 5.0,
  imageUrl: '',
  description: 'Tarjeta de regalo digital (Gift Card) con código canjeable por Robux.',
  deliveryTime: 'Código Digital Gift Card',
  popular: Boolean(item.popular)
}));

const defaultProducts = [...defaultRobloxProducts];

async function seedDatabase() {
  const currentProducts = db.getProducts();
  const settings = db.getSettings();

  // Seed or migrate starter catalog to Roblox Gift Cards only
  const isLegacyStarter =
    !currentProducts ||
    currentProducts.length === 0 ||
    currentProducts.every(p => p.id && (p.id.startsWith('robux-') || p.id.startsWith('gc-')));

  if (!settings.catalogV2Initialized) {
    if (isLegacyStarter) {
      console.log('Seeding Roblox Gift Cards catalog into database...');
      db.saveProducts(defaultProducts);
    } else {
      const cleaned = currentProducts.filter(
        p => !(p.id && p.id.startsWith('ps-')) && !(p.category && p.category.toLowerCase() === 'playstation')
      );
      const existingIds = new Set(cleaned.map(p => p.id));
      const missingDefaults = defaultProducts.filter(p => !existingIds.has(p.id));
      db.saveProducts([...cleaned, ...missingDefaults]);
    }
    db.updateSettings({
      giftCardsInitialized: true,
      catalogV2Initialized: true,
      robuxCatalogV3Initialized: true,
      giftCardV4Initialized: true,
      rbx360Added: true,
      psRemovedV1: true,
      comingSoonMode: true,
      comingSoonV1Initialized: true
    });
    await db.flush();
  } else if (!settings.giftCardV4Initialized) {
    console.log('Updating Roblox catalog to Gift Cards format...');
    const customProducts = currentProducts.filter(
      p => !(p.id && (p.id.startsWith('rbx-') || p.id.startsWith('ps-'))) &&
           !(p.category && p.category.toLowerCase() === 'playstation')
    );
    db.saveProducts([...defaultProducts, ...customProducts]);
    db.updateSettings({
      robuxCatalogV3Initialized: true,
      giftCardV4Initialized: true,
      rbx360Added: true,
      psRemovedV1: true,
      comingSoonMode: true,
      comingSoonV1Initialized: true
    });
    await db.flush();
  } else {
    let changed = false;
    let nextList = [...currentProducts];

    if (!settings.rbx360Added) {
      const has360 = nextList.some(p => p.id === 'rbx-360');
      if (!has360) {
        const rbx360 = defaultRobloxProducts.find(p => p.id === 'rbx-360');
        if (rbx360) {
          const idx300 = nextList.findIndex(p => p.id === 'rbx-300');
          if (idx300 !== -1) {
            nextList.splice(idx300 + 1, 0, rbx360);
          } else {
            nextList.unshift(rbx360);
          }
          changed = true;
        }
      }
      db.updateSettings({ rbx360Added: true });
      changed = true;
    }

    if (!settings.psRemovedV1) {
      const withoutPs = nextList.filter(
        p => !(p.id && p.id.startsWith('ps-')) && !(p.category && p.category.toLowerCase() === 'playstation')
      );
      if (withoutPs.length !== nextList.length) {
        nextList = withoutPs;
      }
      db.updateSettings({ psRemovedV1: true });
      changed = true;
    }

    if (!settings.comingSoonV1Initialized) {
      db.updateSettings({ comingSoonMode: true, comingSoonV1Initialized: true });
      changed = true;
    }

    if (changed) {
      db.saveProducts(nextList);
      await db.flush();
    }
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

module.exports = { seedDatabase, defaultProducts, defaultRobloxProducts };
