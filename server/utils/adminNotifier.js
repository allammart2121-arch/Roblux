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

async function sendAdminOrderNotification(order, settings = {}) {
  if (!settings || settings.adminNotificationsEnabled === false) {
    return { sent: false, channels: [] };
  }

  const itemsSummary = (order.items || [])
    .map(i => `${i.title} (x${i.quantity})`)
    .join(', ');
  const totalBsFormatted = formatBs(order.totalAmountBs || 0);
  const ref = order.paymentReference || order.paymentDetails?.reference || 'N/A';
  const customer = order.customerUsername || 'Cliente';

  const title = `Nueva compra en ROBUX SHOP (${order.id})`;
  const message =
    `Factura: ${order.id}\n` +
    `Cliente: ${customer}\n` +
    `Gift Card(s): ${itemsSummary}\n` +
    `Monto: ${totalBsFormatted}\n` +
    `Ref. Pago Móvil: ${ref}\n` +
    `Abre el Panel Admin para verificar el pago y colocar el PIN.`;

  const channels = [];
  const errors = [];

  // 1. Optional ntfy.sh instant phone push notification
  const ntfyTopic = String(settings.ntfyTopic || '').trim();
  if (ntfyTopic) {
    try {
      const safeTopic = encodeURIComponent(ntfyTopic.replace(/^\/+|\/+$/g, ''));
      const res = await fetch(`https://ntfy.sh/${safeTopic}`, {
        method: 'POST',
        headers: {
          'Title': title,
          'Priority': 'high',
          'Tags': 'bell,moneybag'
        },
        body: message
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

  // 2. Optional Telegram Bot instant notification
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

  return { sent: channels.length > 0, channels, errors };
}

module.exports = { sendAdminOrderNotification, formatBs };
