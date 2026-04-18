// ===== USER DASHBOARD JS =====

const user = requireAuth('user');
if (!user) throw new Error('Not authenticated');

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  // Set user info
  document.getElementById('user-greet').textContent = user.firstName;
  document.getElementById('user-name').textContent = user.name;
  document.getElementById('user-avatar').textContent = user.name.split(' ').map(n => n[0]).join('');

  // Setup sidebar
  setupSidebar();

  // Set search date to today
  const dateInput = document.getElementById('search-date');
  if (dateInput) dateInput.valueAsDate = new Date();

  // Search button
  document.getElementById('search-btn').addEventListener('click', searchRides);

  // Save profile
  document.getElementById('save-profile-btn').addEventListener('click', saveProfile);

  // Load initial data
  loadStats();
  loadBookings();
});

// ===== SECTION CHANGE HANDLER =====
function onSectionChange(section) {
  if (section === 'search') loadAvailableRides();
  if (section === 'bookings') loadBookings();
  if (section === 'history') loadHistory();
  if (section === 'profile') loadProfile();
}

// ===== LOAD STATS =====
async function loadStats() {
  try {
    const stats = await api('/stats/user');
    document.getElementById('s-rides').textContent = stats.totalRides;
    document.getElementById('s-saved').textContent = `₹${stats.moneySaved.toLocaleString()}`;
    document.getElementById('s-co2').textContent = `${stats.co2Saved.toFixed(1)} kg`;
    document.getElementById('s-rating').textContent = stats.rating.toFixed(1);
  } catch (e) { console.log('Stats error:', e); }
}

// ===== LOAD BOOKINGS =====
async function loadBookings() {
  try {
    const bookings = await api('/bookings/my');
    const active = bookings.filter(b => b.status === 'confirmed');

    // Overview upcoming
    const upEl = document.getElementById('upcoming-rides');
    upEl.innerHTML = active.length
      ? active.slice(0, 3).map(b => renderRideCard(b, 'booking')).join('')
      : emptyState('No upcoming rides. <a href="#" onclick="document.querySelector(\'[data-section=search]\').click()">Find one!</a>');

    // Bookings tab
    const bkEl = document.getElementById('bookings-list');
    bkEl.innerHTML = active.length
      ? active.map(b => renderRideCard(b, 'booking')).join('')
      : emptyState('No active bookings.');
  } catch (e) { console.log('Bookings error:', e); }
}

// ===== LOAD HISTORY =====
async function loadHistory() {
  try {
    const bookings = await api('/bookings/my');
    const past = bookings.filter(b => b.status === 'cancelled' || b.status === 'completed');
    const el = document.getElementById('history-list');
    el.innerHTML = past.length
      ? past.map(b => renderRideCard(b, 'history')).join('')
      : emptyState('No ride history yet.');
  } catch (e) { console.log('History error:', e); }
}

// ===== SEARCH RIDES =====
async function loadAvailableRides() {
  try {
    const rides = await api('/rides');
    const el = document.getElementById('search-results');
    el.innerHTML = rides.length
      ? `<h3 style="font-family:'Outfit';margin-bottom:16px;">Available Rides (${rides.length})</h3>` + rides.map(r => renderRideCard(r, 'search')).join('')
      : emptyState('No rides available right now.');
  } catch (e) { console.log('Search error:', e); }
}

async function searchRides() {
  const from = document.getElementById('search-from').value;
  const to = document.getElementById('search-to').value;
  const date = document.getElementById('search-date').value;
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (date) params.set('date', date);

  try {
    let rides = await api(`/rides?${params}`);
    const el = document.getElementById('search-results');

    if (rides.length === 0) {
      rides = await api('/rides');
      showToast('No exact match — showing all rides', 'info');
    } else {
      showToast(`Found ${rides.length} ride${rides.length > 1 ? 's' : ''}!`, 'success');
    }
    el.innerHTML = `<h3 style="font-family:'Outfit';margin-bottom:16px;">Results (${rides.length})</h3>` +
      rides.map(r => renderRideCard(r, 'search')).join('');
  } catch (err) { showToast(err.message, 'error'); }
}

// ===== BOOK RIDE =====
async function bookRide(rideId) {
  try {
    await api('/bookings', { method: 'POST', body: JSON.stringify({ rideId }) });
    showToast('🎉 Ride booked successfully!', 'success');
    loadBookings();
    loadStats();
    loadAvailableRides();
  } catch (err) { showToast(err.message, 'error'); }
}

// ===== CANCEL BOOKING =====
async function cancelBooking(bookingId) {
  try {
    await api(`/bookings/${bookingId}/cancel`, { method: 'PUT' });
    showToast('Booking cancelled', 'info');
    loadBookings();
  } catch (err) { showToast(err.message, 'error'); }
}

// ===== PROFILE =====
async function loadProfile() {
  try {
    const me = await api('/auth/me');
    document.getElementById('prof-fname').value = me.firstName || '';
    document.getElementById('prof-lname').value = me.lastName || '';
    document.getElementById('prof-email').value = me.email || '';
    document.getElementById('prof-phone').value = me.phone || '';
  } catch (e) { console.log('Profile error:', e); }
}

async function saveProfile() {
  try {
    const data = {
      firstName: document.getElementById('prof-fname').value,
      lastName: document.getElementById('prof-lname').value,
      phone: document.getElementById('prof-phone').value
    };
    const updated = await api('/auth/profile', { method: 'PUT', body: JSON.stringify(data) });
    saveAuth(getToken(), updated);
    document.getElementById('user-name').textContent = updated.name;
    document.getElementById('user-greet').textContent = updated.firstName;
    showToast('Profile updated!', 'success');
  } catch (err) { showToast(err.message, 'error'); }
}
