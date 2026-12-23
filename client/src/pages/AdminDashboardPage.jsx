import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, LayoutDashboard, Package, ShoppingBag, Wallet, Users, Settings, Gift,
  PlusCircle, Edit, Trash2, CheckCircle2, XCircle, Clock, Search, RefreshCw, DollarSign, Save, Smartphone, CreditCard, MessageSquare, Bell, BellRing, Volume2, VolumeX, AlertTriangle, Send
} from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductFormModal from '../components/ProductFormModal';
import { formatBs } from '../utils/formatBs';

export default function AdminDashboardPage() {
  const { user, logout, showToast, refreshBalance } = useAuth();
  
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'products' | 'orders' | 'deposits' | 'users' | 'settings'
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Settings State
  const [siteSettings, setSiteSettings] = useState({
    usdtRate: localStorage.getItem('cached_usdt_rate') || '792.00',
    robuxUnitPrice: localStorage.getItem('cached_robux_unit_price') || '0.01',
    robuxExtraFee: localStorage.getItem('cached_robux_extra_fee') || '0.60',
    giftCardsCatalogActive: true,
    pagoMovilBank: 'MERCANTIL ( 0105)',
    pagoMovilPhone: '04128952564',
    pagoMovilId: '36145039',
    usdtWalletAddress: 'TYu8x9KP2mN4vLqW1zRsA6bC8dE9fG0hJ',
    pagoMovilActive: true,
    cardActive: false,
    cryptoActive: false,
    supportPhone: '+58 4128952564',
    bannerNotice: '¡Recargas de Robux activas las 24 horas! Tasa oficial del día.',
    adminNotificationsEnabled: true,
    ntfyTopic: '',
    telegramBotToken: '',
    telegramChatId: ''
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingNotification, setTestingNotification] = useState(false);

  // Device Browser Notification & Sound Alert preferences
  const [notifPermission, setNotifPermission] = useState(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState(() => {
    const saved = localStorage.getItem('admin_sound_alerts');
    return saved === null ? true : saved === 'true';
  });
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushDevicesCount, setPushDevicesCount] = useState(0);
  const [subscribingPush, setSubscribingPush] = useState(false);

  // Quick rate editor state (for summary tab widget)
  const [quickRate, setQuickRate] = useState(localStorage.getItem('cached_usdt_rate') || '792.00');
  const [savingRate, setSavingRate] = useState(false);

  // Product Form Modal & Inline Catalog Edit state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [inlineEdits, setInlineEdits] = useState({});
  const [savingInlineId, setSavingInlineId] = useState(null);
  const [catalogFilter, setCatalogFilter] = useState('Roblox'); // 'Roblox' | 'PlayStation' | 'Todos'

  // User Balance adjustment state
  const [selectedUser, setSelectedUser] = useState(null);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceMode, setBalanceMode] = useState('add'); // 'add' | 'subtract' | 'set'

  // Order Gift Card code delivery state
  const [orderCodeInputs, setOrderCodeInputs] = useState({});
  const [deliveringOrderId, setDeliveringOrderId] = useState(null);
  const seenPendingOrderIdsRef = React.useRef(null);

  const playAlertSound = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, now);
      gain1.gain.setValueAtTime(0.18, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.22);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1174.66, now + 0.16);
      gain2.gain.setValueAtTime(0.22, now + 0.16);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.16);
      osc2.stop(now + 0.5);
    } catch {
      // Ignore audio errors if blocked before user gesture
    }
  };

  const triggerDeviceNotification = async (title, body) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (window.Notification.permission !== 'granted') return;

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && reg.showNotification) {
          await reg.showNotification(title, {
            body,
            icon: '/logo.png',
            badge: '/logo.png',
            tag: 'robuxshop-new-order',
            renotify: true
          });
          return;
        }
      }
      const n = new window.Notification(title, {
        body,
        icon: '/logo.png'
      });
      n.onclick = () => {
        window.focus();
        setActiveTab('orders');
        n.close();
      };
    } catch {
      // Fallback ignored
    }
  };

  const urlBase64ToUint8Array = (base64String) => {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const syncBackgroundPushSubscription = async (silent = false) => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      if (!silent) {
        showToast('Este navegador no soporta Push en 2do plano. En iPhone añade la web a tu Pantalla de Inicio primero.', 'error');
      }
      return false;
    }

    setSubscribingPush(true);
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      const keyRes = await apiService.getAdminPushPublicKey();
      if (!keyRes.success || !keyRes.publicKey) {
        throw new Error('No se pudo obtener la clave VAPID del servidor.');
      }
      setPushDevicesCount(keyRes.subscribedCount || 0);

      let sub = await reg.pushManager.getSubscription();
      const targetKeyBytes = urlBase64ToUint8Array(keyRes.publicKey);
      if (sub && sub.options && sub.options.applicationServerKey) {
        const existingBytes = new Uint8Array(sub.options.applicationServerKey);
        const keyChanged =
          existingBytes.length !== targetKeyBytes.length ||
          existingBytes.some((b, i) => b !== targetKeyBytes[i]);
        if (keyChanged) {
          await sub.unsubscribe().catch(() => {});
          sub = null;
        }
      }
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: targetKeyBytes
        });
      }

      const saveRes = await apiService.subscribeAdminPush(sub.toJSON());
      if (saveRes.success) {
        setPushSubscribed(true);
        setPushDevicesCount(saveRes.subscribedCount || 1);
        if (!silent) {
          showToast('✅ ¡Notificaciones en 2do plano activadas! Te llegarán aunque cierres la página.');
        }
        return true;
      }
      return false;
    } catch (err) {
      console.error('Push subscription error:', err);
      if (!silent) {
        showToast(err.message || 'No se pudo activar el Push en 2do plano.', 'error');
      }
      return false;
    } finally {
      setSubscribingPush(false);
    }
  };

  const handleEnableBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Tu navegador no soporta notificaciones push.', 'error');
      return;
    }
    try {
      const perm = await window.Notification.requestPermission();
      setNotifPermission(perm);
      if (perm === 'granted') {
        playAlertSound();
        const subscribed = await syncBackgroundPushSubscription(false);
        if (subscribed) {
          // Send a real server-side push test right away
          apiService.testAdminNotification().catch(() => {});
        } else {
          await triggerDeviceNotification(
            '🔔 Notificaciones Activadas — ROBUX SHOP',
            'Te avisaremos al instante cada vez que llegue una nueva compra por Pago Móvil.'
          );
        }
      } else if (perm === 'denied') {
        showToast('Permiso bloqueado. Activa las notificaciones en la configuración de tu navegador.', 'error');
      }
    } catch {
      showToast('No se pudo solicitar el permiso de notificaciones.', 'error');
    }
  };

  const handleDisableBackgroundPush = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          const sub = await reg.pushManager.getSubscription();
          if (sub) {
            await apiService.unsubscribeAdminPush(sub.endpoint);
            await sub.unsubscribe();
          }
        }
      }
      setPushSubscribed(false);
      showToast('Notificaciones en 2do plano desactivadas en este dispositivo.');
    } catch {
      showToast('No se pudo desactivar la suscripción.', 'error');
    }
  };

  const handleToggleSoundAlerts = (nextVal) => {
    setSoundAlertsEnabled(nextVal);
    localStorage.setItem('admin_sound_alerts', String(nextVal));
    if (nextVal) {
      playAlertSound();
      showToast('🔊 Sonido de alerta activado.');
    } else {
      showToast('🔇 Sonido de alerta desactivado.');
    }
  };

  const handleTestLocalAlert = async () => {
    if (soundAlertsEnabled) playAlertSound();
    if (pushSubscribed) {
      setTestingNotification(true);
      try {
        const res = await apiService.testAdminNotification();
        if (res.success) {
          showToast(res.message);
        }
      } catch (err) {
        showToast(err.message || 'Error al enviar push de prueba.', 'error');
      } finally {
        setTestingNotification(false);
      }
    } else if (notifPermission === 'granted') {
      const ok = await syncBackgroundPushSubscription(false);
      if (ok) {
        apiService.testAdminNotification().catch(() => {});
      }
    } else {
      await handleEnableBrowserNotifications();
    }
  };

  const handleTestExternalNotification = async () => {
    setTestingNotification(true);
    try {
      const res = await apiService.testAdminNotification({
        ntfyTopic: siteSettings.ntfyTopic,
        telegramBotToken: siteSettings.telegramBotToken,
        telegramChatId: siteSettings.telegramChatId
      });
      if (res.success) {
        showToast(res.message);
      }
    } catch (err) {
      showToast(err.message || 'Error al enviar notificación de prueba.', 'error');
    } finally {
      setTestingNotification(false);
    }
  };

  useEffect(() => {
    fetchAdminData(true);
    // Check/sync existing background Push subscription silently if permission already granted
    if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
      syncBackgroundPushSubscription(true);
    } else {
      apiService.getAdminPushPublicKey()
        .then(res => {
          if (res.success) setPushDevicesCount(res.subscribedCount || 0);
        })
        .catch(() => {});
    }

    // Auto refresh every 6 seconds and on window focus so new orders & users always appear immediately
    const interval = setInterval(() => {
      fetchAdminData(false);
    }, 6000);
    const onFocus = () => fetchAdminData(false);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'orders' || activeTab === 'users' || activeTab === 'summary') {
      fetchAdminData(false);
    }
  }, [activeTab]);

  useEffect(() => {
    const pendingCount = orders.filter(o => o.status === 'Pendiente' || o.status === 'Procesando').length;
    document.title = pendingCount > 0
      ? `(${pendingCount}) 🔔 Nueva Compra | Panel Admin ROBUX SHOP`
      : 'Panel de Administración | ROBUX SHOP';
  }, [orders]);

  const fetchAdminData = async (isInitial = false) => {
    try {
      const results = await Promise.allSettled([
        apiService.getAdminStats(),
        isInitial ? apiService.getAdminSettings() : Promise.resolve(null),
        apiService.getProducts(),
        apiService.getAdminOrders(),
        apiService.getAdminTransactions(),
        apiService.getAdminUsers()
      ]);

      // If admin session expired or token was invalidated, log out cleanly to re-authenticate
      const authFailure = results.find(
        r => r.status === 'rejected' && (r.reason?.status === 401 || r.reason?.status === 403)
      );
      if (authFailure) {
        showToast('Tu sesión de administrador expiró. Inicia sesión nuevamente.', 'error');
        logout();
        return;
      }

      const [statsR, settingsR, prodR, orderR, txR, userR] = results;

      if (statsR.status === 'fulfilled' && statsR.value?.success) {
        setStats(statsR.value.stats);
      }

      if (isInitial && settingsR.status === 'fulfilled' && settingsR.value?.success && settingsR.value.settings) {
        const s = settingsR.value.settings;
        setSiteSettings(prev => ({ ...prev, ...s }));
        const r = String(s.usdtRate || '792.00');
        setQuickRate(r);
        localStorage.setItem('cached_usdt_rate', r);
        if (s.robuxUnitPrice !== undefined) {
          localStorage.setItem('cached_robux_unit_price', String(s.robuxUnitPrice));
        }
        if (s.robuxExtraFee !== undefined) {
          localStorage.setItem('cached_robux_extra_fee', String(s.robuxExtraFee));
        }
      }

      if (prodR.status === 'fulfilled' && prodR.value?.success) {
        setProducts(prodR.value.products);
        setInlineEdits(prev => {
          const next = { ...prev };
          prodR.value.products.forEach(p => {
            if (!next[p.id]) {
              const rateFallback = parseFloat(localStorage.getItem('cached_usdt_rate') || '792') || 792;
              const existingBs = p.priceBs && parseFloat(p.priceBs) > 0
                ? p.priceBs
                : Number(((parseFloat(p.price) || 0) * rateFallback).toFixed(2));
              next[p.id] = {
                robuxAmount: String(p.robuxAmount || ''),
                usdValue: String(p.usdValue || ''),
                priceBs: String(existingBs),
                stock: String(p.stock)
              };
            }
          });
          return next;
        });
      }

      if (orderR.status === 'fulfilled' && orderR.value?.success) {
        setOrders(orderR.value.orders);
        const pendingNow = orderR.value.orders.filter(o => o.status === 'Pendiente' || o.status === 'Procesando');
        const currentIds = new Set(pendingNow.map(o => o.id));

        if (seenPendingOrderIdsRef.current !== null) {
          const newlyArrived = pendingNow.filter(o => !seenPendingOrderIdsRef.current.has(o.id));
          if (newlyArrived.length > 0) {
            const latest = newlyArrived[0];
            const itemsSummary = (latest.items || []).map(i => `${i.title} x${i.quantity}`).join(', ');
            const bsText = formatBs(latest.totalAmountBs || (latest.totalAmount * (parseFloat(localStorage.getItem('cached_usdt_rate') || '792') || 792)));
            const refText = latest.paymentReference || latest.paymentDetails?.reference || 'N/A';

            if (localStorage.getItem('admin_sound_alerts') !== 'false') {
              playAlertSound();
            }
            triggerDeviceNotification(
              `🔔 Nueva compra en ROBUX SHOP (${latest.id})`,
              `${latest.customerUsername || 'Cliente'} • ${itemsSummary} • ${bsText} • Ref: ${refText}`
            );
            showToast(`🔔 ¡Nueva compra (${latest.id}) por ${bsText}! Ref: ${refText}`);
          }
        }
        seenPendingOrderIdsRef.current = currentIds;
      }

      if (txR.status === 'fulfilled' && txR.value?.success) {
        setTransactions(txR.value.transactions.filter(t => t.type === 'deposit'));
      }

      if (userR.status === 'fulfilled' && userR.value?.success) {
        setUsersList(userR.value.users);
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Quick Rate Save (from summary widget - only updates usdtRate so other fields aren't clobbered)
  const handleQuickSaveRate = async () => {
    const rateVal = parseFloat(quickRate);
    if (isNaN(rateVal) || rateVal <= 0) {
      showToast('Ingresa una tasa válida mayor a 0.', 'error');
      return;
    }
    setSavingRate(true);
    try {
      const res = await apiService.updateAdminSettings({ usdtRate: rateVal });
      if (res.success) {
        showToast(`✅ Tasa actualizada a ${rateVal} Bs/$ correctamente.`);
        setSiteSettings(res.settings);
        setQuickRate(String(res.settings.usdtRate));
        localStorage.setItem('cached_usdt_rate', String(res.settings.usdtRate));
      }
    } catch (err) {
      showToast(err.message || 'Error al actualizar la tasa.', 'error');
    } finally {
      setSavingRate(false);
    }
  };

  // Handlers for Settings Update
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await apiService.updateAdminSettings(siteSettings);
      if (res.success) {
        showToast(res.message || 'Configuración guardada exitosamente.');
        setSiteSettings(res.settings);
        if (res.settings.usdtRate) {
          setQuickRate(String(res.settings.usdtRate));
          localStorage.setItem('cached_usdt_rate', String(res.settings.usdtRate));
        }
        if (res.settings.robuxUnitPrice !== undefined) {
          localStorage.setItem('cached_robux_unit_price', String(res.settings.robuxUnitPrice));
        }
        if (res.settings.robuxExtraFee !== undefined) {
          localStorage.setItem('cached_robux_extra_fee', String(res.settings.robuxExtraFee));
        }
      }
    } catch (err) {
      showToast(err.message || 'Error al guardar la configuración.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  // Toggle Gift Cards Catalog visibility on storefront
  const handleToggleGiftCardsCatalog = async (nextVal) => {
    try {
      const res = await apiService.updateAdminSettings({ giftCardsCatalogActive: nextVal });
      if (res.success) {
        setSiteSettings(res.settings);
        showToast(nextVal ? 'Catálogo de Gift Cards visible en la tienda.' : 'Catálogo de Gift Cards oculto en la tienda.');
      }
    } catch (err) {
      showToast(err.message || 'Error al cambiar visibilidad.', 'error');
    }
  };

  // Inline quick save for Gift Card price & Robux amount
  const handleInlineFieldChange = (id, field, value) => {
    setInlineEdits(prev => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        [field]: value
      }
    }));
  };

  const handleQuickSaveGiftCard = async (product) => {
    const edits = inlineEdits[product.id];
    if (!edits) return;

    const newPriceBs = parseFloat(edits.priceBs);
    const newRobux = parseInt(edits.robuxAmount, 10);
    const newUsdValue = parseFloat(edits.usdValue);
    const newStock = parseInt(edits.stock, 10);
    const rateNum = parseFloat(siteSettings.usdtRate) || 792;

    if (isNaN(newPriceBs) || newPriceBs < 0) {
      showToast('Ingresa un precio válido en Bs.', 'error');
      return;
    }

    setSavingInlineId(product.id);
    try {
      const isPs = product.category && product.category.toLowerCase() === 'playstation';
      const payload = {
        priceBs: newPriceBs,
        price: Number((newPriceBs / rateNum).toFixed(2)),
        robuxAmount: isPs ? 0 : (isNaN(newRobux) ? (product.robuxAmount || 0) : Math.max(0, newRobux)),
        usdValue: isPs ? (isNaN(newUsdValue) ? (product.usdValue || 0) : Math.max(0, newUsdValue)) : 0,
        stock: isNaN(newStock) ? product.stock : Math.max(0, newStock)
      };
      const res = await apiService.updateProduct(product.id, payload);
      if (res.success) {
        showToast(`✅ "${product.title}" actualizado.`);
        fetchAdminData(false);
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        showToast('Tu sesión de administrador expiró. Inicia sesión nuevamente.', 'error');
        logout();
        return;
      }
      showToast(err.message || 'Error al guardar cambios.', 'error');
    } finally {
      setSavingInlineId(null);
    }
  };

  const handleToggleOutOfStock = async (product) => {
    const isCurrentlyOut = (parseInt(product.stock, 10) || 0) <= 0;
    const nextStock = isCurrentlyOut ? 99 : 0;
    setSavingInlineId(product.id);
    try {
      const res = await apiService.updateProduct(product.id, { stock: nextStock });
      if (res.success) {
        setInlineEdits(prev => ({
          ...prev,
          [product.id]: {
            ...(prev[product.id] || {}),
            stock: String(nextStock)
          }
        }));
        showToast(
          nextStock === 0
            ? `🚫 "${product.title}" marcada como AGOTADA.`
            : `✅ "${product.title}" activada nuevamente (disponible).`
        );
        fetchAdminData(false);
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        showToast('Tu sesión de administrador expiró. Inicia sesión nuevamente.', 'error');
        logout();
        return;
      }
      showToast(err.message || 'Error al cambiar disponibilidad.', 'error');
    } finally {
      setSavingInlineId(null);
    }
  };

  const handleBulkToggleOutOfStock = async (items, markAsOut) => {
    if (!items || items.length === 0) return;
    const actionLabel = markAsOut ? 'marcar como AGOTADAS' : 'activar como DISPONIBLES';
    if (!window.confirm(`¿Deseas ${actionLabel} las ${items.length} Gift Cards mostradas?`)) return;

    const nextStock = markAsOut ? 0 : 99;
    try {
      await Promise.all(items.map(p => apiService.updateProduct(p.id, { stock: nextStock })));
      setInlineEdits(prev => {
        const next = { ...prev };
        items.forEach(p => {
          next[p.id] = { ...(next[p.id] || {}), stock: String(nextStock) };
        });
        return next;
      });
      showToast(
        markAsOut
          ? `🚫 ${items.length} Gift Cards marcadas como AGOTADAS.`
          : `✅ ${items.length} Gift Cards activadas nuevamente.`
      );
      fetchAdminData(false);
    } catch (err) {
      showToast(err.message || 'Error al actualizar disponibilidad masiva.', 'error');
    }
  };

  // Handlers for Products
  const handleDeleteProduct = async (id, title) => {
    if (!window.confirm(`¿Estás seguro de eliminar "${title}" del catálogo?`)) return;
    try {
      const res = await apiService.deleteProduct(id);
      if (res.success) {
        showToast(res.message);
        fetchAdminData();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Handlers for Orders
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await apiService.updateOrderStatus(orderId, newStatus);
      if (res.success) {
        showToast(res.message);
        fetchAdminData();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeliverGiftCardCode = async (ord) => {
    const rawCode = (orderCodeInputs[ord.id] ?? (ord.giftCardCodes || []).join('\n')).trim();
    if (!rawCode) {
      showToast('Escribe o pega el PIN de la Gift Card antes de enviarlo al cliente.', 'error');
      return;
    }
    setDeliveringOrderId(ord.id);
    try {
      const res = await apiService.updateOrderStatus(ord.id, 'Entregado', {
        giftCardCodes: rawCode
      });
      if (res.success) {
        showToast(`✅ PIN enviado al cliente para la factura ${ord.id}`);
        fetchAdminData(false);
      }
    } catch (err) {
      showToast(err.message || 'Error al enviar el PIN de la Gift Card.', 'error');
    } finally {
      setDeliveringOrderId(null);
    }
  };

  // Handlers for Deposits Review
  const handleReviewDeposit = async (transactionId, statusAction) => {
    try {
      const res = await apiService.reviewDeposit({
        transactionId,
        status: statusAction
      });
      if (res.success) {
        showToast(res.message);
        fetchAdminData();
        refreshBalance();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Handlers for User Balance
  const handleAdjustBalance = async (e) => {
    e.preventDefault();
    if (!selectedUser || !balanceAmount) return;
    try {
      const res = await apiService.adjustUserBalance({
        userId: selectedUser.id,
        newBalance: balanceAmount,
        mode: balanceMode
      });
      if (res.success) {
        showToast(res.message);
        setSelectedUser(null);
        setBalanceAmount('');
        fetchAdminData();
        refreshBalance();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="container" style={{ padding: '5rem 0', textAlign: 'center' }}>
        <h2 style={{ color: 'var(--danger)' }}>Acceso Denegado. Requiere Cuenta de Administrador.</h2>
      </div>
    );
  }

  const pendingDepositsList = transactions.filter(t => t.status === 'pending');
  const pendingOrdersList = orders.filter(o => o.status === 'Pendiente' || o.status === 'Procesando');

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      
      {/* Admin Header Title */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{
              padding: '0.4rem 0.8rem',
              borderRadius: '20px',
              background: 'rgba(138, 43, 226, 0.2)',
              border: '1px solid rgba(138, 43, 226, 0.4)',
              color: '#C084FC',
              fontSize: '0.75rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}>
              <ShieldCheck size={14} /> PANEL DE CONTROL ADMINISTRATIVO
            </div>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#FFF', marginTop: '0.4rem' }}>
            Gestión General de la Plataforma
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={pushSubscribed ? handleTestLocalAlert : handleEnableBrowserNotifications}
            disabled={subscribingPush || testingNotification}
            className={`btn btn-sm ${pushSubscribed ? 'btn-primary' : 'btn-gold'}`}
            style={{ borderRadius: '20px' }}
            title={pushSubscribed ? 'Push en 2do plano activo — clic para enviar prueba' : 'Activar notificaciones push en 2do plano'}
          >
            {pushSubscribed ? <BellRing size={15} /> : <Bell size={15} />}
            {subscribingPush
              ? 'Activando...'
              : pushSubscribed
                ? `Push 2do Plano Activo (${pushDevicesCount})`
                : 'Activar Push 2do Plano'}
          </button>

          <button
            type="button"
            onClick={() => handleToggleSoundAlerts(!soundAlertsEnabled)}
            className="btn btn-outline btn-sm"
            style={{ borderRadius: '20px' }}
            title={soundAlertsEnabled ? 'Desactivar sonido de alerta' : 'Activar sonido de alerta'}
          >
            {soundAlertsEnabled ? <Volume2 size={15} color="var(--success)" /> : <VolumeX size={15} color="var(--text-dim)" />}
          </button>

          <button
            onClick={() => fetchAdminData(false)}
            className="btn btn-outline btn-sm"
            style={{ borderRadius: '20px' }}
          >
            <RefreshCw size={16} /> Actualizar
          </button>
        </div>
      </div>

      {/* PROMINENT PENDING GIFT CARD ORDERS NOTIFICATION BANNER */}
      {pendingOrdersList.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.22) 0%, rgba(239, 68, 68, 0.2) 100%)',
          border: '1px solid var(--warning)',
          borderRadius: 'var(--radius-md)',
          padding: '1.2rem 1.4rem',
          marginBottom: '1.75rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          boxShadow: '0 0 24px rgba(245, 158, 11, 0.28)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: 'var(--warning)',
              color: '#0A121A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Bell size={26} />
            </div>
            <div>
              <div style={{ fontSize: '1.08rem', fontWeight: 900, color: '#FFF' }}>
                🔔 {pendingOrdersList.length} NUEVA(S) COMPRA(S) PENDIENTE(S) POR ENVIAR PIN
              </div>
              <div style={{ fontSize: '0.84rem', color: '#FDE68A' }}>
                Verifica el Pago Móvil, coloca el PIN de la Gift Card y envíaselo directamente al cliente.
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('orders')}
            className="btn btn-lg"
            style={{
              background: 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)',
              color: '#FFF',
              fontWeight: 800,
              borderRadius: '30px',
              boxShadow: '0 4px 16px rgba(34, 197, 94, 0.4)'
            }}
          >
            Ver y Poner PIN ({pendingOrdersList.length})
          </button>
        </div>
      )}

      {/* Admin Sidebar / Tabs Navigation */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
        <button
          onClick={() => setActiveTab('summary')}
          className={`btn ${activeTab === 'summary' ? 'btn-primary' : 'btn-outline'}`}
        >
          <LayoutDashboard size={18} /> Resumen KPI
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`btn ${activeTab === 'orders' ? 'btn-primary' : 'btn-outline'}`}
          style={{ position: 'relative' }}
        >
          <ShoppingBag size={18} /> Órdenes / Enviar PIN ({orders.length})
          {pendingOrdersList.length > 0 && (
            <span style={{ background: 'var(--danger)', color: '#FFF', fontSize: '0.72rem', padding: '0.15rem 0.5rem', borderRadius: '10px', fontWeight: 800, marginLeft: '0.35rem' }}>
              {pendingOrdersList.length} NUEVA(S)
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={`btn ${activeTab === 'products' ? 'btn-primary' : 'btn-outline'}`}
        >
          <Gift size={18} /> Catálogo Roblox / PS ({products.length})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-outline'}`}
        >
          <Users size={18} /> Usuarios ({usersList.length})
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`btn ${activeTab === 'settings' ? 'btn-primary' : 'btn-outline'}`}
          style={{ borderColor: 'var(--accent-gold)' }}
        >
          <Settings size={18} /> Ajustes & Configuración
        </button>
      </div>

      {/* --- TAB 1: SUMMARY KPI --- */}
      {activeTab === 'summary' && stats && (
        <div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1.5rem',
            marginBottom: '2.5rem'
          }}>
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Ventas Totales ($ USD)</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>${stats.totalRevenue.toFixed(2)}</div>
            </div>

            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Depósitos Aprobados</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--success)' }}>${stats.totalDepositsApproved.toFixed(2)}</div>
            </div>

            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Total Órdenes Registradas</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#FFF' }}>{stats.totalOrdersCount}</div>
            </div>

            <div className="glass-card" style={{
              padding: '1.5rem',
              border: '1px solid rgba(251, 191, 36, 0.35)',
              boxShadow: '0 0 18px rgba(251, 191, 36, 0.12)',
              gridColumn: 'span 1'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                <DollarSign size={15} color="var(--accent-gold)" />
                <div style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Tasa del Día (Bs/$)
                </div>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-gold)', marginBottom: '0.75rem' }}>
                {siteSettings.usdtRate} <span style={{ fontSize: '0.85rem' }}>Bs/$</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  className="input-field"
                  style={{ flex: 1, padding: '0.45rem 0.65rem', fontSize: '0.95rem', fontWeight: 700 }}
                  placeholder="Ej: 792"
                  value={quickRate}
                  onChange={(e) => {
                    setQuickRate(e.target.value);
                    setSiteSettings(prev => ({ ...prev, usdtRate: e.target.value }));
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleQuickSaveRate(); }}
                />
                <button
                  onClick={handleQuickSaveRate}
                  disabled={savingRate}
                  className="btn btn-primary btn-sm"
                  style={{
                    background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
                    color: '#000',
                    fontWeight: 800,
                    borderRadius: '8px',
                    whiteSpace: 'nowrap',
                    padding: '0.45rem 0.85rem'
                  }}
                >
                  <Save size={14} />
                  {savingRate ? '...' : 'Guardar'}
                </button>
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', color: '#FFF', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Bell color="var(--warning)" size={20} /> Compras Pendientes por Enviar PIN ({pendingOrdersList.length})
              </h3>
              <button onClick={() => setActiveTab('orders')} className="btn btn-sm btn-primary">
                Ir a Órdenes / Enviar PIN
              </button>
            </div>
            {pendingOrdersList.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>¡Todas las compras tienen su PIN entregado!</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {pendingOrdersList.slice(0, 5).map(ord => {
                  const rateNum = parseFloat(siteSettings.usdtRate) || 792;
                  const ordBs = ord.totalAmountBs && ord.totalAmountBs > 0
                    ? ord.totalAmountBs
                    : Number(((ord.totalAmount || 0) * rateNum).toFixed(2));
                  return (
                    <div key={ord.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.8rem', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '10px' }}>
                      <div>
                        <div style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '0.88rem' }}>
                          {ord.id} • {ord.customerUsername || 'Cliente'} • <span style={{ color: 'var(--accent-gold)' }}>{formatBs(ordBs)}</span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#FFF' }}>
                          {ord.items.map(i => `${i.title} (x${i.quantity})`).join(', ')}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          Ref. Pago Móvil: <strong style={{ color: 'var(--primary)', fontFamily: 'monospace' }}>{ord.paymentReference || ord.paymentDetails?.reference || '—'}</strong>
                        </div>
                      </div>
                      <button onClick={() => setActiveTab('orders')} className="btn btn-sm btn-gold">
                        Poner PIN y Enviar
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- TAB 4: DEPOSITS REVIEW (APROBAR / RECHAZAR RECARGAS) --- */}
      {activeTab === 'deposits' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFF' }}>
                Auditoría y Aprobación de Recargas de Billetera
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Revisa los comprobantes enviados por los clientes. Al hacer clic en <strong>Aprobar</strong>, el saldo se acreditará instantáneamente a la billetera del usuario.
              </p>
            </div>
          </div>

          {/* HIGH-PRIORITY PENDING DEPOSITS SECTION */}
          {pendingDepositsList.length > 0 && (
            <div style={{ marginBottom: '2.5rem' }}>
              <h4 style={{ fontSize: '1.1rem', color: 'var(--warning)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={20} /> Solicitudes Pendientes de Verificación ({pendingDepositsList.length})
              </h4>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
                {pendingDepositsList.map(tx => {
                  const targetUser = usersList.find(u => u.id === tx.userId);
                  return (
                    <div
                      key={tx.id}
                      className="glass-card"
                      style={{
                        padding: '1.5rem',
                        border: '1px solid var(--warning)',
                        boxShadow: '0 0 20px rgba(245, 158, 11, 0.25)',
                        position: 'relative'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                        <div>
                          <span className="badge badge-gold" style={{ fontSize: '0.75rem' }}>PENDIENTE DE REVISIÓN</span>
                          <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFF', marginTop: '0.3rem' }}>
                            {targetUser ? targetUser.username : 'Usuario'} ({targetUser?.whatsapp || targetUser?.email || 'N/A'})
                          </h4>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--success)' }}>
                            ${tx.amount.toFixed(2)} <span style={{ fontSize: '0.8rem' }}>USD</span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--accent-gold)' }}>
                            Bs. {(tx.amount * (parseFloat(siteSettings.usdtRate) || 42.50)).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      <div style={{
                        background: 'rgba(0,0,0,0.4)',
                        borderRadius: '8px',
                        padding: '0.85rem',
                        marginBottom: '1.25rem',
                        fontSize: '0.82rem'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                          <span>Canal de Pago:</span>
                          <strong style={{ color: 'var(--primary)', textTransform: 'uppercase' }}>{tx.paymentMethod}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                          <span>Código de Referencia / Hash:</span>
                          <strong style={{ color: '#FFF', fontFamily: 'monospace' }}>{tx.referenceCode}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
                          <span>Fecha Solicitud:</span>
                          <span>{new Date(tx.createdAt).toLocaleString()}</span>
                        </div>
                      </div>

                      {/* CLEAR APPROVE / REJECT ACTION BUTTONS */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                        <button
                          onClick={() => handleReviewDeposit(tx.id, 'approved')}
                          className="btn btn-primary btn-md"
                          style={{
                            background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                            fontWeight: 800,
                            borderRadius: '10px'
                          }}
                        >
                          <CheckCircle2 size={18} /> APROBAR Y ACREDITAR SALDO
                        </button>

                        <button
                          onClick={() => handleReviewDeposit(tx.id, 'rejected')}
                          className="btn btn-outline btn-md"
                          style={{
                            borderColor: 'var(--danger)',
                            color: 'var(--danger)',
                            borderRadius: '10px'
                          }}
                        >
                          <XCircle size={18} /> RECHAZAR RECARGA
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* HISTORICAL TRANSACTIONS TABLE */}
          <h4 style={{ fontSize: '1.1rem', color: '#FFF', marginBottom: '1rem' }}>
            Historial Completo de Depósitos
          </h4>

          <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.85rem' }}>Ref / ID</th>
                  <th style={{ padding: '0.85rem' }}>Canal de Pago</th>
                  <th style={{ padding: '0.85rem' }}>Monto ($ USD)</th>
                  <th style={{ padding: '0.85rem' }}>Estado</th>
                  <th style={{ padding: '0.85rem' }}>Notas de Auditoría</th>
                  <th style={{ padding: '0.85rem', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => (
                  <tr key={tx.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.85rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--accent-gold)' }}>
                      {tx.referenceCode}
                    </td>
                    <td style={{ padding: '0.85rem', textTransform: 'uppercase', color: 'var(--primary)' }}>
                      {tx.paymentMethod}
                    </td>
                    <td style={{ padding: '0.85rem', fontWeight: 800, color: 'var(--success)' }}>
                      ${tx.amount.toFixed(2)}
                    </td>
                    <td style={{ padding: '0.85rem' }}>
                      {tx.status === 'approved' && <span className="badge badge-green">APROBADO</span>}
                      {tx.status === 'pending' && <span className="badge badge-gold">PENDIENTE</span>}
                      {tx.status === 'rejected' && <span className="badge badge-red">RECHAZADO</span>}
                    </td>
                    <td style={{ padding: '0.85rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {tx.notes || 'Auditoría registrada'}
                    </td>
                    <td style={{ padding: '0.85rem', textAlign: 'right' }}>
                      {tx.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleReviewDeposit(tx.id, 'approved')}
                            className="btn btn-primary btn-sm"
                            style={{ padding: '0.35rem 0.65rem' }}
                          >
                            <CheckCircle2 size={14} /> Aprobar
                          </button>
                          <button
                            onClick={() => handleReviewDeposit(tx.id, 'rejected')}
                            className="btn btn-outline btn-sm"
                            style={{ borderColor: 'var(--danger)', color: 'var(--danger)', padding: '0.35rem 0.65rem' }}
                          >
                            <XCircle size={14} /> Rechazar
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Procesado</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- TAB 6: SETTINGS & CONFIGURATION --- */}
      {activeTab === 'settings' && (
        <div style={{ maxWidth: '840px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFF' }}>⚙️ Configuración del Sitio y Métodos de Pago</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Configura la tasa del día, datos de bancos, direcciones crypto y parámetros generales de la plataforma.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Section 0: Notificaciones de Recargas y Compras */}
            <div className="glass-card" style={{ padding: '1.5rem', border: '1px solid rgba(56, 189, 248, 0.35)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '1.15rem', color: 'var(--primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <BellRing size={20} /> Notificaciones de Compras / Recargas
                </h4>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.82rem', color: '#FFF' }}>
                  <input
                    type="checkbox"
                    checked={siteSettings.adminNotificationsEnabled !== false}
                    onChange={(e) => setSiteSettings({ ...siteSettings, adminNotificationsEnabled: e.target.checked })}
                  />
                  Alertas al Teléfono Activas
                </label>
              </div>

              {/* Device / Browser Notifications */}
              <div style={{
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '1rem',
                marginBottom: '1rem'
              }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#FFF', marginBottom: '0.5rem' }}>
                  1. Notificaciones Push en 2do Plano (funcionan con el navegador cerrado)
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.75rem', lineHeight: 1.45 }}>
                  Al activarlas, tu teléfono o PC recibirá una notificación push nativa en <strong>2do plano</strong> apenas un cliente pague, incluso si cerraste la página. Al tocar la notificación se abrirá directo tu Panel Admin para colocar el PIN.
                  <br />
                  <span style={{ color: '#93C5FD' }}>Dispositivos suscritos actualmente: <strong>{pushDevicesCount}</strong> • En iPhone: añade la web a tu Pantalla de Inicio primero.</span>
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleEnableBrowserNotifications}
                    disabled={subscribingPush}
                    className={`btn btn-sm ${pushSubscribed ? 'btn-outline' : 'btn-primary'}`}
                  >
                    <BellRing size={14} />
                    {subscribingPush
                      ? 'Suscribiendo...'
                      : pushSubscribed
                        ? 'Push 2do Plano Activo ✓'
                        : 'Activar Push en 2do Plano'}
                  </button>

                  <button
                    type="button"
                    onClick={handleTestLocalAlert}
                    disabled={testingNotification}
                    className="btn btn-sm btn-gold"
                  >
                    <Send size={14} /> {testingNotification ? 'Enviando...' : 'Probar Push 2do Plano'}
                  </button>

                  {pushSubscribed && (
                    <button
                      type="button"
                      onClick={handleDisableBackgroundPush}
                      className="btn btn-sm btn-outline"
                      style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
                    >
                      Desactivar Aquí
                    </button>
                  )}

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: '#FFF', cursor: 'pointer', marginLeft: '0.25rem' }}>
                    <input
                      type="checkbox"
                      checked={soundAlertsEnabled}
                      onChange={(e) => handleToggleSoundAlerts(e.target.checked)}
                    />
                    Sonido de alerta
                  </label>
                </div>
              </div>

              {/* Phone Push Notifications even when browser is closed */}
              <div style={{
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '1rem'
              }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#FFF', marginBottom: '0.35rem' }}>
                  2. Notificaciones directas al Teléfono (incluso con el panel cerrado — Opcional)
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.85rem', lineHeight: 1.45 }}>
                  Para recibir notificaciones push en tu celular sin tener la página abierta, usa la app gratuita <strong>ntfy</strong> (Android/iOS) escribiendo un nombre privado abajo y suscribiéndote al mismo nombre en la app, o conecta tu bot de <strong>Telegram</strong>.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 700, marginBottom: '0.25rem' }}>
                      Tema Privado ntfy.sh (Recomendado):
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Ej: robuxshop-pedidos-9821"
                      value={siteSettings.ntfyTopic || ''}
                      onChange={(e) => setSiteSettings({ ...siteSettings, ntfyTopic: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                      Telegram Bot Token (Opcional):
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="123456:ABC-DEF..."
                      value={siteSettings.telegramBotToken || ''}
                      onChange={(e) => setSiteSettings({ ...siteSettings, telegramBotToken: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                      Telegram Chat ID (Opcional):
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Ej: 123456789"
                      value={siteSettings.telegramChatId || ''}
                      onChange={(e) => setSiteSettings({ ...siteSettings, telegramChatId: e.target.value })}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleTestExternalNotification}
                  disabled={testingNotification}
                  className="btn btn-sm btn-outline"
                  style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                >
                  <Send size={14} />
                  {testingNotification ? 'Enviando Prueba...' : 'Enviar Notificación de Prueba al Teléfono'}
                </button>
              </div>
            </div>

            {/* Section 1: Tasa del Día & Precio de Robux */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <h4 style={{ fontSize: '1.1rem', color: 'var(--accent-gold)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <DollarSign size={20} /> Tasa de Cambio del Día y Precio de Calculadora Robux
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', alignItems: 'start' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                    Tasa del Día (Bs / USD):
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    className="input-field"
                    placeholder="792.00"
                    value={siteSettings.usdtRate}
                    onChange={(e) => {
                      setSiteSettings({ ...siteSettings, usdtRate: e.target.value });
                      setQuickRate(e.target.value);
                    }}
                    required
                  />
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                    Convierte todos los precios USD a Bolívares.
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                    Precio Base por cada Robux ($ USD):
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    className="input-field"
                    placeholder="0.01"
                    value={siteSettings.robuxUnitPrice ?? '0.01'}
                    onChange={(e) => setSiteSettings({ ...siteSettings, robuxUnitPrice: e.target.value })}
                    required
                  />
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                    Por defecto: $0.01 por cada Robux.
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                    Recargo Extra Fijo a Robux ($ USD):
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="input-field"
                    placeholder="0.60"
                    value={siteSettings.robuxExtraFee ?? '0.60'}
                    onChange={(e) => setSiteSettings({ ...siteSettings, robuxExtraFee: e.target.value })}
                    required
                  />
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                    Monto adicional sumado al total de la calculadora (ej: $0.60).
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Pago Móvil */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '1.1rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Smartphone size={20} /> Configuración de Pago Móvil
                </h4>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.82rem', color: '#FFF' }}>
                  <input
                    type="checkbox"
                    checked={siteSettings.pagoMovilActive}
                    onChange={(e) => setSiteSettings({ ...siteSettings, pagoMovilActive: e.target.checked })}
                  />
                  Canal Pago Móvil Activo
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Banco Receptivo:
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Banesco (0134)"
                    value={siteSettings.pagoMovilBank}
                    onChange={(e) => setSiteSettings({ ...siteSettings, pagoMovilBank: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Teléfono Pago Móvil:
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="0414-123-4567"
                    value={siteSettings.pagoMovilPhone}
                    onChange={(e) => setSiteSettings({ ...siteSettings, pagoMovilPhone: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    RIF / Cédula Titular:
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="J-40129384-9"
                    value={siteSettings.pagoMovilId}
                    onChange={(e) => setSiteSettings({ ...siteSettings, pagoMovilId: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Crypto USDT */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '1.1rem', color: '#C084FC', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Wallet size={20} /> Configuración Criptomonedas (USDT TRC20)
                </h4>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.82rem', color: '#FFF' }}>
                  <input
                    type="checkbox"
                    checked={siteSettings.cryptoActive}
                    onChange={(e) => setSiteSettings({ ...siteSettings, cryptoActive: e.target.checked })}
                  />
                  Canal Crypto USDT Activo
                </label>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  Dirección de Billetera USDT TRC20:
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="TYu8x9KP2mN4vLqW1zRsA6bC8dE9fG0hJ"
                  value={siteSettings.usdtWalletAddress}
                  onChange={(e) => setSiteSettings({ ...siteSettings, usdtWalletAddress: e.target.value })}
                  style={{ fontFamily: 'monospace' }}
                />
              </div>
            </div>

            {/* Section 4: Tarjetas de Crédito */}
            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CreditCard size={20} color="var(--primary)" />
                <div>
                  <h4 style={{ fontSize: '1rem', color: '#FFF' }}>Pasarela de Tarjetas Visa / Mastercard</h4>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Procesamiento directo simulado de tarjetas de crédito.</p>
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.82rem', color: '#FFF' }}>
                <input
                  type="checkbox"
                  checked={siteSettings.cardActive}
                  onChange={(e) => setSiteSettings({ ...siteSettings, cardActive: e.target.checked })}
                />
                Canal Tarjetas Activo
              </label>
            </div>

            {/* Section 5: Soporte & Banner del Sitio */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <h4 style={{ fontSize: '1.1rem', color: '#FFF', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MessageSquare size={20} color="var(--success)" /> Mensajes del Sitio & Soporte Técnico
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Teléfono de Soporte WhatsApp:
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="+58 414 123 4567"
                    value={siteSettings.supportPhone}
                    onChange={(e) => setSiteSettings({ ...siteSettings, supportPhone: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Texto del Anuncio del Banner Principal:
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="¡Recargas activas las 24 horas!"
                    value={siteSettings.bannerNotice}
                    onChange={(e) => setSiteSettings({ ...siteSettings, bannerNotice: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              <Save size={18} />
              {savingSettings ? 'Guardando Ajustes...' : 'Guardar Toda la Configuración'}
            </button>

          </form>
        </div>
      )}

      {/* --- TAB 2: ROBLOX & PLAYSTATION CATALOG CRUD --- */}
      {activeTab === 'products' && (() => {
        const filteredAdminProducts = products.filter(p => {
          if (catalogFilter === 'Todos') return true;
          const isPs = p.category && p.category.toLowerCase() === 'playstation';
          return catalogFilter === 'PlayStation' ? isPs : !isPs;
        });
        const rbxCount = products.filter(p => !(p.category && p.category.toLowerCase() === 'playstation')).length;
        const psCount = products.filter(p => p.category && p.category.toLowerCase() === 'playstation').length;

        return (
        <div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.25rem'
          }}>
            <div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#FFF', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Gift size={22} color="var(--primary)" /> Catálogo Roblox & PlayStation ({products.length})
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
                Edita precios exactos en Bolívares, stock o añade nuevos paquetes para Roblox o PlayStation.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                cursor: 'pointer',
                fontSize: '0.82rem',
                color: '#FFF',
                background: 'rgba(255,255,255,0.04)',
                padding: '0.45rem 0.85rem',
                borderRadius: '20px',
                border: '1px solid var(--border-color)'
              }}>
                <input
                  type="checkbox"
                  checked={siteSettings.giftCardsCatalogActive !== false}
                  onChange={(e) => handleToggleGiftCardsCatalog(e.target.checked)}
                />
                Mostrar Catálogo en Tienda
              </label>

              <button
                onClick={() => {
                  setEditingProduct(null);
                  setIsProductModalOpen(true);
                }}
                className="btn btn-primary btn-sm"
              >
                <PlusCircle size={16} /> Añadir Paquete
              </button>
            </div>
          </div>

          {/* Filter Tabs & Bulk Out-of-Stock Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => setCatalogFilter('Roblox')}
                className={`btn btn-sm ${catalogFilter === 'Roblox' ? 'btn-primary' : 'btn-outline'}`}
              >
                Catálogo Roblox ({rbxCount})
              </button>
              <button
                onClick={() => setCatalogFilter('PlayStation')}
                className={`btn btn-sm ${catalogFilter === 'PlayStation' ? 'btn-primary' : 'btn-outline'}`}
                style={catalogFilter === 'PlayStation' ? { background: 'linear-gradient(135deg, #00439C 0%, #0070D1 100%)', color: '#FFF' } : undefined}
              >
                Catálogo PlayStation ({psCount})
              </button>
              <button
                onClick={() => setCatalogFilter('Todos')}
                className={`btn btn-sm ${catalogFilter === 'Todos' ? 'btn-primary' : 'btn-outline'}`}
              >
                Todos ({products.length})
              </button>
            </div>

            {filteredAdminProducts.length > 0 && (
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleBulkToggleOutOfStock(filteredAdminProducts, true)}
                  className="btn btn-outline btn-sm"
                  style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
                >
                  <XCircle size={14} /> Agotar Todas
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkToggleOutOfStock(filteredAdminProducts, false)}
                  className="btn btn-outline btn-sm"
                  style={{ borderColor: 'var(--success)', color: 'var(--success)' }}
                >
                  <CheckCircle2 size={14} /> Activar Todas
                </button>
              </div>
            )}
          </div>

          <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
            {filteredAdminProducts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
                <Gift size={40} color="var(--primary)" style={{ marginBottom: '0.75rem', opacity: 0.7 }} />
                <p style={{ marginBottom: '1rem' }}>No hay paquetes en esta categoría.</p>
                <button
                  onClick={() => {
                    setEditingProduct(null);
                    setIsProductModalOpen(true);
                  }}
                  className="btn btn-primary btn-sm"
                >
                  <PlusCircle size={16} /> Crear Paquete
                </button>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.85rem' }}>Paquete</th>
                    <th style={{ padding: '0.85rem' }}>Valor (R$ / USD)</th>
                    <th style={{ padding: '0.85rem' }}>Precio Exacto (Bs.)</th>
                    <th style={{ padding: '0.85rem' }}>Stock</th>
                    <th style={{ padding: '0.85rem' }}>Disponibilidad</th>
                    <th style={{ padding: '0.85rem', textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdminProducts.map(p => {
                    const isPs = p.category && p.category.toLowerCase() === 'playstation';
                    const rateNum = parseFloat(siteSettings.usdtRate) || 792;
                    const currentBs = p.priceBs && parseFloat(p.priceBs) > 0
                      ? p.priceBs
                      : Number(((parseFloat(p.price) || 0) * rateNum).toFixed(2));
                    const editState = inlineEdits[p.id] || {
                      robuxAmount: String(p.robuxAmount || ''),
                      usdValue: String(p.usdValue || ''),
                      priceBs: String(currentBs),
                      stock: String(p.stock)
                    };
                    const hasChanges =
                      (isPs
                        ? String(p.usdValue || '') !== String(editState.usdValue || '')
                        : String(p.robuxAmount || '') !== String(editState.robuxAmount || '')) ||
                      Number(currentBs) !== Number(parseFloat(editState.priceBs)) ||
                      Number(p.stock) !== Number(parseInt(editState.stock, 10));

                    return (
                      <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '0.85rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '10px',
                              background: isPs
                                ? 'linear-gradient(135deg, #003087 0%, #0070D1 100%)'
                                : 'linear-gradient(135deg, rgba(56, 189, 248, 0.2) 0%, rgba(80, 118, 141, 0.3) 100%)',
                              border: isPs ? '1px solid rgba(147, 197, 253, 0.5)' : '1px solid rgba(56, 189, 248, 0.35)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: isPs ? '#FFF' : 'var(--primary)',
                              fontWeight: 900,
                              fontSize: '0.82rem',
                              flexShrink: 0
                            }}>
                              {isPs ? 'PS' : 'R$'}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#FFF' }}>{p.title}</div>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                {p.category} • {p.deliveryTime}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '0.85rem' }}>
                          {isPs ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#93C5FD' }}>$</span>
                              <input
                                type="number"
                                min="0"
                                className="input-field"
                                style={{ width: '90px', padding: '0.35rem 0.55rem', fontWeight: 800, color: '#93C5FD' }}
                                value={editState.usdValue}
                                onChange={(e) => handleInlineFieldChange(p.id, 'usdValue', e.target.value)}
                              />
                              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#93C5FD' }}>USD</span>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <input
                                type="number"
                                min="0"
                                className="input-field"
                                style={{ width: '100px', padding: '0.35rem 0.55rem', fontWeight: 800, color: 'var(--primary)' }}
                                value={editState.robuxAmount}
                                onChange={(e) => handleInlineFieldChange(p.id, 'robuxAmount', e.target.value)}
                              />
                              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)' }}>R$</span>
                            </div>
                          )}
                        </td>

                        <td style={{ padding: '0.85rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--accent-gold)', fontWeight: 700 }}>Bs.</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="input-field"
                              style={{ width: '115px', padding: '0.35rem 0.55rem', fontWeight: 800, color: 'var(--accent-gold)' }}
                              value={editState.priceBs}
                              onChange={(e) => handleInlineFieldChange(p.id, 'priceBs', e.target.value)}
                            />
                          </div>
                        </td>

                        <td style={{ padding: '0.85rem' }}>
                          <input
                            type="number"
                            min="0"
                            className="input-field"
                            style={{ width: '75px', padding: '0.35rem 0.55rem', fontWeight: 700 }}
                            value={editState.stock}
                            onChange={(e) => handleInlineFieldChange(p.id, 'stock', e.target.value)}
                          />
                        </td>

                        <td style={{ padding: '0.85rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                            {(parseInt(p.stock, 10) || 0) <= 0 ? (
                              <span className="badge badge-red">AGOTADA</span>
                            ) : (
                              <span className="badge badge-green">DISPONIBLE</span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleOutOfStock(p)}
                              disabled={savingInlineId === p.id}
                              className="btn btn-outline btn-sm"
                              style={{
                                padding: '0.24rem 0.55rem',
                                fontSize: '0.72rem',
                                borderColor: (parseInt(p.stock, 10) || 0) <= 0 ? 'var(--success)' : 'var(--danger)',
                                color: (parseInt(p.stock, 10) || 0) <= 0 ? 'var(--success)' : 'var(--danger)'
                              }}
                            >
                              {(parseInt(p.stock, 10) || 0) <= 0 ? 'Activar' : 'Poner Agotada'}
                            </button>
                          </div>
                        </td>

                        <td style={{ padding: '0.85rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            onClick={() => handleQuickSaveGiftCard(p)}
                            disabled={savingInlineId === p.id}
                            className={`btn btn-sm ${hasChanges ? 'btn-gold' : 'btn-primary'}`}
                            style={{ marginRight: '0.4rem', padding: '0.35rem 0.65rem' }}
                            title="Guardar cambios"
                          >
                            <Save size={14} /> {savingInlineId === p.id ? '...' : 'Guardar'}
                          </button>
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setIsProductModalOpen(true);
                            }}
                            className="btn btn-outline btn-sm"
                            style={{ marginRight: '0.4rem', padding: '0.35rem 0.55rem' }}
                            title="Editar detalles e imagen"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.title)}
                            className="btn btn-outline btn-sm"
                            style={{ borderColor: 'var(--danger)', color: 'var(--danger)', padding: '0.35rem 0.55rem' }}
                            title="Eliminar paquete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
        );
      })()}

      {/* --- TAB 3: ORDERS FULFILLMENT & PIN DELIVERY --- */}
      {activeTab === 'orders' && (
        <div>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#FFF', marginBottom: '0.35rem' }}>
            Notificaciones de Compras y Envío Manual de PIN
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Cuando un cliente paga por Pago Móvil aparece aquí arriba. Verifica el pago, escribe o pega el <strong>PIN de la Gift Card</strong> en el apartado y pulsa <strong>Enviar PIN al Cliente</strong>.
          </p>

          {/* DEDICATED PENDING ORDERS NOTIFICATION CARDS WITH PIN INPUT */}
          {pendingOrdersList.length > 0 && (
            <div style={{ marginBottom: '2rem' }}>
              <h4 style={{ fontSize: '1.05rem', color: 'var(--warning)', marginBottom: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Bell size={19} /> Compras Pendientes por Colocar PIN ({pendingOrdersList.length})
              </h4>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.15rem' }}>
                {pendingOrdersList.map(ord => {
                  const rateNum = parseFloat(siteSettings.usdtRate) || 792;
                  const ordBs = ord.totalAmountBs && ord.totalAmountBs > 0
                    ? ord.totalAmountBs
                    : Number(((ord.totalAmount || 0) * rateNum).toFixed(2));
                  const pinVal = orderCodeInputs[ord.id] !== undefined
                    ? orderCodeInputs[ord.id]
                    : (ord.giftCardCodes || []).join('\n');

                  return (
                    <div
                      key={ord.id}
                      className="glass-card"
                      style={{
                        padding: '1.25rem',
                        border: '1px solid var(--warning)',
                        boxShadow: '0 0 20px rgba(245, 158, 11, 0.22)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                        <div>
                          <span className="badge badge-gold">PENDIENTE DE PIN</span>
                          <div style={{ fontSize: '1.08rem', fontWeight: 900, color: '#FFF', marginTop: '0.3rem', fontFamily: 'monospace' }}>
                            {ord.id}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Cliente: <strong style={{ color: '#FFF' }}>{ord.customerUsername || ord.robloxTargetUser || 'Cliente'}</strong>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--accent-gold)' }}>
                            {formatBs(ordBs)}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {ord.createdAt ? new Date(ord.createdAt).toLocaleString() : ''}
                          </div>
                        </div>
                      </div>

                      <div style={{
                        background: 'rgba(0, 0, 0, 0.35)',
                        borderRadius: '10px',
                        padding: '0.75rem',
                        marginBottom: '0.9rem',
                        fontSize: '0.82rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.35rem'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
                          <span>Gift Card(s):</span>
                          <strong style={{ color: '#FFF', textAlign: 'right' }}>
                            {ord.items.map(i => `${i.title} (x${i.quantity})`).join(', ')}
                          </strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
                          <span>Referencia Pago Móvil:</span>
                          <strong style={{ color: 'var(--primary)', fontFamily: 'monospace', fontSize: '0.9rem' }}>
                            {ord.paymentReference || ord.paymentDetails?.reference || '—'}
                          </strong>
                        </div>
                      </div>

                      {/* DEDICATED PIN INPUT FIELD */}
                      <div style={{ marginBottom: '0.85rem' }}>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#86EFAC', marginBottom: '0.3rem' }}>
                          PIN de la Gift Card (le aparecerá al cliente en su factura):
                        </label>
                        <input
                          type="text"
                          className="input-field"
                          style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.92rem' }}
                          placeholder="Escribe o pega el PIN aquí (ej: XXXX-XXXX-XXXX)"
                          value={pinVal}
                          onChange={(e) => setOrderCodeInputs(prev => ({ ...prev, [ord.id]: e.target.value }))}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.6rem' }}>
                        <button
                          type="button"
                          onClick={() => handleDeliverGiftCardCode(ord)}
                          disabled={deliveringOrderId === ord.id}
                          className="btn btn-md"
                          style={{
                            background: 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)',
                            color: '#FFF',
                            fontWeight: 800
                          }}
                        >
                          <CheckCircle2 size={17} />
                          {deliveringOrderId === ord.id ? 'Enviando...' : 'Enviar PIN al Cliente'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(ord.id, 'Cancelado')}
                          className="btn btn-outline btn-md"
                          style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
                          title="Cancelar / Rechazar orden"
                        >
                          <XCircle size={17} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <h4 style={{ fontSize: '1.05rem', color: '#FFF', marginBottom: '0.85rem' }}>
            Historial Completo de Órdenes ({orders.length})
          </h4>

          <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.85rem' }}>Factura / Cliente</th>
                  <th style={{ padding: '0.85rem' }}>Ref. Pago Móvil</th>
                  <th style={{ padding: '0.85rem' }}>Gift Cards</th>
                  <th style={{ padding: '0.85rem' }}>Total (Bs)</th>
                  <th style={{ padding: '0.85rem' }}>PIN Gift Card</th>
                  <th style={{ padding: '0.85rem' }}>Estado</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(ord => {
                  const rateNum = parseFloat(siteSettings.usdtRate) || 792;
                  const ordBs = ord.totalAmountBs && ord.totalAmountBs > 0
                    ? ord.totalAmountBs
                    : Number(((ord.totalAmount || 0) * rateNum).toFixed(2));
                  const codeInputVal = orderCodeInputs[ord.id] !== undefined
                    ? orderCodeInputs[ord.id]
                    : (ord.giftCardCodes || []).join('\n');

                  return (
                    <tr key={ord.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.85rem' }}>
                        <div style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--primary)' }}>{ord.id}</div>
                        <div style={{ fontSize: '0.78rem', color: '#FFF', fontWeight: 700 }}>
                          {ord.customerUsername || ord.robloxTargetUser || 'Cliente'}
                        </div>
                        {ord.customerContact && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{ord.customerContact}</div>
                        )}
                      </td>
                      <td style={{ padding: '0.85rem', fontFamily: 'monospace', fontWeight: 800, color: 'var(--accent-gold)' }}>
                        {ord.paymentReference || ord.paymentDetails?.reference || '—'}
                      </td>
                      <td style={{ padding: '0.85rem', color: '#FFF' }}>
                        {ord.items.map(i => `${i.title} (x${i.quantity})`).join(', ')}
                      </td>
                      <td style={{ padding: '0.85rem', fontWeight: 800, color: 'var(--accent-gold)', whiteSpace: 'nowrap' }}>
                        {formatBs(ordBs)}
                      </td>
                      <td style={{ padding: '0.85rem', minWidth: '240px' }}>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          <input
                            type="text"
                            className="input-field"
                            style={{ padding: '0.35rem 0.55rem', fontSize: '0.8rem', fontFamily: 'monospace' }}
                            placeholder="Escribe o pega el PIN..."
                            value={codeInputVal}
                            onChange={(e) => setOrderCodeInputs(prev => ({ ...prev, [ord.id]: e.target.value }))}
                          />
                          <button
                            type="button"
                            onClick={() => handleDeliverGiftCardCode(ord)}
                            disabled={deliveringOrderId === ord.id}
                            className="btn btn-primary btn-sm"
                            style={{ whiteSpace: 'nowrap', padding: '0.35rem 0.65rem' }}
                          >
                            {deliveringOrderId === ord.id ? '...' : 'Enviar PIN'}
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: '0.85rem' }}>
                        <div style={{ marginBottom: '0.35rem' }}>
                          {ord.status === 'Entregado' && <span className="badge badge-green">ENTREGADO</span>}
                          {ord.status === 'Procesando' && <span className="badge badge-gold">PROCESANDO</span>}
                          {ord.status === 'Pendiente' && <span className="badge badge-purple">PENDIENTE</span>}
                          {ord.status === 'Cancelado' && <span className="badge badge-red">CANCELADO</span>}
                        </div>
                        <select
                          value={ord.status}
                          onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value)}
                          className="input-field"
                          style={{ padding: '0.28rem 0.5rem', fontSize: '0.76rem', background: '#0F1424', width: 'auto' }}
                        >
                          <option value="Pendiente">Pendiente</option>
                          <option value="Procesando">Procesando</option>
                          <option value="Entregado">Entregado</option>
                          <option value="Cancelado">Cancelado</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- TAB 5: USERS MANAGEMENT --- */}
      {activeTab === 'users' && (
        <div>
          <h3 style={{ fontSize: '1.2rem', color: '#FFF', marginBottom: '1.5rem' }}>Usuarios Registrados ({usersList.length})</h3>

          <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.85rem' }}>Usuario</th>
                  <th style={{ padding: '0.85rem' }}>WhatsApp / Correo</th>
                  <th style={{ padding: '0.85rem' }}>Fecha de Registro</th>
                  <th style={{ padding: '0.85rem' }}>Rol</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map(u => (
                  <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.85rem', fontWeight: 700, color: '#FFF' }}>{u.username}</td>
                    <td style={{ padding: '0.85rem', color: 'var(--primary)', fontWeight: 600 }}>{u.whatsapp || u.email || 'N/A'}</td>
                    <td style={{ padding: '0.85rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                      {u.createdAt ? new Date(u.createdAt).toLocaleString() : '—'}
                    </td>
                    <td style={{ padding: '0.85rem' }}>
                      <span className={`badge ${u.role === 'admin' ? 'badge-purple' : 'badge-primary'}`}>
                        {u.role ? u.role.toUpperCase() : 'USER'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Balance Adjustment Modal */}
      {selectedUser && (
        <div className="modal-overlay">
          <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '2rem', position: 'relative' }}>
            <button onClick={() => setSelectedUser(null)} className="btn btn-outline btn-sm" style={{ position: 'absolute', top: '1rem', right: '1rem', borderRadius: '50%', width: '32px', height: '32px', padding: 0 }}>
              <XCircle size={18} />
            </button>

            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF', marginBottom: '0.5rem' }}>
              Ajustar Saldo de {selectedUser.username}
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Saldo actual: <strong>${parseFloat(selectedUser.walletBalance || 0).toFixed(2)} USD</strong>
            </p>

            <form onSubmit={handleAdjustBalance}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                  Modo de Operación:
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem' }}>
                  <button type="button" onClick={() => setBalanceMode('add')} className={`btn btn-sm ${balanceMode === 'add' ? 'btn-primary' : 'btn-outline'}`}>+ Sumar</button>
                  <button type="button" onClick={() => setBalanceMode('subtract')} className={`btn btn-sm ${balanceMode === 'subtract' ? 'btn-primary' : 'btn-outline'}`}>- Restar</button>
                  <button type="button" onClick={() => setBalanceMode('set')} className={`btn btn-sm ${balanceMode === 'set' ? 'btn-primary' : 'btn-outline'}`}>= Definir</button>
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                  Monto ($ USD):
                </label>
                <input
                  type="number"
                  step="0.01"
                  className="input-field"
                  value={balanceAmount}
                  onChange={(e) => setBalanceAmount(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-gold btn-lg" style={{ width: '100%' }}>
                Aplicar Cambio de Saldo
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Product Form Modal Component */}
      <ProductFormModal
        product={editingProduct}
        isOpen={isProductModalOpen}
        usdtRate={siteSettings.usdtRate}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSaved={() => fetchAdminData(false)}
      />

    </div>
  );
}
