// ===== API BASE URL =====
const API_BASE = 'http://localhost:5000/api';

// ===== AUTH HELPERS =====
function getToken() {
    return localStorage.getItem('gf_token');
}
function getAdmin() {
    try {
        return JSON.parse(localStorage.getItem('gf_admin') || 'null');
    } catch { return null; }
}
function setAuth(token, admin) {
    localStorage.setItem('gf_token', token);
    localStorage.setItem('gf_admin', JSON.stringify(admin));
}
function clearAuth() {
    localStorage.removeItem('gf_token');
    localStorage.removeItem('gf_admin');
}
function requireAuth() {
    if (!getToken()) {
        window.location.href = '/login.html';
        return false;
    }
    return true;
}
function redirectIfAuth() {
    if (getToken()) {
        window.location.href = '/dashboard.html';
    }
}

// ===== API FETCH HELPER =====
async function apiFetch(endpoint, options = {}) {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
}

// ===== TOAST =====
function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const icons = { success: '✅', error: '❌', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || '•'}</span> ${message}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
}

// ===== FORMAT CURRENCY =====
function formatCurrency(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 0 });
}

// ===== FORMAT DATE =====
function formatDate(dateStr) {
    if (!dateStr) return '–';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ===== HIGHLIGHT TEXT =====
function highlight(text, query) {
    if (!query) return text;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    return String(text).replace(regex, '<mark>$1</mark>');
}

// ===== VALIDATE FORM =====
function validateRequired(fieldId, errorId) {
    const field = document.getElementById(fieldId);
    const error = document.getElementById(errorId);
    if (!field.value.trim()) {
        field.classList.add('error');
        if (error) error.classList.add('show');
        return false;
    }
    field.classList.remove('error');
    if (error) error.classList.remove('show');
    return true;
}
function validatePhone(fieldId, errorId) {
    const field = document.getElementById(fieldId);
    const error = document.getElementById(errorId);
    if (!/^\d{10}$/.test(field.value.trim())) {
        field.classList.add('error');
        if (error) error.classList.add('show');
        return false;
    }
    field.classList.remove('error');
    if (error) error.classList.remove('show');
    return true;
}
