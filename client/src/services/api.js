const API_BASE_URL = '/api';

let memoryTokens = {
  roblox_token: null,
  roblox_admin_token: null
};

export function isAdminPortal() {
  if (typeof window === 'undefined') return false;
  if (typeof document !== 'undefined' && document.getElementById('admin-root')) {
    return true;
  }
  return window.location.pathname.toLowerCase().startsWith('/admin');
}

export function getAuthTokenKey() {
  return isAdminPortal() ? 'roblox_admin_token' : 'roblox_token';
}

export function setAuthToken(token) {
  const key = getAuthTokenKey();
  memoryTokens[key] = token || null;
  try {
    if (token) {
      sessionStorage.setItem(key, token);
      localStorage.setItem(key, token);
    } else {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    }
  } catch {
    // Fallback to memoryTokens if storage is restricted
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

export function getAuthToken() {
  const key = getAuthTokenKey();
  if (memoryTokens[key]) return memoryTokens[key];

  let token = null;
  try {
    token = sessionStorage.getItem(key) || localStorage.getItem(key);
    // Seamless fallback if admin logged in before token separation
    if (!token && key === 'roblox_admin_token') {
      token = localStorage.getItem('roblox_token');
    }
  } catch {
    token = null;
  }

  if (token) {
    memoryTokens[key] = token;
  }
  return token;
}

function getHeaders() {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

async function handleResponse(response) {
  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data.error || 'Error al comunicarse con el servidor.');
    err.status = response.status;
    throw err;
  }
  return data;
}

export const apiService = {
  // Site Public Settings
  async getSettings() {
    const res = await fetch(`${API_BASE_URL}/settings?_t=${Date.now()}`, { cache: 'no-store' });
    return handleResponse(res);
  },

  // Auth
  async register(userData) {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return handleResponse(res);
  },

  async login(credentials) {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    return handleResponse(res);
  },

  async getProfile() {
    const res = await fetch(`${API_BASE_URL}/auth/me?_t=${Date.now()}`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  // Products Catalog
  async getProducts(params = {}) {
    const qs = new URLSearchParams({ ...params, _t: String(Date.now()) }).toString();
    const res = await fetch(`${API_BASE_URL}/products?${qs}`, { cache: 'no-store' });
    return handleResponse(res);
  },

  async getProductById(id) {
    const res = await fetch(`${API_BASE_URL}/products/${id}`, { cache: 'no-store' });
    return handleResponse(res);
  },

  // Wallet
  async getWalletBalance() {
    const res = await fetch(`${API_BASE_URL}/wallet/balance`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  async getWalletTransactions() {
    const res = await fetch(`${API_BASE_URL}/wallet/transactions`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Payment Gateway
  async initiatePayment(paymentData) {
    const res = await fetch(`${API_BASE_URL}/payments/initiate`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(paymentData)
    });
    return handleResponse(res);
  },

  async processPayment(payload) {
    const res = await fetch(`${API_BASE_URL}/payments/process`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  // Orders
  async checkout(orderData) {
    const res = await fetch(`${API_BASE_URL}/orders/checkout`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(orderData)
    });
    return handleResponse(res);
  },

  async getUserOrders() {
    const res = await fetch(`${API_BASE_URL}/orders`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  async getOrderById(id) {
    const res = await fetch(`${API_BASE_URL}/orders/${id}`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  // --- ADMIN METHODS ---
  async getAdminStats() {
    const res = await fetch(`${API_BASE_URL}/admin/stats?_t=${Date.now()}`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  async getAdminSettings() {
    const res = await fetch(`${API_BASE_URL}/admin/settings?_t=${Date.now()}`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  async updateAdminSettings(settings) {
    const res = await fetch(`${API_BASE_URL}/admin/settings`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(settings)
    });
    return handleResponse(res);
  },

  async getAdminPushPublicKey() {
    const res = await fetch(`${API_BASE_URL}/admin/push/public-key`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  async subscribeAdminPush(subscription) {
    const res = await fetch(`${API_BASE_URL}/admin/push/subscribe`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ subscription })
    });
    return handleResponse(res);
  },

  async unsubscribeAdminPush(endpoint) {
    const res = await fetch(`${API_BASE_URL}/admin/push/unsubscribe`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ endpoint })
    });
    return handleResponse(res);
  },

  async testAdminNotification(payload = {}) {
    const res = await fetch(`${API_BASE_URL}/admin/notifications/test`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  async getAdminUsers() {
    const res = await fetch(`${API_BASE_URL}/admin/users?_t=${Date.now()}`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  async adjustUserBalance(payload) {
    const res = await fetch(`${API_BASE_URL}/admin/users/balance`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  async createProduct(productData) {
    const res = await fetch(`${API_BASE_URL}/admin/products`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(productData)
    });
    return handleResponse(res);
  },

  async updateProduct(id, productData) {
    const res = await fetch(`${API_BASE_URL}/admin/products/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(productData)
    });
    return handleResponse(res);
  },

  async deleteProduct(id) {
    const res = await fetch(`${API_BASE_URL}/admin/products/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  async getAdminOrders() {
    const res = await fetch(`${API_BASE_URL}/admin/orders?_t=${Date.now()}`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  async updateOrderStatus(id, status, extra = {}) {
    const res = await fetch(`${API_BASE_URL}/admin/orders/${id}/status`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ status, ...extra })
    });
    return handleResponse(res);
  },

  async getAdminTransactions() {
    const res = await fetch(`${API_BASE_URL}/admin/transactions?_t=${Date.now()}`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  async reviewDeposit(payload) {
    const res = await fetch(`${API_BASE_URL}/admin/transactions/review`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  }
};
