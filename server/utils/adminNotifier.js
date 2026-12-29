const webpush = require('web-push');
const db = require('../models/db');

let lastPushStatus = null;

function getLastPushStatus() {
  return lastPushStatus;
}

function formatBs(value) {
  const num = Number(value) || 0;
  const rounded = Number(num.toFixed(2));
  const abs = Math.abs(rounded);
  const hasDecimals = !Number.isInteger(abs);
  const fixedStr = hasDecimals ? abs.toFixed(2) : String(Math.round(abs));
  const [intPart, decPart] = fixedStr.split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decPart !== undefined ? `${withDots},${decPart} Bs` : `${withDots} Bs`;
}

function getOrCreateVapidKeys() {
  const envPublic = process.env.VAPID_PUBLIC_KEY;
  const envPrivate = process.env.VAPID_PRIVATE_KEY;
  if (envPublic && envPrivate) {
    webpush.setVapidDetails('mailto:admin@recargaroblox.com', envPublic, envPrivate);
    return { publicKey: envPublic, privateKey: envPrivate, created: false };
  }

  const settings = db.getSettings();
  if (settings.vapidPublicKey && settings.vapidPrivateKey) {
    webpush.setVapidDetails(
      'mailto:admin@recargaroblox.com',
      settings.vapidPublicKey,
      settings.vapidPrivateKey
    );
    return {
      publicKey: settings.vapidPublicKey,
      privateKey: settings.vapidPrivateKey,
      created: false
    };
  }

  const generated = webpush.generateVAPIDKeys();
  db.updateSettings({
    vapidPublicKey: generated.publicKey,
    vapidPrivateKey: generated.privateKey
  });
  webpush.setVapidDetails('mailto:admin@recargaroblox.com', generated.publicKey, generated.privateKey);
  return { ...generated, created: true };
}

async function sendWebPushToAdmins(payloadObj) {
  const subscriptions = db.getPushSubscriptions();
  if (!subscriptions.length) {
    return { sentCount: 0, totalCount: 0, errors: [] };
  }

  const vapid = getOrCreateVapidKeys();
  if (vapid.created) {
    await db.flush().catch(() => {});
  }

  const payloadStr = JSON.stringify(payloadObj);
  let sentCount = 0;
  let removedAny = false;
  const errors = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            expirationTime: sub.expirationTime || null,
            keys: sub.keys
          },
          payloadStr,
          { TTL: 3600, urgency: 'high' }
        );
        sentCount += 1;
      } catch (err) {
        if (err && (err.statusCode === 404 || err.statusCode === 410)) {
          db.removePushSubscription(sub.endpoint);
          removedAny = true;
        }
        const detail = err?.body ? ` - ${String(err.body).slice(0, 120)}` : '';
        errors.push(`webpush(${err?.statusCode || 'err'}): ${err?.message || 'failed'}${detail}`);
      }
    })
  );

  if (removedAny) {
    await db.flush().catch(() => {});
  }

  return { sentCount, totalCount: subscriptions.length, errors };
}

