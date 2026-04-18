// ===== RIDEMATE COMMON JS =====
// Shared utilities: API helper, toast, auth state

const API = 'http://localhost:3000/api';

// ===== AUTH STATE =====
function getToken() { return localStorage.getItem('ridemate_token'); }
function getUser() {
  const u = localStorage.getItem('ridemate_user');
  return u ? JSON.parse(u) : null;
}
function saveAuth(token, user) {
  localStorage.setItem('ridemate_token', token);
  localStorage.setItem('ridemate_user', JSON.stringify(user));
}
function clearAuth() {
  localStorage.removeItem('ridemate_token');
  localStorage.removeItem('ridemate_user');
}

// ===== API HELPER =====
async function api(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const res = await fetch(`${API}${endpoint}`, { ...options, headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch (err) {
    if (err.message === 'Failed to fetch') {
      throw new Error('Cannot connect to server. Run: npm start');
    }
    throw err;
  }
}

// ===== TOAST NOTIFICATION =====
function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const colors = { success: '#10B981', error: '#EF4444', info: '#6366F1' };
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = message;
  Object.assign(toast.style, {
    position: 'fixed', bottom: '32px', right: '32px', zIndex: '9999',
    padding: '16px 28px', borderRadius: '14px',
    background: 'rgba(19, 28, 49, 0.95)', backdropFilter: 'blur(20px)',
    border: `1px solid ${colors[type] || colors.info}`,
    color: '#F1F5F9', fontSize: '0.95rem', fontWeight: '500',
    fontFamily: 'Inter, sans-serif',
    boxShadow: `0 8px 32px rgba(0,0,0,0.4), 0 0 20px ${colors[type]}33`,
    transform: 'translateY(20px)', opacity: '0',
    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
    maxWidth: '400px'
  });
  document.body.appendChild(toast);
  requestAnimationFrame(() => { toast.style.transform = 'translateY(0)'; toast.style.opacity = '1'; });
  setTimeout(() => {
    toast.style.transform = 'translateY(20px)'; toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

// ===== RIDE CARD RENDERER =====
function renderRideCard(ride, type) {
  const isDriver = type === 'driver' || type === 'driver-earning';

  const statusBadge = ride.status === 'confirmed' ? '🟢 Confirmed' :
    ride.status === 'active' ? '🟢 Active' :
    ride.status === 'full' ? '🔵 Full' :
    ride.status === 'cancelled' ? '🔴 Cancelled' :
    ride.status === 'completed' ? '✅ Completed' : ride.status;

  let actionBtn = '';
  if (type === 'search') {
    actionBtn = `<button class="btn btn-primary btn-sm" onclick="bookRide('${ride.id}')">Book Seat</button>`;
  } else if (type === 'booking' && ride.status === 'confirmed') {
    actionBtn = `<button class="btn btn-outline btn-sm" onclick="cancelBooking('${ride.id}')" style="border-color:#ef4444;color:#ef4444;">Cancel</button>`;
  }

  const seats = type === 'search' ? ride.availableSeats : (ride.totalSeats || ride.seats || '-');
  const bookedInfo = isDriver ? `${ride.bookedSeats || 0}/${ride.totalSeats || '-'}` : seats;
  const driverInfo = !isDriver && ride.driverName
    ? `🚗 ${ride.driverName} · ⭐ ${ride.driverRating || '5.0'}`
    : statusBadge;

  return `
    <div class="ride-card">
      <div class="ride-route">
        <div class="route-dots"><div class="dot"></div><div class="line"></div><div class="dot end"></div></div>
        <div class="locations">
          <div class="loc">${ride.from}<span>${ride.date} · ${ride.time}</span></div>
          <div class="loc">${ride.to}<span>${driverInfo}</span></div>
        </div>
      </div>
      <div class="ride-meta">
        <div class="meta-item"><div class="val">${bookedInfo}</div><div class="label">${isDriver ? 'Booked' : 'Seats'}</div></div>
        ${ride.vehicle ? `<div class="meta-item"><div class="val" style="font-size:0.85rem;">${ride.vehicle}</div><div class="label">Vehicle</div></div>` : ''}
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;">
        <div class="ride-price">₹${ride.price}</div>
        ${actionBtn}
      </div>
    </div>`;
}

function emptyState(msg) {
  return `<div class="empty-state">${msg}</div>`;
}

// ===== LOGOUT =====
function logout() {
  clearAuth();
  showToast('Logged out successfully', 'info');
  setTimeout(() => { window.location.href = '../index.html'; }, 500);
}

// ===== SECTION SWITCHING =====
function setupSidebar() {
  const links = document.querySelectorAll('.sidebar-link[data-section]');
  links.forEach(link => {
    link.addEventListener('click', () => {
      const section = link.dataset.section;
      // Hide all sections
      document.querySelectorAll('.main-content > div').forEach(s => s.classList.add('hidden'));
      // Show target
      const target = document.getElementById(`section-${section}`);
      if (target) { target.classList.remove('hidden'); target.classList.add('fade-up'); setTimeout(() => target.classList.remove('fade-up'), 700); }
      // Active link
      links.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      // Trigger section load
      if (typeof onSectionChange === 'function') onSectionChange(section);
    });
  });

  // Logout
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);
}

// ===== AUTH GUARD =====
function requireAuth(role) {
  const user = getUser();
  const token = getToken();
  if (!user || !token) {
    window.location.href = 'login.html';
    return null;
  }
  return user;
}
