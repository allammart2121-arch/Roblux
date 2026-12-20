const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const { sendAdminOrderNotification } = require('../utils/adminNotifier');

exports.createOrder = async (req, res, next) => {
  try {
    const { items, paymentMethod = 'pago_movil', paymentReference, paymentDetails } = req.body;
    const userId = req.user.id;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'El carrito de compras está vacío.' });
    }

    const currentUser = db.findUserById(userId);
    if (!currentUser) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado.' });
    }

    const cleanReference = String(paymentReference || paymentDetails?.reference || '').trim();
    if (!cleanReference) {
      return res.status(400).json({
        success: false,
        error: 'Ingresa el número de referencia de tu Pago Móvil para confirmar el pedido.'
      });
    }

    let calculatedTotal = 0;
    let calculatedTotalBs = 0;
    const orderItems = [];
    const settings = db.getSettings();
    const currentRate = parseFloat(settings.usdtRate) || 792;

    // Verify inventory stock & compute exact Bs total
    for (const item of items) {
      const product = db.getProductById(item.productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          error: `El producto ID "${item.productId}" ya no existe en el catálogo.`
        });
      }

      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      if (product.stock < qty) {
        return res.status(400).json({
          success: false,
          error: `Stock insuficiente para "${product.title}". Stock disponible: ${product.stock}`
        });
      }

      const hasFixedBs = product.priceBs && parseFloat(product.priceBs) > 0;
      const unitBs = hasFixedBs ? parseFloat(product.priceBs) : Number((product.price * currentRate).toFixed(2));
      const unitUsd = hasFixedBs ? Number((unitBs / currentRate).toFixed(4)) : product.price;

      const itemTotal = unitUsd * qty;
      const itemTotalBs = unitBs * qty;
      calculatedTotal += itemTotal;
      calculatedTotalBs += itemTotalBs;

      orderItems.push({
        productId: product.id,
        title: product.title,
        category: product.category,
        robuxAmount: product.robuxAmount || 0,
        usdValue: product.usdValue || 0,
        price: Number(unitUsd.toFixed(2)),
        priceBs: Number(unitBs.toFixed(2)),
        quantity: qty,
        itemTotal: Number(itemTotal.toFixed(2)),
        itemTotalBs: Number(itemTotalBs.toFixed(2)),
        imageUrl: product.imageUrl,
        deliveryTime: product.deliveryTime || 'Código Digital Gift Card'
      });
    }

    calculatedTotal = Number(calculatedTotal.toFixed(2));
    calculatedTotalBs = Number(calculatedTotalBs.toFixed(2));

    // Deduct inventory stock for each item
    for (const orderItem of orderItems) {
      db.updateProductStock(orderItem.productId, orderItem.quantity);
    }

    const orderId = 'ORD-' + Math.floor(100000 + Math.random() * 900000);

    const order = {
      id: orderId,
      userId,
      customerUsername: currentUser.username,
      customerContact: currentUser.whatsapp || currentUser.email || currentUser.username,
      items: orderItems,
      totalAmount: calculatedTotal,
      totalAmountBs: calculatedTotalBs,
      paymentMethod: paymentMethod || 'pago_movil',
      paymentReference: cleanReference,
      paymentDetails: {
        bank: settings.pagoMovilBank || 'MERCANTIL ( 0105)',
        phone: settings.pagoMovilPhone || '04128952564',
        id: settings.pagoMovilId || '36145039',
        reference: cleanReference
      },
      giftCardCodes: [],
      status: 'Pendiente',
      createdAt: new Date().toISOString()
    };

    db.createOrder(order);

    // Record order transaction for admin audit
    const tx = {
      id: uuidv4(),
      userId,
      type: 'purchase',
      amount: calculatedTotal,
      amountBs: calculatedTotalBs,
      paymentMethod: 'pago_movil',
      paymentDetails: {
        reference: cleanReference,
        orderId
      },
      status: 'pending',
      referenceCode: orderId,
      notes: `Compra Gift Card por Pago Móvil (Ref: ${cleanReference})`,
      createdAt: new Date().toISOString()
    };

    db.createTransaction(tx);

    // Fire-and-forget admin push alert (never blocks customer checkout)
    sendAdminOrderNotification(order, settings).catch(err => {
      console.error('Admin notification error:', err.message);
    });

    return res.status(201).json({
      success: true,
      message: '¡Pago Móvil registrado! Tu factura fue generada y el código Gift Card aparecerá aquí al verificarse el pago.',
      order
    });

  } catch (error) {
    next(error);
  }
};

exports.getUserOrders = async (req, res, next) => {
  try {
    const orders = db.getOrdersByUserId(req.user.id);
    return res.json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    next(error);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const orders = db.getOrdersByUserId(req.user.id);
    const order = orders.find(o => o.id === id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Orden no encontrada.' });
    }

    return res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};
