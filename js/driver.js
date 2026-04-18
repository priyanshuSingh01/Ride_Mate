// ===== DRIVER DASHBOARD JS =====
const user = requireAuth();
if (!user) throw new Error('Not authenticated');

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('driver-greet').textContent = user.firstName;
  document.getElementById('driver-name').textContent = user.name;
  document.getElementById('driver-avatar').textContent = user.name.split(' ').map(n => n[0]).join('');
  setupSidebar();
  const dateInput = document.getElementById('cr-date');
  if (dateInput) dateInput.valueAsDate = new Date();
  document.getElementById('create-ride-btn').addEventListener('click', createRide);
  document.getElementById('save-profile-btn').addEventListener('click', saveProfile);
  loadStats();
  loadActiveRides();
});

function onSectionChange(section) {
  if (section === 'rides') loadAllRides();
  if (section === 'earnings') loadEarnings();
  if (section === 'profile') loadProfile();
}

function loadStats() {
  const stats = getDriverStats(user.id);
  document.getElementById('s-trips').textContent = stats.totalTrips;
  document.getElementById('s-earnings').textContent = `₹${stats.totalEarnings.toLocaleString()}`;
  document.getElementById('s-rating').textContent = stats.rating;
  document.getElementById('s-riders').textContent = stats.ridersServed;
}

function loadActiveRides() {
  const rides = getMyRides(user.id);
  const active = rides.filter(r => r.status === 'active' || r.status === 'full');
  document.getElementById('active-rides').innerHTML = active.length
    ? active.map(r => renderRideCard(r, 'driver')).join('')
    : emptyState('No active rides. Create one to get started!');
}

function loadAllRides() {
  const rides = getMyRides(user.id);
  document.getElementById('my-rides-list').innerHTML = rides.length
    ? rides.map(r => renderRideCard(r, 'driver')).join('')
    : emptyState('No rides posted yet.');
}

function createRide() {
  const from = document.getElementById('cr-from').value;
  const to = document.getElementById('cr-to').value;
  const date = document.getElementById('cr-date').value;
  const time = document.getElementById('cr-time').value;
  const seats = document.getElementById('cr-seats').value;
  const price = document.getElementById('cr-price').value;
  const notes = document.getElementById('cr-notes').value;
  if (!from || !to || !date || !time || !price) { showToast('Please fill all required fields', 'error'); return; }
  try {
    createRideDB({ from, to, date, time, seats, price, notes }, user.id);
    showToast('🚀 Ride published successfully!', 'success');
    ['cr-from', 'cr-to', 'cr-price', 'cr-notes'].forEach(id => document.getElementById(id).value = '');
    loadActiveRides(); loadStats();
  } catch (err) { showToast(err.message, 'error'); }
}

function loadEarnings() {
  const stats = getDriverStats(user.id);
  document.getElementById('e-today').textContent = `₹${stats.todayEarnings.toLocaleString()}`;
  document.getElementById('e-week').textContent = `₹${stats.weekEarnings.toLocaleString()}`;
  document.getElementById('e-month').textContent = `₹${stats.monthEarnings.toLocaleString()}`;
  const bookings = getDriverBookings(user.id);
  document.getElementById('earnings-list').innerHTML = bookings.length
    ? bookings.map(b => renderRideCard(b, 'driver-earning')).join('')
    : emptyState('No earnings yet.');
}

function loadProfile() {
  const db = getDB();
  const me = db.users.find(u => u.id === user.id);
  if (!me) return;
  document.getElementById('prof-fname').value = me.firstName || '';
  document.getElementById('prof-lname').value = me.lastName || '';
  document.getElementById('prof-email').value = me.email || '';
  document.getElementById('prof-phone').value = me.phone || '';
  document.getElementById('prof-vehicle').value = me.vehicle || '';
  document.getElementById('prof-plate').value = me.plate || '';
  document.getElementById('prof-color').value = me.vehicleColor || '';
}

function saveProfile() {
  try {
    const updated = updateProfile(user.id, {
      firstName: document.getElementById('prof-fname').value,
      lastName: document.getElementById('prof-lname').value,
      phone: document.getElementById('prof-phone').value,
      vehicle: document.getElementById('prof-vehicle').value,
      plate: document.getElementById('prof-plate').value
    });
    document.getElementById('driver-name').textContent = updated.name;
    document.getElementById('driver-greet').textContent = updated.firstName;
    showToast('Profile updated!', 'success');
  } catch (err) { showToast(err.message, 'error'); }
}
