// ===== RIDEMATE COMMON JS =====
// Works fully offline — uses localStorage as database

// ===== LOCAL DATABASE =====
const DB_KEY = 'ridemate_db';
const AUTH_TOKEN_KEY = 'ridemate_token';
const AUTH_USER_KEY = 'ridemate_user';

function getDB() {
  const raw = localStorage.getItem(DB_KEY);
  if (raw) return JSON.parse(raw);
  // First time — seed with Indian data
  const db = getSeedData();
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

// ===== AUTH STATE =====
function getToken() { return localStorage.getItem(AUTH_TOKEN_KEY); }
function getUser() {
  const u = localStorage.getItem(AUTH_USER_KEY);
  return u ? JSON.parse(u) : null;
}
function saveAuth(user) {
  localStorage.setItem(AUTH_TOKEN_KEY, 'local-token-' + user.id);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}
function clearAuth() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

// ===== SIMPLE HASH (demo only) =====
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return 'h' + Math.abs(hash).toString(36);
}

// ===== AUTH FUNCTIONS =====
function loginUser(email, password, role) {
  const db = getDB();
  const user = db.users.find(u => u.email === email);
  if (!user) throw new Error('Invalid email or password');
  // For seeded users, accept "password123"; for new users, check hash
  if (user.passwordHash && user.passwordHash !== simpleHash(password)) {
    throw new Error('Invalid email or password');
  }
  if (role) user.role = role;
  saveDB(db);
  saveAuth(user);
  return user;
}

function registerUser(data) {
  const db = getDB();
  if (db.users.find(u => u.email === data.email)) {
    throw new Error('Email already registered');
  }
  const user = {
    id: 'u-' + Date.now(),
    firstName: data.firstName,
    lastName: data.lastName,
    name: `${data.firstName} ${data.lastName}`,
    email: data.email,
    phone: data.phone || '',
    passwordHash: simpleHash(data.password),
    role: data.role || 'user',
    rating: 5.0,
    totalRides: 0,
    moneySaved: 0,
    co2Saved: 0,
    createdAt: new Date().toISOString()
  };
  if (data.role === 'driver') {
    user.vehicle = data.vehicle || '';
    user.plate = data.plate || '';
    user.availableSeats = parseInt(data.seats) || 3;
    user.totalEarnings = 0;
    user.ridersServed = 0;
  }
  db.users.push(user);
  saveDB(db);
  saveAuth(user);
  return user;
}

function getUserStats(userId) {
  const db = getDB();
  const user = db.users.find(u => u.id === userId);
  const bookings = db.bookings.filter(b => b.userId === userId && b.status === 'confirmed');
  return {
    totalRides: user?.totalRides || bookings.length,
    moneySaved: user?.moneySaved || 0,
    co2Saved: user?.co2Saved || 0,
    rating: user?.rating || 5.0
  };
}

function getDriverStats(userId) {
  const db = getDB();
  const user = db.users.find(u => u.id === userId);
  const bookings = db.bookings.filter(b => b.driverId === userId && b.status === 'confirmed');
  const today = new Date().toISOString().split('T')[0];
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
  return {
    totalTrips: db.rides.filter(r => r.driverId === userId).length,
    totalEarnings: user?.totalEarnings || 0,
    rating: user?.rating || 5.0,
    ridersServed: user?.ridersServed || 0,
    todayEarnings: bookings.filter(b => (b.createdAt||'').startsWith(today)).reduce((s, b) => s + (b.price||0), 0),
    weekEarnings: bookings.filter(b => (b.createdAt||'') >= weekAgo).reduce((s, b) => s + (b.price||0), 0),
    monthEarnings: user?.totalEarnings || 0
  };
}

function searchRidesDB(from, to, date) {
  const db = getDB();
  let rides = db.rides.filter(r => r.status === 'active' && r.availableSeats > 0);
  if (from) rides = rides.filter(r => r.from.toLowerCase().includes(from.toLowerCase()));
  if (to) rides = rides.filter(r => r.to.toLowerCase().includes(to.toLowerCase()));
  if (date) rides = rides.filter(r => r.date === date);
  return rides.sort((a, b) => new Date(a.date) - new Date(b.date));
}

