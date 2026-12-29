const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const { sendAdminOrderNotification, getOrCreateVapidKeys, getLastPushStatus } = require('../utils/adminNotifier');

exports.getStats = async (req, res, next) => {
  try {
    const users = db.getAllUsers();
    const orders = db.getAllOrders();
    const transactions = db.getAllTransactions();
    const products = db.getProducts();

    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const totalDepositsApproved = transactions
      .filter(t => t.type === 'deposit' && t.status === 'approved')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const pendingDepositsCount = transactions
      .filter(t => t.type === 'deposit' && t.status === 'pending').length;

    const pendingOrdersCount = orders
      .filter(o => o.status === 'Pendiente' || o.status === 'Procesando').length;

    return res.json({
      success: true,
      stats: {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalDepositsApproved: Number(totalDepositsApproved.toFixed(2)),
        totalOrdersCount: orders.length,
        totalUsersCount: users.length,
        totalProductsCount: products.length,
        pendingDepositsCount,
        pendingOrdersCount
      },
      storage: db.getStorageInfo(),
      pushStatus: {
        subscribedCount: db.getPushSubscriptions().length,
        lastPush: getLastPushStatus()
      }
    });
  } catch (error) {
    next(error);
  }
};

// Platform Settings (Public & Admin)
exports.getSettings = async (req, res, next) => {
  try {
    const settings = db.getSettings();
    // Never expose private admin notification secrets on the public /api/settings route
    const isAdminRoute = req.originalUrl && req.originalUrl.startsWith('/api/admin');
    if (!isAdminRoute) {
      const {
        telegramBotToken,
        telegramChatId,
        ntfyTopic,
        vapidPrivateKey,
        vapidPublicKey,
        ...publicSettings
      } = settings;
      return res.json({ success: true, settings: publicSettings });
    }
    const { vapidPrivateKey, ...safeAdminSettings } = settings;
    return res.json({ success: true, settings: safeAdminSettings });
  } catch (error) {
    next(error);
  }
};

exports.getPushPublicKey = async (req, res, next) => {
  try {
    const { publicKey, created } = getOrCreateVapidKeys();
    if (created) {
      await db.flush();
    }
    const subs = db.getPushSubscriptions();
    return res.json({
      success: true,
      publicKey,
      subscribedCount: subs.length,
      lastPush: getLastPushStatus()
    });
  } catch (error) {
    next(error);
  }
};

exports.subscribeAdminPush = async (req, res, next) => {
  try {
    const { subscription } = req.body || {};
    if (!subscription || !subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
      return res.status(400).json({
        success: false,
        error: 'Suscripción push inválida.'
      });
    }

    db.savePushSubscription({
      ...subscription,
      userAgent: req.headers['user-agent'] || ''
    });
    await db.flush();

    return res.json({
      success: true,
      message: '✅ Dispositivo suscrito a notificaciones en 2do plano.',
      subscribedCount: db.getPushSubscriptions().length
    });
  } catch (error) {
    next(error);
  }
};

exports.unsubscribeAdminPush = async (req, res, next) => {
  try {
    const { endpoint } = req.body || {};
    if (endpoint) {
      db.removePushSubscription(endpoint);
      await db.flush();
    }
    return res.json({
      success: true,
      message: 'Suscripción eliminada.',
      subscribedCount: db.getPushSubscriptions().length
    });
  } catch (error) {
    next(error);
  }
};