async function sendAdminOrderNotification(order, settingsOverride = null) {
  const settings = settingsOverride || db.getSettings() || {};
  if (settings.adminNotificationsEnabled === false) {
    return { sent: false, channels: [], errors: ['Notificaciones desactivadas en ajustes.'] };
  }

  const itemsSummary = (order.items || [])
    .map(i => `${i.title} (x${i.quantity})`)
    .join(', ');
  const totalBsFormatted = formatBs(order.totalAmountBs || 0);
  const ref = order.paymentReference || order.paymentDetails?.reference || 'N/A';
  const customer = order.customerUsername || 'Cliente';

  const title = `🔔 Nueva compra en ROBUX SHOP (${order.id})`;
  // HTTP headers (like ntfy Title) MUST be ISO-8859-1 / ASCII safe (no 4-byte emoji)
  const asciiHeaderTitle = `Nueva compra en ROBUX SHOP (${order.id})`;
  const shortBody = `${customer} • ${itemsSummary} • ${totalBsFormatted} • Ref: ${ref}`;
  const fullMessage =
    `Factura: ${order.id}\n` +
    `Cliente: ${customer}\n` +
    `Gift Card(s): ${itemsSummary}\n` +
    `Monto: ${totalBsFormatted}\n` +
    `Ref. Pago Móvil: ${ref}\n` +
    `Abre el Panel Admin para verificar el pago y colocar el PIN.`;

  const channels = [];
  const errors = [];

  // 1. Background Web Push (2do plano) to all subscribed admin devices
  try {
    const pushRes = await sendWebPushToAdmins({
      title,
      body: shortBody,
      orderId: order.id,
      url: '/admin',
      tag: `order-${order.id}`
    });
    if (pushRes.sentCount > 0) {
      channels.push(`webpush (${pushRes.sentCount} dispositivo${pushRes.sentCount > 1 ? 's' : ''})`);
    }
    if (pushRes.errors.length > 0) {
      errors.push(...pushRes.errors);
    }
  } catch (err) {
    errors.push(`webpush: ${err.message}`);
  }

  // 2. Optional ntfy.sh instant phone push notification
  const ntfyTopic = String(settings.ntfyTopic || '').trim();
  if (ntfyTopic) {
    try {
      const safeTopic = encodeURIComponent(ntfyTopic.replace(/^\/+|\/+$/g, ''));
      const res = await fetch(`https://ntfy.sh/${safeTopic}`, {
        method: 'POST',
        headers: {
          'Title': asciiHeaderTitle,
          'Priority': 'high',
          'Tags': 'bell,moneybag'
        },
        body: fullMessage
      });
      if (res.ok) {
        channels.push('ntfy');
      } else {
        errors.push(`ntfy HTTP ${res.status}`);
      }
    } catch (err) {
      errors.push(`ntfy: ${err.message}`);
    }
  }

  // 3. Optional Telegram Bot instant notification
  const tgToken = String(settings.telegramBotToken || '').trim();
  const tgChatId = String(settings.telegramChatId || '').trim();
  if (tgToken && tgChatId) {
    try {
      const tgText =
        `🔔 *Nueva compra en ROBUX SHOP*\n\n` +
        `🧾 *Factura:* \`${order.id}\`\n` +
        `👤 *Cliente:* ${customer}\n` +
        `🎁 *Gift Card(s):* ${itemsSummary}\n` +
        `💵 *Monto:* *${totalBsFormatted}*\n` +
        `📲 *Ref. Pago Móvil:* \`${ref}\`\n\n` +
        `Entra al Panel Admin para verificar el pago y colocar el PIN.`;

      const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: tgText,
          parse_mode: 'Markdown'
        })
      });
      if (res.ok) {
        channels.push('telegram');
      } else {
        errors.push(`telegram HTTP ${res.status}`);
      }
    } catch (err) {
      errors.push(`telegram: ${err.message}`);
    }
  }

  const result = {
    sent: channels.length > 0,
    channels,
    errors,
    subscribedCount: db.getPushSubscriptions().length
  };

  lastPushStatus = {
    at: new Date().toISOString(),
    orderId: order.id,
    sent: result.sent,
    channels: result.channels,
    errors: result.errors,
    subscribedCount: result.subscribedCount
  };

  if (result.sent) {
    console.log(`🔔 [AdminNotifier] Notificación enviada para ${order.id} via: ${channels.join(', ')}`);
  } else {
    console.warn(`⚠️ [AdminNotifier] Sin envío para ${order.id}. Subs=${result.subscribedCount}. Errores=${errors.join(' | ') || 'ninguno'}`);
  }

  return result;
}

module.exports = {
  getOrCreateVapidKeys,
  getLastPushStatus,
  sendWebPushToAdmins,
  sendAdminOrderNotification,
  formatBs
};