function getMyBookings(userId) {
  const db = getDB();
  return db.bookings.filter(b => b.userId === userId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getDriverBookings(userId) {
  const db = getDB();
  return db.bookings.filter(b => b.driverId === userId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getMyRides(driverId) {
  const db = getDB();
  const rides = db.rides.filter(r => r.driverId === driverId);
  rides.forEach(r => {
    r.bookedSeats = db.bookings.filter(b => b.rideId === r.id && b.status === 'confirmed').length;
  });
  return rides.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function bookRideDB(rideId, userId) {
  const db = getDB();
  const ride = db.rides.find(r => r.id === rideId);
  if (!ride) throw new Error('Ride not found');
  if (ride.availableSeats <= 0) throw new Error('No seats available');
  if (ride.driverId === userId) throw new Error('Cannot book your own ride');
  const existing = db.bookings.find(b => b.rideId === rideId && b.userId === userId && b.status === 'confirmed');
  if (existing) throw new Error('Already booked this ride');

  const rider = db.users.find(u => u.id === userId);
  const booking = {
    id: 'b-' + Date.now(),
    rideId, userId, userName: rider?.name || 'User',
    driverId: ride.driverId, driverName: ride.driverName,
    from: ride.from, to: ride.to, date: ride.date, time: ride.time,
    price: ride.price, vehicle: ride.vehicle, driverRating: ride.driverRating,
    status: 'confirmed', createdAt: new Date().toISOString()
  };

  ride.availableSeats -= 1;
  if (ride.availableSeats <= 0) ride.status = 'full';
  if (rider) {
    rider.totalRides = (rider.totalRides || 0) + 1;
    rider.moneySaved = (rider.moneySaved || 0) + Math.round(ride.price * 0.6);
    rider.co2Saved = (rider.co2Saved || 0) + 3.5;
  }
  const driver = db.users.find(u => u.id === ride.driverId);
  if (driver) {
    driver.totalEarnings = (driver.totalEarnings || 0) + ride.price;
    driver.ridersServed = (driver.ridersServed || 0) + 1;
  }
  db.bookings.push(booking);
  saveDB(db);
  return booking;
}

function cancelBookingDB(bookingId, userId) {
  const db = getDB();
  const booking = db.bookings.find(b => b.id === bookingId && b.userId === userId);
  if (!booking) throw new Error('Booking not found');
  booking.status = 'cancelled';
  const ride = db.rides.find(r => r.id === booking.rideId);
  if (ride) { ride.availableSeats += 1; if (ride.status === 'full') ride.status = 'active'; }
  saveDB(db);
}

function createRideDB(data, driverId) {
  const db = getDB();
  const driver = db.users.find(u => u.id === driverId);
  const ride = {
    id: 'r-' + Date.now(),
    driverId, driverName: driver?.name || 'Driver',
    driverRating: driver?.rating || 5.0,
    vehicle: driver?.vehicle || '',
    from: data.from, to: data.to, date: data.date, time: data.time,
    totalSeats: parseInt(data.seats) || 3,
    availableSeats: parseInt(data.seats) || 3,
    price: parseInt(data.price),
    notes: data.notes || '',
    status: 'active', createdAt: new Date().toISOString()
  };
  db.rides.push(ride);
  saveDB(db);
  return ride;
}

function updateProfile(userId, data) {
  const db = getDB();
  const user = db.users.find(u => u.id === userId);
  if (!user) throw new Error('User not found');
  if (data.firstName) user.firstName = data.firstName;
  if (data.lastName) user.lastName = data.lastName;
  if (data.firstName && data.lastName) user.name = `${data.firstName} ${data.lastName}`;
  if (data.phone) user.phone = data.phone;
  if (data.vehicle) user.vehicle = data.vehicle;
  if (data.plate) user.plate = data.plate;
  saveDB(db);
  saveAuth(user);
  return user;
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
    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)', maxWidth: '400px'
  });
  document.body.appendChild(toast);
  requestAnimationFrame(() => { toast.style.transform = 'translateY(0)'; toast.style.opacity = '1'; });
  setTimeout(() => { toast.style.transform = 'translateY(20px)'; toast.style.opacity = '0'; setTimeout(() => toast.remove(), 400); }, 3000);
}

// ===== RIDE CARD RENDERER =====
function renderRideCard(ride, type) {
  const isDriver = type === 'driver' || type === 'driver-earning';
  const statusBadge = ride.status === 'confirmed' ? '🟢 Confirmed' :
    ride.status === 'active' ? '🟢 Active' : ride.status === 'full' ? '🔵 Full' :
    ride.status === 'cancelled' ? '🔴 Cancelled' : ride.status === 'completed' ? '✅ Completed' : ride.status;

  let actionBtn = '';
  if (type === 'search') actionBtn = `<button class="btn btn-primary btn-sm" onclick="bookRide('${ride.id}')">Book Seat</button>`;
  else if (type === 'booking' && ride.status === 'confirmed') actionBtn = `<button class="btn btn-outline btn-sm" onclick="cancelBooking('${ride.id}')" style="border-color:#ef4444;color:#ef4444;">Cancel</button>`;

  const seats = type === 'search' ? ride.availableSeats : (ride.totalSeats || '-');
  const bookedInfo = isDriver ? `${ride.bookedSeats || 0}/${ride.totalSeats || '-'}` : seats;
  const driverInfo = !isDriver && ride.driverName ? `🚗 ${ride.driverName} · ⭐ ${ride.driverRating || '5.0'}` : statusBadge;

  return `<div class="ride-card">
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

// ===== SIDEBAR SETUP =====
function setupSidebar() {
  document.querySelectorAll('.sidebar-link[data-section]').forEach(link => {
    link.addEventListener('click', () => {
      const section = link.dataset.section;
      document.querySelectorAll('.main-content > div').forEach(s => s.classList.add('hidden'));
      const target = document.getElementById(`section-${section}`);
      if (target) { target.classList.remove('hidden'); target.classList.add('fade-up'); setTimeout(() => target.classList.remove('fade-up'), 700); }
      document.querySelectorAll('.sidebar-link[data-section]').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      if (typeof onSectionChange === 'function') onSectionChange(section);
    });
  });
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);
}

// ===== AUTH GUARD =====
function requireAuth() {
  const user = getUser();
  if (!user || !getToken()) { window.location.href = 'login.html'; return null; }
  return user;
}

// ===== SEED DATA =====
function getSeedData() {
  const d = (offset) => { const dt = new Date(); dt.setDate(dt.getDate() + offset); return dt.toISOString().split('T')[0]; };
  return {
    users: [
      {id:'d001',firstName:'Rahul',lastName:'Kumar',name:'Rahul Kumar',email:'rahul@gmail.com',phone:'+91 98100 98100',role:'driver',rating:4.95,totalRides:156,moneySaved:0,co2Saved:0,vehicle:'Maruti Suzuki Swift Dzire',plate:'MH 02 CD 5678',availableSeats:3,totalEarnings:28450,ridersServed:412,createdAt:'2025-06-10T07:00:00Z'},
      {id:'d002',firstName:'Deepak',lastName:'Verma',name:'Deepak Verma',email:'deepak@gmail.com',phone:'+91 88990 11223',role:'driver',rating:4.85,totalRides:98,moneySaved:0,co2Saved:0,vehicle:'Hyundai Creta',plate:'DL 01 AB 1234',availableSeats:4,totalEarnings:19800,ridersServed:276,createdAt:'2025-08-22T06:30:00Z'},
      {id:'d003',firstName:'Kavitha',lastName:'Nair',name:'Kavitha Nair',email:'kavitha@gmail.com',phone:'+91 77665 54433',role:'driver',rating:4.9,totalRides:72,moneySaved:0,co2Saved:0,vehicle:'Honda City 5th Gen',plate:'KA 01 MH 9876',availableSeats:3,totalEarnings:14650,ridersServed:198,createdAt:'2025-10-05T08:45:00Z'},
      {id:'d004',firstName:'Arjun',lastName:'Mehta',name:'Arjun Mehta',email:'arjun@gmail.com',phone:'+91 99001 22334',role:'driver',rating:4.7,totalRides:64,moneySaved:0,co2Saved:0,vehicle:'Tata Nexon EV',plate:'GJ 01 ZZ 4567',availableSeats:3,totalEarnings:11200,ridersServed:154,createdAt:'2025-12-18T09:00:00Z'},
      {id:'d005',firstName:'Meera',lastName:'Joshi',name:'Meera Joshi',email:'meera@gmail.com',phone:'+91 85858 74747',role:'driver',rating:4.92,totalRides:110,moneySaved:0,co2Saved:0,vehicle:'Maruti Suzuki Baleno',plate:'MH 04 EF 3210',availableSeats:3,totalEarnings:22300,ridersServed:310,createdAt:'2025-07-14T07:15:00Z'},
      {id:'u001',firstName:'Aarav',lastName:'Sharma',name:'Aarav Sharma',email:'aarav@gmail.com',phone:'+91 98765 43210',role:'user',rating:4.8,totalRides:18,moneySaved:3420,co2Saved:63,createdAt:'2026-01-15T10:30:00Z'},
      {id:'u002',firstName:'Priya',lastName:'Patel',name:'Priya Patel',email:'priya@gmail.com',phone:'+91 87654 32109',role:'user',rating:4.9,totalRides:32,moneySaved:5680,co2Saved:112,createdAt:'2025-11-20T08:00:00Z'},
      {id:'u003',firstName:'Sneha',lastName:'Iyer',name:'Sneha Iyer',email:'sneha@gmail.com',phone:'+91 99887 76655',role:'user',rating:4.7,totalRides:12,moneySaved:1890,co2Saved:42,createdAt:'2026-02-10T14:00:00Z'},
      {id:'u004',firstName:'Ananya',lastName:'Reddy',name:'Ananya Reddy',email:'ananya@gmail.com',phone:'+91 90909 80808',role:'user',rating:5.0,totalRides:45,moneySaved:8200,co2Saved:157.5,createdAt:'2025-09-05T09:15:00Z'},
      {id:'u005',firstName:'Vikram',lastName:'Singh',name:'Vikram Singh',email:'vikram@gmail.com',phone:'+91 70707 60606',role:'user',rating:4.6,totalRides:8,moneySaved:1200,co2Saved:28,createdAt:'2026-03-01T11:30:00Z'}
    ],
    rides: [
      {id:'r001',driverId:'d001',driverName:'Rahul Kumar',driverRating:4.95,vehicle:'Maruti Suzuki Swift Dzire',from:'Andheri Station, Mumbai',to:'Bandra Kurla Complex, Mumbai',date:d(1),time:'08:30 AM',totalSeats:3,availableSeats:2,price:120,notes:'AC car, comfortable ride',status:'active',createdAt:'2026-04-18T10:00:00Z'},
      {id:'r002',driverId:'d002',driverName:'Deepak Verma',driverRating:4.85,vehicle:'Hyundai Creta',from:'Rajiv Chowk, New Delhi',to:'Cyber City, Gurugram',date:d(1),time:'09:00 AM',totalSeats:4,availableSeats:3,price:200,notes:'Comfortable SUV, no smoking',status:'active',createdAt:'2026-04-18T11:00:00Z'},
      {id:'r003',driverId:'d003',driverName:'Kavitha Nair',driverRating:4.9,vehicle:'Honda City 5th Gen',from:'Koramangala, Bengaluru',to:'Whitefield IT Park, Bengaluru',date:d(1),time:'08:00 AM',totalSeats:3,availableSeats:3,price:150,notes:'Punctual, AC sedan',status:'active',createdAt:'2026-04-18T09:30:00Z'},
      {id:'r004',driverId:'d004',driverName:'Arjun Mehta',driverRating:4.7,vehicle:'Tata Nexon EV',from:'SG Highway, Ahmedabad',to:'GIFT City, Gandhinagar',date:d(1),time:'07:45 AM',totalSeats:3,availableSeats:2,price:180,notes:'Electric vehicle, zero emissions!',status:'active',createdAt:'2026-04-18T08:15:00Z'},
      {id:'r005',driverId:'d005',driverName:'Meera Joshi',driverRating:4.92,vehicle:'Maruti Suzuki Baleno',from:'Dadar TT, Mumbai',to:'Powai Hiranandani, Mumbai',date:d(2),time:'09:15 AM',totalSeats:3,availableSeats:3,price:160,notes:'Female driver, ladies welcome',status:'active',createdAt:'2026-04-18T12:00:00Z'},
      {id:'r006',driverId:'d001',driverName:'Rahul Kumar',driverRating:4.95,vehicle:'Maruti Suzuki Swift Dzire',from:'Thane Station, Mumbai',to:'Airoli IT Park, Navi Mumbai',date:d(2),time:'08:00 AM',totalSeats:3,availableSeats:3,price:90,notes:'Daily commute route',status:'active',createdAt:'2026-04-18T13:00:00Z'},
      {id:'r007',driverId:'d002',driverName:'Deepak Verma',driverRating:4.85,vehicle:'Hyundai Creta',from:'Noida Sector 62, UP',to:'Connaught Place, New Delhi',date:d(2),time:'09:30 AM',totalSeats:4,availableSeats:4,price:170,notes:'Via DND Flyway',status:'active',createdAt:'2026-04-18T14:00:00Z'},
      {id:'r008',driverId:'d003',driverName:'Kavitha Nair',driverRating:4.9,vehicle:'Honda City 5th Gen',from:'Electronic City, Bengaluru',to:'MG Road, Bengaluru',date:d(3),time:'08:30 AM',totalSeats:3,availableSeats:2,price:140,notes:'Via Silk Board, start early',status:'active',createdAt:'2026-04-18T15:00:00Z'},
      {id:'r009',driverId:'d005',driverName:'Meera Joshi',driverRating:4.92,vehicle:'Maruti Suzuki Baleno',from:'Churchgate, Mumbai',to:'Nariman Point, Mumbai',date:d(3),time:'09:00 AM',totalSeats:3,availableSeats:1,price:60,notes:'Short ride, quick drop',status:'active',createdAt:'2026-04-18T16:00:00Z'},
      {id:'r010',driverId:'d004',driverName:'Arjun Mehta',driverRating:4.7,vehicle:'Tata Nexon EV',from:'Vastrapur, Ahmedabad',to:'Infocity, Gandhinagar',date:d(3),time:'07:30 AM',totalSeats:3,availableSeats:3,price:160,notes:'EV ride, smooth & silent',status:'active',createdAt:'2026-04-18T17:00:00Z'},
      {id:'r011',driverId:'d001',driverName:'Rahul Kumar',driverRating:4.95,vehicle:'Maruti Suzuki Swift Dzire',from:'Borivali Station, Mumbai',to:'Goregaon Film City, Mumbai',date:d(-1),time:'07:30 AM',totalSeats:3,availableSeats:0,price:100,status:'completed',createdAt:'2026-04-17T08:00:00Z'},
      {id:'r012',driverId:'d002',driverName:'Deepak Verma',driverRating:4.85,vehicle:'Hyundai Creta',from:'Hauz Khas, New Delhi',to:'Nehru Place, New Delhi',date:d(-2),time:'10:00 AM',totalSeats:4,availableSeats:0,price:130,status:'completed',createdAt:'2026-04-16T09:00:00Z'},
      {id:'r013',driverId:'d003',driverName:'Kavitha Nair',driverRating:4.9,vehicle:'Honda City 5th Gen',from:'HSR Layout, Bengaluru',to:'Manyata Tech Park, Bengaluru',date:d(-3),time:'08:15 AM',totalSeats:3,availableSeats:0,price:170,status:'completed',createdAt:'2026-04-15T07:30:00Z'},
      {id:'r014',driverId:'d005',driverName:'Meera Joshi',driverRating:4.92,vehicle:'Maruti Suzuki Baleno',from:'Malad West, Mumbai',to:'Andheri East, Mumbai',date:d(-4),time:'08:45 AM',totalSeats:3,availableSeats:0,price:80,status:'completed',createdAt:'2026-04-14T10:00:00Z'},
      {id:'r015',driverId:'d002',driverName:'Deepak Verma',driverRating:4.85,vehicle:'Hyundai Creta',from:'Saket, New Delhi',to:'Aerocity, New Delhi',date:d(4),time:'06:30 AM',totalSeats:4,availableSeats:4,price:250,notes:'Airport drop, luggage space',status:'active',createdAt:'2026-04-19T06:00:00Z'},
      {id:'r016',driverId:'d003',driverName:'Kavitha Nair',driverRating:4.9,vehicle:'Honda City 5th Gen',from:'Indiranagar, Bengaluru',to:'Marathahalli, Bengaluru',date:d(4),time:'08:00 AM',totalSeats:3,availableSeats:3,price:110,notes:'Via Old Airport Road',status:'active',createdAt:'2026-04-19T07:00:00Z'},
      {id:'r017',driverId:'d005',driverName:'Meera Joshi',driverRating:4.92,vehicle:'Maruti Suzuki Baleno',from:'Chembur, Mumbai',to:'Fort, Mumbai',date:d(5),time:'08:00 AM',totalSeats:3,availableSeats:3,price:130,notes:'Via Eastern Freeway',status:'active',createdAt:'2026-04-19T09:00:00Z'},
      {id:'r018',driverId:'d001',driverName:'Rahul Kumar',driverRating:4.95,vehicle:'Maruti Suzuki Swift Dzire',from:'Kalyan Station, Mumbai',to:'Dombivli MIDC, Mumbai',date:d(5),time:'07:15 AM',totalSeats:3,availableSeats:3,price:60,notes:'Short distance daily ride',status:'active',createdAt:'2026-04-19T10:00:00Z'},
      {id:'r019',driverId:'d004',driverName:'Arjun Mehta',driverRating:4.7,vehicle:'Tata Nexon EV',from:'Paldi, Ahmedabad',to:'Science City, Ahmedabad',date:d(4),time:'09:15 AM',totalSeats:3,availableSeats:2,price:90,notes:'Short commute, eco-friendly',status:'active',createdAt:'2026-04-19T08:00:00Z'},
      {id:'r020',driverId:'d001',driverName:'Rahul Kumar',driverRating:4.95,vehicle:'Maruti Suzuki Swift Dzire',from:'Vashi Station, Navi Mumbai',to:'Belapur CBD, Navi Mumbai',date:d(-5),time:'09:00 AM',totalSeats:3,availableSeats:0,price:70,status:'completed',createdAt:'2026-04-13T08:00:00Z'}
    ],
    bookings: [
      {id:'b001',rideId:'r001',userId:'u001',userName:'Aarav Sharma',driverId:'d001',driverName:'Rahul Kumar',from:'Andheri Station, Mumbai',to:'Bandra Kurla Complex, Mumbai',date:d(1),time:'08:30 AM',price:120,vehicle:'Maruti Suzuki Swift Dzire',driverRating:4.95,status:'confirmed',createdAt:'2026-04-18T18:00:00Z'},
      {id:'b002',rideId:'r002',userId:'u002',userName:'Priya Patel',driverId:'d002',driverName:'Deepak Verma',from:'Rajiv Chowk, New Delhi',to:'Cyber City, Gurugram',date:d(1),time:'09:00 AM',price:200,vehicle:'Hyundai Creta',driverRating:4.85,status:'confirmed',createdAt:'2026-04-18T17:30:00Z'},
      {id:'b003',rideId:'r004',userId:'u003',userName:'Sneha Iyer',driverId:'d004',driverName:'Arjun Mehta',from:'SG Highway, Ahmedabad',to:'GIFT City, Gandhinagar',date:d(1),time:'07:45 AM',price:180,vehicle:'Tata Nexon EV',driverRating:4.7,status:'confirmed',createdAt:'2026-04-18T16:00:00Z'},
      {id:'b004',rideId:'r008',userId:'u004',userName:'Ananya Reddy',driverId:'d003',driverName:'Kavitha Nair',from:'Electronic City, Bengaluru',to:'MG Road, Bengaluru',date:d(3),time:'08:30 AM',price:140,vehicle:'Honda City 5th Gen',driverRating:4.9,status:'confirmed',createdAt:'2026-04-18T19:00:00Z'},
      {id:'b005',rideId:'r009',userId:'u002',userName:'Priya Patel',driverId:'d005',driverName:'Meera Joshi',from:'Churchgate, Mumbai',to:'Nariman Point, Mumbai',date:d(3),time:'09:00 AM',price:60,vehicle:'Maruti Suzuki Baleno',driverRating:4.92,status:'confirmed',createdAt:'2026-04-18T20:00:00Z'},
      {id:'b006',rideId:'r009',userId:'u005',userName:'Vikram Singh',driverId:'d005',driverName:'Meera Joshi',from:'Churchgate, Mumbai',to:'Nariman Point, Mumbai',date:d(3),time:'09:00 AM',price:60,vehicle:'Maruti Suzuki Baleno',driverRating:4.92,status:'confirmed',createdAt:'2026-04-18T20:30:00Z'},
      {id:'b007',rideId:'r011',userId:'u001',userName:'Aarav Sharma',driverId:'d001',driverName:'Rahul Kumar',from:'Borivali Station, Mumbai',to:'Goregaon Film City, Mumbai',date:d(-1),time:'07:30 AM',price:100,vehicle:'Maruti Suzuki Swift Dzire',driverRating:4.95,status:'confirmed',createdAt:'2026-04-17T12:00:00Z'},
      {id:'b008',rideId:'r012',userId:'u004',userName:'Ananya Reddy',driverId:'d002',driverName:'Deepak Verma',from:'Hauz Khas, New Delhi',to:'Nehru Place, New Delhi',date:d(-2),time:'10:00 AM',price:130,vehicle:'Hyundai Creta',driverRating:4.85,status:'confirmed',createdAt:'2026-04-16T14:00:00Z'},
      {id:'b009',rideId:'r019',userId:'u005',userName:'Vikram Singh',driverId:'d004',driverName:'Arjun Mehta',from:'Paldi, Ahmedabad',to:'Science City, Ahmedabad',date:d(4),time:'09:15 AM',price:90,vehicle:'Tata Nexon EV',driverRating:4.7,status:'confirmed',createdAt:'2026-04-19T08:30:00Z'}
    ]
  };
}