exports.testAdminNotification = async (req, res, next) => {
  try {
    const currentSettings = db.getSettings();
    const overrideSettings = {
      ...currentSettings,
      ...(req.body || {}),
      adminNotificationsEnabled: true
    };

    const hasPushSubs = db.getPushSubscriptions().length > 0;
    const hasExternalChannel = Boolean(
      hasPushSubs ||
      String(overrideSettings.ntfyTopic || '').trim() ||
      (String(overrideSettings.telegramBotToken || '').trim() && String(overrideSettings.telegramChatId || '').trim())
    );

    if (!hasExternalChannel) {
      return res.status(400).json({
        success: false,
        error: 'Activa primero "Push en 2do Plano" (o configura ntfy/Telegram) para recibir la prueba.',
        subscribedCount: 0
      });
    }

    const sampleOrder = {
      id: 'ORD-PRUEBA',
      customerUsername: 'Cliente Prueba',
      items: [{ title: 'Gift Card 1.000 Robux', quantity: 1 }],
      totalAmountBs: 12000,
      paymentReference: '123456'
    };

    const result = await sendAdminOrderNotification(sampleOrder, overrideSettings);
    if (!result.sent) {
      return res.status(400).json({
        success: false,
        error: `No se pudo enviar la notificación de prueba (${result.errors.join(', ') || 'verifica los permisos'}).`,
        errors: result.errors,
        subscribedCount: result.subscribedCount
      });
    }

    return res.json({
      success: true,
      message: `✅ Notificación en 2do plano enviada por: ${result.channels.join(', ')}.`,
      channels: result.channels,
      errors: result.errors,
      subscribedCount: result.subscribedCount,
      lastPush: getLastPushStatus()
    });
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const newSettings = { ...req.body };

    if (newSettings.usdtRate !== undefined) {
      const parsedRate = parseFloat(newSettings.usdtRate);
      if (isNaN(parsedRate) || parsedRate <= 0) {
        return res.status(400).json({ success: false, error: 'La tasa del día debe ser un número mayor a 0.' });
      }
      newSettings.usdtRate = Number(parsedRate.toFixed(2));
    }

    if (newSettings.robuxUnitPrice !== undefined) {
      const parsedUnit = parseFloat(newSettings.robuxUnitPrice);
      if (isNaN(parsedUnit) || parsedUnit < 0) {
        return res.status(400).json({ success: false, error: 'El precio por Robux debe ser un número válido.' });
      }
      newSettings.robuxUnitPrice = Number(parsedUnit.toFixed(4));
    }

    if (newSettings.robuxExtraFee !== undefined) {
      const parsedFee = parseFloat(newSettings.robuxExtraFee);
      if (isNaN(parsedFee) || parsedFee < 0) {
        return res.status(400).json({ success: false, error: 'El recargo extra de Robux debe ser un número válido.' });
      }
      newSettings.robuxExtraFee = Number(parsedFee.toFixed(2));
    }

    const updated = db.updateSettings(newSettings);
    await db.flush();
    return res.json({
      success: true,
      message: '¡Configuración y Ajustes guardados exitosamente!',
      settings: updated
    });
  } catch (error) {
    next(error);
  }
};

