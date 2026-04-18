const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'ridemate_secret_key_2026';
const DB_PATH = path.join(__dirname, 'db.json');

// ===== MIDDLEWARE =====
app.use(cors());
app.use(express.json());

// Serve static files from root, html/, css/, js/ folders
app.use(express.static(__dirname));
app.use('/html', express.static(path.join(__dirname, 'html')));
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/js', express.static(path.join(__dirname, 'js')));

// Root route serves index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ===== DATABASE HELPERS =====
function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const initial = { users: [], rides: [], bookings: [] };
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
      return initial;
    }
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
  } catch {
    return { users: [], rides: [], bookings: [] };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// ===== AUTH MIDDLEWARE =====
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token provided' });
  const token = header.split(' ')[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// ==================== AUTH ROUTES ====================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password, role, vehicle, plate, seats } = req.body;
    if (!firstName || !lastName || !email || !password || !role)
      return res.status(400).json({ error: 'All fields are required' });

    const db = readDB();
    if (db.users.find(u => u.email === email))
      return res.status(400).json({ error: 'Email already registered' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: uuidv4(), firstName, lastName, name: `${firstName} ${lastName}`,
      email, phone: phone || '', password: hashedPassword, role,
      rating: 5.0, totalRides: 0, moneySaved: 0, co2Saved: 0,
      createdAt: new Date().toISOString()
    };
    if (role === 'driver') {
      user.vehicle = vehicle || ''; user.plate = plate || '';
      user.availableSeats = parseInt(seats) || 3;
      user.totalEarnings = 0; user.ridersServed = 0;
    }
    db.users.push(user);
    writeDB(db);

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    const { password: _, ...safeUser } = user;
    res.status(201).json({ token, user: safeUser });
  } catch (err) { res.status(500).json({ error: 'Server error: ' + err.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    const db = readDB();
    const user = db.users.find(u => u.email === email);
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json({ error: 'Invalid email or password' });

    if (role && role !== user.role) { user.role = role; writeDB(db); }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) { res.status(500).json({ error: 'Server error: ' + err.message }); }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

app.put('/api/auth/profile', authenticate, (req, res) => {
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });

  const { firstName, lastName, phone, vehicle, plate } = req.body;
  if (firstName) db.users[idx].firstName = firstName;
  if (lastName) db.users[idx].lastName = lastName;
  if (firstName && lastName) db.users[idx].name = `${firstName} ${lastName}`;
  if (phone) db.users[idx].phone = phone;
  if (vehicle) db.users[idx].vehicle = vehicle;
  if (plate) db.users[idx].plate = plate;
  writeDB(db);

  const { password: _, ...safeUser } = db.users[idx];
  res.json(safeUser);
});

// ==================== RIDE ROUTES ====================

app.post('/api/rides', authenticate, (req, res) => {
  const { from, to, date, time, seats, price, notes } = req.body;
  if (!from || !to || !date || !time || !price)
    return res.status(400).json({ error: 'All fields are required' });

  const db = readDB();
  const driver = db.users.find(u => u.id === req.user.id);
  const ride = {
    id: uuidv4(), driverId: req.user.id,
    driverName: driver ? driver.name : 'Unknown',
    driverRating: driver ? driver.rating : 5.0,
    vehicle: driver ? driver.vehicle : '',
    from, to, date, time,
    totalSeats: parseInt(seats) || 3,
    availableSeats: parseInt(seats) || 3,
    price: parseInt(price), notes: notes || '',
    status: 'active', createdAt: new Date().toISOString()
  };
  db.rides.push(ride);
  writeDB(db);
  res.status(201).json(ride);
});

app.get('/api/rides', (req, res) => {
  const db = readDB();
  let rides = db.rides.filter(r => r.status === 'active' && r.availableSeats > 0);
  const { from, to, date } = req.query;
  if (from) rides = rides.filter(r => r.from.toLowerCase().includes(from.toLowerCase()));
  if (to) rides = rides.filter(r => r.to.toLowerCase().includes(to.toLowerCase()));
  if (date) rides = rides.filter(r => r.date === date);
  rides.sort((a, b) => new Date(a.date) - new Date(b.date));
  res.json(rides);
});

app.get('/api/rides/my', authenticate, (req, res) => {
  const db = readDB();
  const rides = db.rides.filter(r => r.driverId === req.user.id);
  rides.forEach(r => {
    r.bookedSeats = db.bookings.filter(b => b.rideId === r.id && b.status === 'confirmed').length;
  });
  rides.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(rides);
});

app.put('/api/rides/:id', authenticate, (req, res) => {
  const db = readDB();
  const idx = db.rides.findIndex(r => r.id === req.params.id && r.driverId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Ride not found' });
  if (req.body.status) db.rides[idx].status = req.body.status;
  writeDB(db);
  res.json(db.rides[idx]);
});

app.delete('/api/rides/:id', authenticate, (req, res) => {
  const db = readDB();
  const idx = db.rides.findIndex(r => r.id === req.params.id && r.driverId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Ride not found' });
  db.rides.splice(idx, 1);
  db.bookings = db.bookings.map(b => { if (b.rideId === req.params.id) b.status = 'cancelled'; return b; });
  writeDB(db);
  res.json({ message: 'Ride deleted' });
});

// ==================== BOOKING ROUTES ====================

app.post('/api/bookings', authenticate, (req, res) => {
  const { rideId } = req.body;
  if (!rideId) return res.status(400).json({ error: 'Ride ID is required' });

  const db = readDB();
  const ride = db.rides.find(r => r.id === rideId);
  if (!ride) return res.status(404).json({ error: 'Ride not found' });
  if (ride.status !== 'active') return res.status(400).json({ error: 'Ride is no longer active' });
  if (ride.availableSeats <= 0) return res.status(400).json({ error: 'No seats available' });
  if (ride.driverId === req.user.id) return res.status(400).json({ error: 'Cannot book your own ride' });

  const existing = db.bookings.find(b => b.rideId === rideId && b.userId === req.user.id && b.status === 'confirmed');
  if (existing) return res.status(400).json({ error: 'Already booked this ride' });

  const rider = db.users.find(u => u.id === req.user.id);
  const booking = {
    id: uuidv4(), rideId, userId: req.user.id,
    userName: rider ? rider.name : 'Unknown',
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
  writeDB(db);
  res.status(201).json(booking);
});

app.get('/api/bookings/my', authenticate, (req, res) => {
  const db = readDB();
  const bookings = db.bookings.filter(b => b.userId === req.user.id);
  bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(bookings);
});

app.get('/api/bookings/driver', authenticate, (req, res) => {
  const db = readDB();
  const bookings = db.bookings.filter(b => b.driverId === req.user.id);
  bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(bookings);
});

app.put('/api/bookings/:id/cancel', authenticate, (req, res) => {
  const db = readDB();
  const idx = db.bookings.findIndex(b => b.id === req.params.id && b.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Booking not found' });
  db.bookings[idx].status = 'cancelled';
  const ride = db.rides.find(r => r.id === db.bookings[idx].rideId);
  if (ride) { ride.availableSeats += 1; if (ride.status === 'full') ride.status = 'active'; }
  writeDB(db);
  res.json(db.bookings[idx]);
});

// ==================== STATS ROUTES ====================

app.get('/api/stats/user', authenticate, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.user.id);
  const bookings = db.bookings.filter(b => b.userId === req.user.id);
  res.json({
    totalRides: user?.totalRides || bookings.filter(b => b.status === 'confirmed').length,
    moneySaved: user?.moneySaved || 0,
    co2Saved: user?.co2Saved || 0,
    rating: user?.rating || 5.0
  });
});

app.get('/api/stats/driver', authenticate, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.user.id);
  const rides = db.rides.filter(r => r.driverId === req.user.id);
  const bookings = db.bookings.filter(b => b.driverId === req.user.id && b.status === 'confirmed');
  const today = new Date().toISOString().split('T')[0];
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];

  res.json({
    totalTrips: rides.length,
    totalEarnings: user?.totalEarnings || 0,
    rating: user?.rating || 5.0,
    ridersServed: user?.ridersServed || 0,
    todayEarnings: bookings.filter(b => b.createdAt?.startsWith(today)).reduce((s, b) => s + (b.price || 0), 0),
    weekEarnings: bookings.filter(b => b.createdAt >= weekAgo).reduce((s, b) => s + (b.price || 0), 0),
    monthEarnings: user?.totalEarnings || 0
  });
});

// ==================== START ====================
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║     🚗 RideMate Server Running      ║
  ║                                      ║
  ║   http://localhost:${PORT}              ║
  ╚══════════════════════════════════════╝
  `);
  readDB();
});
