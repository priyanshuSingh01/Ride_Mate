// ===== USER DASHBOARD JS =====
const user = requireAuth();
if (!user) throw new Error('Not authenticated');

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('user-greet').textContent = user.firstName;
  document.getElementById('user-name').textContent = user.name;
  document.getElementById('user-avatar').textContent = user.name.split(' ').map(n => n[0]).join('');
  setupSidebar();
  const dateInput = document.getElementById('search-date');
  if (dateInput) dateInput.valueAsDate = new Date();
  document.getElementById('search-btn').addEventListener('click', searchRides);
  document.getElementById('save-profile-btn').addEventListener('click', saveProfile);
  loadStats();
  loadBookings();
});

function onSectionChange(section) {
  if (section === 'search') loadAvailableRides();
  if (section === 'bookings') loadBookings();
  if (section === 'history') loadHistory();
  if (section === 'profile') loadProfile();
}

function loadStats() {
  const stats = getUserStats(user.id);
  document.getElementById('s-rides').textContent = stats.totalRides;
  document.getElementById('s-saved').textContent = `₹${stats.moneySaved.toLocaleString()}`;
  document.getElementById('s-co2').textContent = `${stats.co2Saved.toFixed(1)} kg`;
  document.getElementById('s-rating').textContent = stats.rating.toFixed(1);
}

function loadBookings() {
  const bookings = getMyBookings(user.id);
  const active = bookings.filter(b => b.status === 'confirmed');
  const html = active.length ? active.map(b => renderRideCard(b, 'booking')).join('') :
    emptyState('No upcoming rides. <a href="#" onclick="document.querySelector(\'[data-section=search]\').click()">Find one!</a>');
  document.getElementById('upcoming-rides').innerHTML = html;
  document.getElementById('bookings-list').innerHTML = html;
}

function loadHistory() {
  const bookings = getMyBookings(user.id);
  const past = bookings.filter(b => b.status === 'cancelled');
  document.getElementById('history-list').innerHTML = past.length
    ? past.map(b => renderRideCard(b, 'history')).join('')
    : emptyState('No ride history yet.');
}

function loadAvailableRides() {
  const rides = searchRidesDB('', '', '');
  const el = document.getElementById('search-results');
  el.innerHTML = rides.length
    ? `<h3 style="font-family:'Outfit';margin-bottom:16px;">Available Rides (${rides.length})</h3>` + rides.map(r => renderRideCard(r, 'search')).join('')
    : emptyState('No rides available right now.');
}

function searchRides() {
  const from = document.getElementById('search-from').value;
  const to = document.getElementById('search-to').value;
  const date = document.getElementById('search-date').value;
  let rides = searchRidesDB(from, to, date);
  const el = document.getElementById('search-results');
  if (rides.length === 0) {
    rides = searchRidesDB('', '', '');
    showToast('No exact match — showing all rides', 'info');
  } else {
    showToast(`Found ${rides.length} ride${rides.length > 1 ? 's' : ''}!`, 'success');
  }
  el.innerHTML = `<h3 style="font-family:'Outfit';margin-bottom:16px;">Results (${rides.length})</h3>` +
    rides.map(r => renderRideCard(r, 'search')).join('');
}

function bookRide(rideId) {
  try {
    bookRideDB(rideId, user.id);
    showToast('🎉 Ride booked successfully!', 'success');
    loadBookings(); loadStats(); loadAvailableRides();
  } catch (err) { showToast(err.message, 'error'); }
}

function cancelBooking(bookingId) {
  try {
    cancelBookingDB(bookingId, user.id);
    showToast('Booking cancelled', 'info');
    loadBookings();
  } catch (err) { showToast(err.message, 'error'); }
}

function loadProfile() {
  const db = getDB();
  const me = db.users.find(u => u.id === user.id);
  if (!me) return;
  document.getElementById('prof-fname').value = me.firstName || '';
  document.getElementById('prof-lname').value = me.lastName || '';
  document.getElementById('prof-email').value = me.email || '';
  document.getElementById('prof-phone').value = me.phone || '';
}

function saveProfile() {
  try {
    const updated = updateProfile(user.id, {
      firstName: document.getElementById('prof-fname').value,
      lastName: document.getElementById('prof-lname').value,
      phone: document.getElementById('prof-phone').value
    });
    document.getElementById('user-name').textContent = updated.name;
    document.getElementById('user-greet').textContent = updated.firstName;
    showToast('Profile updated!', 'success');
  } catch (err) { showToast(err.message, 'error'); }
}