// Users Management
exports.getUsers = async (req, res, next) => {
  try {
    const users = db.getAllUsers();
    return res.json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};

exports.adjustUserBalance = async (req, res, next) => {
  try {
    const { userId, newBalance, mode } = req.body; // mode: 'set' | 'add' | 'subtract'
    const user = db.findUserById(userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado.' });
    }

    const amountNum = parseFloat(newBalance);
    if (isNaN(amountNum)) {
      return res.status(400).json({ success: false, error: 'Monto inválido.' });
    }

    let updatedUser;
    if (mode === 'add') {
      updatedUser = db.updateUserBalance(userId, amountNum);
    } else if (mode === 'subtract') {
      updatedUser = db.updateUserBalance(userId, -amountNum);
    } else {
      updatedUser = db.setUserBalance(userId, amountNum);
    }

    // Record audit transaction
    db.createTransaction({
      id: uuidv4(),
      userId,
      type: 'deposit',
      amount: amountNum,
      paymentMethod: 'ADMIN_AJUSTE',
      status: 'approved',
      referenceCode: 'ADMIN-' + Math.floor(1000 + Math.random() * 9000),
      notes: `Ajuste manual de saldo por Administrador (${req.user.username})`,
      createdAt: new Date().toISOString()
    });

    return res.json({
      success: true,
      message: `Saldo de ${user.username} actualizado a $${updatedUser.walletBalance.toFixed(2)} USD`,
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

// Products & Catalog Management (CRUD)
exports.createProduct = async (req, res, next) => {
  try {
    const { title, category, subcategory, robuxAmount, usdValue, price, priceBs, stock, badge, imageUrl, description, deliveryTime } = req.body;

    const settings = db.getSettings();
    const rate = parseFloat(settings.usdtRate) || 792;
    const finalCategory = category ? category.trim() : 'Roblox';
    const isPlayStation = finalCategory.toLowerCase() === 'playstation';
    const parsedRobux = robuxAmount !== undefined && robuxAmount !== '' ? parseInt(robuxAmount, 10) : 0;
    const parsedUsdValue = usdValue !== undefined && usdValue !== '' ? parseFloat(usdValue) : 0;
    const parsedPriceBs = priceBs !== undefined && priceBs !== '' ? parseFloat(priceBs) : 0;
    const hasPriceBs = !isNaN(parsedPriceBs) && parsedPriceBs > 0;
    const parsedPrice = price !== undefined && price !== '' ? parseFloat(price) : (hasPriceBs ? parsedPriceBs / rate : NaN);

    const finalTitle = title && title.trim()
      ? title.trim()
      : isPlayStation
        ? (parsedUsdValue > 0 ? `PlayStation $${parsedUsdValue} USD` : '')
        : (parsedRobux > 0 ? `${parsedRobux.toLocaleString('es-VE')} Robux` : '');

    if (!finalTitle || (isNaN(parsedPrice) && !hasPriceBs)) {
      return res.status(400).json({ success: false, error: 'Completa los campos obligatorios: título y precio.' });
    }

    const finalPrice = !isNaN(parsedPrice) ? Number(parsedPrice.toFixed(2)) : Number((parsedPriceBs / rate).toFixed(2));
    const idPrefix = isPlayStation ? 'ps-' : (finalCategory === 'Roblox' ? 'rbx-' : 'gc-');

    const newProduct = {
      id: idPrefix + uuidv4().slice(0, 8),
      title: finalTitle,
      category: finalCategory,
      subcategory: subcategory
        ? subcategory.trim()
        : (isPlayStation ? 'Catálogo PlayStation' : 'Catálogo Robux'),
      robuxAmount: isPlayStation || isNaN(parsedRobux) ? 0 : Math.max(0, parsedRobux),
      usdValue: isPlayStation && !isNaN(parsedUsdValue) ? Math.max(0, parsedUsdValue) : 0,
      priceBs: hasPriceBs ? Number(parsedPriceBs.toFixed(2)) : 0,
      price: finalPrice,
      stock: stock !== undefined && stock !== '' ? Math.max(0, parseInt(stock, 10) || 0) : 99,
      badge: badge ? badge.trim() : '',
      rating: 5.0,
      imageUrl: imageUrl && imageUrl.trim() ? imageUrl.trim() : '',
      description: description && description.trim()
        ? description.trim()
        : (isPlayStation
            ? 'Entrega rápida y segura directo a tu cuenta PlayStation.'
            : 'Entrega rápida y segura mediante Plus directo a tu cuenta de Roblox.'),
      deliveryTime: deliveryTime && deliveryTime.trim()
        ? deliveryTime.trim()
        : (isPlayStation ? 'Directo a tu cuenta' : 'Mediante Plus • Directo a tu cuenta'),
      popular: false
    };

    db.addProduct(newProduct);
    await db.flush();

    return res.status(201).json({
      success: true,
      message: '¡Producto añadido exitosamente al catálogo!',
      product: newProduct
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = db.getProductById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Producto no encontrado.' });
    }

    const settings = db.getSettings();
    const rate = parseFloat(settings.usdtRate) || 792;
    const updates = { ...req.body };

    if (updates.priceBs !== undefined) {
      const parsedBs = parseFloat(updates.priceBs);
      if (isNaN(parsedBs) || parsedBs < 0) {
        return res.status(400).json({ success: false, error: 'Precio en Bs. inválido.' });
      }
      updates.priceBs = Number(parsedBs.toFixed(2));
      if (updates.priceBs > 0 && updates.price === undefined) {
        updates.price = Number((updates.priceBs / rate).toFixed(2));
      }
    }
    if (updates.price !== undefined) {
      const parsedPrice = parseFloat(updates.price);
      if (isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ success: false, error: 'Precio inválido.' });
      }
      updates.price = Number(parsedPrice.toFixed(2));
    }
    if (updates.stock !== undefined) {
      const parsedStock = parseInt(updates.stock, 10);
      updates.stock = isNaN(parsedStock) ? existing.stock : Math.max(0, parsedStock);
    }
    if (updates.robuxAmount !== undefined) {
      const parsedRobux = parseInt(updates.robuxAmount, 10);
      updates.robuxAmount = isNaN(parsedRobux) ? (existing.robuxAmount || 0) : Math.max(0, parsedRobux);
    }
    if (updates.usdValue !== undefined) {
      const parsedUsdVal = parseFloat(updates.usdValue);
      updates.usdValue = isNaN(parsedUsdVal) ? (existing.usdValue || 0) : Math.max(0, parsedUsdVal);
    }

    const updated = db.updateProduct(id, updates);
    await db.flush();

    return res.json({
      success: true,
      message: 'Catálogo actualizado correctamente.',
      product: updated
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = db.deleteProduct(id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Producto no encontrado.' });
    }
    await db.flush();

    return res.json({
      success: true,
      message: `Producto "${deleted.title}" eliminado del catálogo.`
    });
  } catch (error) {
    next(error);
  }
};

// Orders Control
exports.getAllOrders = async (req, res, next) => {
  try {
    // Strip heavy base64 images from order items to keep admin order loading fast
    const orders = db.getAllOrders().map(o => ({
      ...o,
      items: (o.items || []).map(({ imageUrl, ...rest }) => rest)
    }));
    return res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, giftCardCodes, deliveryNotes } = req.body; // status: 'Pendiente' | 'Procesando' | 'Entregado' | 'Cancelado'

    if (status && !['Pendiente', 'Procesando', 'Entregado', 'Cancelado'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Estado de orden inválido.' });
    }

    const extraFields = {};
    if (giftCardCodes !== undefined) {
      if (Array.isArray(giftCardCodes)) {
        extraFields.giftCardCodes = giftCardCodes
          .map(c => String(c || '').trim())
          .filter(Boolean);
      } else if (typeof giftCardCodes === 'string') {
        extraFields.giftCardCodes = giftCardCodes
          .split(/\r?\n|,/)
          .map(c => c.trim())
          .filter(Boolean);
      }
    }
    if (deliveryNotes !== undefined) {
      extraFields.deliveryNotes = String(deliveryNotes || '').trim();
    }
    if (status === 'Entregado') {
      extraFields.deliveredAt = new Date().toISOString();
    }

    const updatedOrder = db.updateOrderStatus(id, status, extraFields);
    if (!updatedOrder) {
      return res.status(404).json({ success: false, error: 'Orden no encontrada.' });
    }
    await db.flush();

    return res.json({
      success: true,
      message: extraFields.giftCardCodes && extraFields.giftCardCodes.length > 0
        ? `Código(s) Gift Card guardados y orden ${id} actualizada a "${updatedOrder.status}".`
        : `Estado de la orden ${id} cambiado a "${updatedOrder.status}".`,
      order: updatedOrder
    });
  } catch (error) {
    next(error);
  }
};

// Transactions & Deposit Review
exports.getAllTransactions = async (req, res, next) => {
  try {
    const transactions = db.getAllTransactions();
    return res.json({ success: true, count: transactions.length, transactions });
  } catch (error) {
    next(error);
  }
};

exports.reviewDeposit = async (req, res, next) => {
  try {
    const { transactionId, status, notes } = req.body; // status: 'approved' | 'rejected'
    const tx = db.getTransactionById(transactionId);
    
    if (!tx) {
      return res.status(404).json({ success: false, error: 'Transacción no encontrada.' });
    }

    if (tx.status !== 'pending') {
      return res.status(400).json({ success: false, error: `Esta recarga ya fue procesada anteriormente con estado: ${tx.status.toUpperCase()}` });
    }

    if (status === 'approved') {
      db.updateTransactionStatus(transactionId, 'approved', notes || 'Aprobado manualmente por Administrador');
      db.updateUserBalance(tx.userId, tx.amount);
      return res.json({
        success: true,
        message: `Depósito ${tx.referenceCode} APROBADO. Se han acreditado $${tx.amount.toFixed(2)} al usuario.`
      });
    } else {
      db.updateTransactionStatus(transactionId, 'rejected', notes || 'Rechazado por Administrador');
      return res.json({
        success: true,
        message: `Depósito ${tx.referenceCode} RECHAZADO.`
      });
    }
  } catch (error) {
    next(error);
  }
};
