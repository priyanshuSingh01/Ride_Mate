// ===== DRIVER DASHBOARD JS =====

const user = requireAuth('driver');
if (!user) throw new Error('Not authenticated');

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  // Set driver info
  document.getElementById('driver-greet').textContent = user.firstName;
  document.getElementById('driver-name').textContent = user.name;
  document.getElementById('driver-avatar').textContent = user.name.split(' ').map(n => n[0]).join('');

  // Setup sidebar
  setupSidebar();

  // Set create form date to today
  const dateInput = document.getElementById('cr-date');
  if (dateInput) dateInput.valueAsDate = new Date();

  // Create ride button
  document.getElementById('create-ride-btn').addEventListener('click', createRide);

  // Save profile
  document.getElementById('save-profile-btn').addEventListener('click', saveProfile);

  // Load initial data
  loadStats();
  loadActiveRides();
});

// ===== SECTION CHANGE HANDLER =====
function onSectionChange(section) {
  if (section === 'rides') loadAllRides();
  if (section === 'earnings') loadEarnings();
  if (section === 'profile') loadProfile();
}

// ===== LOAD STATS =====
async function loadStats() {
  try {
    const stats = await api('/stats/driver');
    document.getElementById('s-trips').textContent = stats.totalTrips;
    document.getElementById('s-earnings').textContent = `₹${stats.totalEarnings.toLocaleString()}`;
    document.getElementById('s-rating').textContent = stats.rating;
    document.getElementById('s-riders').textContent = stats.ridersServed;
  } catch (e) { console.log('Stats error:', e); }
}

// ===== LOAD ACTIVE RIDES =====
async function loadActiveRides() {
  try {
    const rides = await api('/rides/my');
    const active = rides.filter(r => r.status === 'active' || r.status === 'full');
    const el = document.getElementById('active-rides');
    el.innerHTML = active.length
      ? active.map(r => renderRideCard(r, 'driver')).join('')
      : emptyState('No active rides. Create one to get started!');
  } catch (e) { console.log('Rides error:', e); }
}

// ===== LOAD ALL RIDES =====
async function loadAllRides() {
  try {
    const rides = await api('/rides/my');
    const el = document.getElementById('my-rides-list');
    el.innerHTML = rides.length
      ? rides.map(r => renderRideCard(r, 'driver')).join('')
      : emptyState('No rides posted yet.');
  } catch (e) { console.log('Rides error:', e); }
}

// ===== CREATE RIDE =====
async function createRide() {
  const from = document.getElementById('cr-from').value;
  const to = document.getElementById('cr-to').value;
  const date = document.getElementById('cr-date').value;
  const time = document.getElementById('cr-time').value;
  const seats = document.getElementById('cr-seats').value;
  const price = document.getElementById('cr-price').value;
  const notes = document.getElementById('cr-notes').value;

  if (!from || !to || !date || !time || !price) {
    showToast('Please fill in all required fields', 'error');
    return;
  }

  try {
    await api('/rides', {
      method: 'POST',
      body: JSON.stringify({ from, to, date, time, seats, price: parseInt(price), notes })
    });
    showToast('🚀 Ride published successfully!', 'success');
    ['cr-from', 'cr-to', 'cr-price', 'cr-notes'].forEach(id => document.getElementById(id).value = '');
    loadActiveRides();
    loadStats();
  } catch (err) { showToast(err.message, 'error'); }
}

// ===== LOAD EARNINGS =====
async function loadEarnings() {
  try {
    const stats = await api('/stats/driver');
    document.getElementById('e-today').textContent = `₹${stats.todayEarnings.toLocaleString()}`;
    document.getElementById('e-week').textContent = `₹${stats.weekEarnings.toLocaleString()}`;
    document.getElementById('e-month').textContent = `₹${stats.monthEarnings.toLocaleString()}`;

    const bookings = await api('/bookings/driver');
    const el = document.getElementById('earnings-list');
    el.innerHTML = bookings.length
      ? bookings.map(b => renderRideCard(b, 'driver-earning')).join('')
      : emptyState('No earnings yet.');
  } catch (e) { console.log('Earnings error:', e); }
}

// ===== PROFILE =====
async function loadProfile() {
  try {
    const me = await api('/auth/me');
    document.getElementById('prof-fname').value = me.firstName || '';
    document.getElementById('prof-lname').value = me.lastName || '';
    document.getElementById('prof-email').value = me.email || '';
    document.getElementById('prof-phone').value = me.phone || '';
    document.getElementById('prof-vehicle').value = me.vehicle || '';
    document.getElementById('prof-plate').value = me.plate || '';
    document.getElementById('prof-color').value = me.vehicleColor || '';
  } catch (e) { console.log('Profile error:', e); }
}

async function saveProfile() {
  try {
    const data = {
      firstName: document.getElementById('prof-fname').value,
      lastName: document.getElementById('prof-lname').value,
      phone: document.getElementById('prof-phone').value,
      vehicle: document.getElementById('prof-vehicle').value,
      plate: document.getElementById('prof-plate').value
    };
    const updated = await api('/auth/profile', { method: 'PUT', body: JSON.stringify(data) });
    saveAuth(getToken(), updated);
    document.getElementById('driver-name').textContent = updated.name;
    document.getElementById('driver-greet').textContent = updated.firstName;
    showToast('Profile updated!', 'success');
  } catch (err) { showToast(err.message, 'error'); }
}
