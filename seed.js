const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

// ===== INDIAN DATA SETS =====
const firstNames = {
  male: ['Aarav','Vivaan','Aditya','Vihaan','Arjun','Sai','Reyansh','Ayaan','Krishna','Ishaan','Shaurya','Atharva','Advik','Pranav','Advait','Dhruv','Kabir','Ritvik','Aarush','Kayaan','Darsh','Virat','Rudra','Arnav','Neel','Yash','Rohan','Dev','Karan','Nikhil','Rahul','Deepak','Vikram','Manish','Suresh','Rajesh','Amit','Ankit','Gaurav','Harsh','Mohit','Piyush','Sachin','Tushar','Varun'],
  female: ['Aanya','Diya','Saanvi','Anaya','Myra','Aadhya','Ira','Anika','Priya','Kavitha','Meera','Sneha','Ananya','Ishita','Riya','Pooja','Neha','Shreya','Divya','Tanvi','Nisha','Kriti','Aditi','Swara','Kiara','Zara','Avni','Siya','Mahi','Tara','Jasmine','Lavanya','Bhavna','Charvi','Esha','Gauri','Hina','Jaya','Komal','Lata']
};
const lastNames = ['Sharma','Patel','Kumar','Singh','Reddy','Nair','Joshi','Mehta','Iyer','Gupta','Verma','Rao','Das','Mishra','Tiwari','Pandey','Chauhan','Yadav','Jain','Agarwal','Shah','Bose','Mukherjee','Chatterjee','Banerjee','Pillai','Menon','Kulkarni','Deshmukh','Patil','Deshpande','Hegde','Shetty','Kamath','Bhat','Thakur','Rathore','Rajput','Saxena','Malhotra'];

const cities = {
  'Mumbai': {
    state: 'MH', areas: ['Andheri Station','Bandra Kurla Complex','Dadar TT','Powai Hiranandani','Thane Station','Borivali Station','Malad West','Goregaon East','Chembur','Fort','Churchgate','Nariman Point','Lower Parel','Worli Sea Face','Juhu','Versova','Kandivali East','Ghatkopar','Mulund West','Vikhroli','Airoli IT Park','Vashi Station','Belapur CBD','Kalyan Station','Dombivli MIDC','Panvel Station','Navi Mumbai MIDC','Colaba','Marine Drive','Mahalaxmi','Prabhadevi','Wadala','Kurla Station','Santacruz East','Vileparle West','Jogeshwari East','Oshiwara','Lokhandwala','Andheri East MIDC','Seepz Andheri']
  },
  'Delhi': {
    state: 'DL', areas: ['Connaught Place','Rajiv Chowk','Nehru Place','Saket','Hauz Khas','Dwarka Sector 21','Rohini Sector 3','Janakpuri','Lajpat Nagar','Karol Bagh','Chandni Chowk','India Gate','Pragati Maidan','ITO','Vasant Kunj','Greater Kailash','Defence Colony','South Extension','Green Park','Pitampura','Netaji Subhash Place','Kashmere Gate','Civil Lines','Model Town','Rajouri Garden']
  },
  'Gurugram': {
    state: 'HR', areas: ['Cyber City','Sector 29','Sector 44','MG Road Gurugram','Golf Course Road','Sohna Road','Udyog Vihar','Manesar Industrial','HUDA City Centre','Sector 56','DLF Phase 1','DLF Phase 3','Sector 14','Sector 43']
  },
  'Noida': {
    state: 'UP', areas: ['Sector 62','Sector 18','Sector 125','Sector 63','Sector 16','Film City Noida','Botanical Garden','Greater Noida Expressway','Knowledge Park','Pari Chowk','Sector 137','Techzone 4']
  },
  'Bengaluru': {
    state: 'KA', areas: ['Koramangala','Whitefield IT Park','Electronic City','MG Road Bangalore','Indiranagar','HSR Layout','Marathahalli','Manyata Tech Park','Hebbal','Yelahanka','Jayanagar','JP Nagar','BTM Layout','Silk Board','Bellandur','Sarjapur Road','Devanahalli','KR Puram','Majestic','Brigade Road','Bannerghatta Road','Outer Ring Road','Bagmane Tech Park','RMZ Ecoworld','Embassy Tech Village']
  },
  'Hyderabad': {
    state: 'TS', areas: ['HITEC City','Gachibowli','Madhapur','Kondapur','Banjara Hills','Jubilee Hills','Secunderabad','Kukatpally','Ameerpet','LB Nagar','Dilsukhnagar','Uppal','Begumpet','Somajiguda','Financial District','Nanakramguda','Shamshabad Airport','Miyapur','Manikonda','Tolichowki']
  },
  'Chennai': {
    state: 'TN', areas: ['T Nagar','Anna Nagar','Adyar','Velachery','Guindy','Sholinganallur','OMR Thoraipakkam','Porur','Ambattur','Perungudi','Tambaram','Chromepet','Egmore','Nungambakkam','Mylapore','Thiruvanmiyur','ECR Palavakkam','Tidel Park','SIPCOT IT Park','Siruseri']
  },
  'Pune': {
    state: 'MH', areas: ['Hinjewadi IT Park','Kharadi','Magarpatta City','Shivajinagar','Koregaon Park','Viman Nagar','Baner','Aundh','Wakad','Pimpri-Chinchwad','Hadapsar','Kalyani Nagar','Camp Area','FC Road','JM Road','Deccan Gymkhana','Sinhagad Road','Kothrud','Warje','Bavdhan']
  },
  'Ahmedabad': {
    state: 'GJ', areas: ['SG Highway','Prahlad Nagar','Vastrapur','Satellite','CG Road','Ashram Road','Navrangpura','Paldi','Maninagar','Bopal','Thaltej','Science City','Bodakdev','Ambli Road','Sindhu Bhavan Road','GIFT City Gandhinagar','Infocity Gandhinagar','Sabarmati','Chandkheda','Gota']
  },
  'Kolkata': {
    state: 'WB', areas: ['Salt Lake Sector V','New Town Rajarhat','Park Street','Esplanade','Howrah Station','Dum Dum','Ballygunge','Gariahat','Jadavpur','Kalighat','Alipore','Tollygunge','Sealdah','Barasat','Barrackpore','Bidhannagar','Ruby Hospital','EM Bypass','Science City Kolkata','Eco Park']
  },
  'Jaipur': {
    state: 'RJ', areas: ['C Scheme','Malviya Nagar Jaipur','Vaishali Nagar','Mansarovar','Tonk Road','MI Road','Raja Park','Sitapura Industrial','Sanganer','Jagatpura','Bani Park','Ajmer Road','JLN Marg','Durgapura','Civil Lines Jaipur']
  },
  'Lucknow': {
    state: 'UP', areas: ['Hazratganj','Gomti Nagar','Aliganj','Indira Nagar Lucknow','Mahanagar','Alambagh','Aminabad','Charbagh','Vikas Nagar','Jankipuram','Aashiana','Rajajipuram','Eldeco Udyan','Sushant Golf City','Sahara Hospital Road']
  },
  'Chandigarh': {
    state: 'CH', areas: ['Sector 17','Sector 22','Sector 35','IT Park Chandigarh','Elante Mall','Industrial Area Phase 1','Sector 43','Manimajra','Panchkula Sector 5','Mohali Phase 8','Mohali IT Park','Zirakpur','Sector 8','Sector 44']
  },
  'Kochi': {
    state: 'KL', areas: ['InfoPark Kochi','Kakkanad','Marine Drive Kochi','MG Road Kochi','Edapally','Aluva','Vytilla','Palarivattom','Kaloor','Vyttila Hub','SmartCity Kochi','Kalamassery','Tripunithura','Fort Kochi','Thevara']
  },
  'Indore': {
    state: 'MP', areas: ['Vijay Nagar Indore','Palasia','Sapna Sangeeta','Bhawarkua','Rajwada','IT Park Indore','Super Corridor','AB Road','MG Road Indore','Scheme 78','Scheme 54','Ring Road Indore','Rau','Bengali Square','Nipania']
  }
};

const vehicles = [
  {name:'Maruti Suzuki Swift',type:'hatchback'},{name:'Maruti Suzuki Dzire',type:'sedan'},{name:'Maruti Suzuki Baleno',type:'hatchback'},
  {name:'Maruti Suzuki Ertiga',type:'mpv'},{name:'Maruti Suzuki Brezza',type:'suv'},{name:'Maruti Suzuki Celerio',type:'hatchback'},
  {name:'Hyundai i20',type:'hatchback'},{name:'Hyundai Venue',type:'suv'},{name:'Hyundai Creta',type:'suv'},
  {name:'Hyundai Verna',type:'sedan'},{name:'Hyundai Grand i10 Nios',type:'hatchback'},{name:'Hyundai Alcazar',type:'suv'},
  {name:'Tata Nexon',type:'suv'},{name:'Tata Punch',type:'suv'},{name:'Tata Altroz',type:'hatchback'},
  {name:'Tata Tiago',type:'hatchback'},{name:'Tata Nexon EV',type:'ev'},{name:'Tata Tigor EV',type:'ev'},
  {name:'Honda City',type:'sedan'},{name:'Honda Amaze',type:'sedan'},{name:'Honda Elevate',type:'suv'},
  {name:'Kia Seltos',type:'suv'},{name:'Kia Sonet',type:'suv'},{name:'Kia Carens',type:'mpv'},
  {name:'Toyota Innova Crysta',type:'mpv'},{name:'Toyota Glanza',type:'hatchback'},{name:'Toyota Urban Cruiser Hyryder',type:'suv'},
  {name:'Mahindra XUV700',type:'suv'},{name:'Mahindra Thar',type:'suv'},{name:'Mahindra XUV300',type:'suv'},
  {name:'MG Hector',type:'suv'},{name:'MG Astor',type:'suv'},{name:'MG ZS EV',type:'ev'},
  {name:'Skoda Slavia',type:'sedan'},{name:'VW Taigun',type:'suv'},{name:'VW Virtus',type:'sedan'},
  {name:'Renault Kiger',type:'suv'},{name:'Nissan Magnite',type:'suv'}
];
const colors = ['Pearl White','Midnight Black','Fiery Red','Starlight Blue','Arctic Silver','Titanium Grey','Copper Brown','Royal Gold','Deep Ocean Blue','Forest Green','Burgundy Wine','Champagne Gold','Phantom Black','Blazing Bronze','Cerulean Blue'];

const rideNotes = [
  'AC car, comfortable ride','No smoking please','Music allowed, chill vibes','Punctual departure, please be on time',
  'Ladies welcome','Pet friendly','Luggage space available','Daily commute route','Via highway, faster route',
  'Eco-friendly ride!','Clean car, sanitized daily','Will wait max 5 mins at pickup','Can drop at nearby locations too',
  'Experienced driver, safe ride','Student discount applies','Regular route, very familiar with traffic',
  'Spacious backseat','Charger available in car','Rain or shine, always on time','AC sedan, premium ride',
  'Electric vehicle, zero emissions','Via expressway','Via ring road, avoids traffic','Morning commuter special',
  'Office route, Mon-Fri regular','Weekend special route','Airport route, luggage welcome','Flexible drop points',
  'Carpool regular, 4.9 rated','Women-only ride available',''
];

// ===== HELPERS =====
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function pickN(arr, n) { const s = [...arr].sort(() => Math.random()-0.5); return s.slice(0,n); }
function rand(min,max) { return Math.floor(Math.random()*(max-min+1))+min; }

function genPlate(state) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const num1 = String(rand(1,99)).padStart(2,'0');
  const l1 = letters[rand(0,letters.length-1)] + letters[rand(0,letters.length-1)];
  const num2 = String(rand(1000,9999));
  return `${state} ${num1} ${l1} ${num2}`;
}

function genTime() {
  const hours = [6,7,7,8,8,8,9,9,9,10,10,11,17,17,18,18,19];
  const mins = ['00','15','30','45'];
  const h = pick(hours);
  const m = pick(mins);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h > 12 ? h-12 : h;
  return `${h12}:${m} ${ampm}`;
}

function genDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

function genISO(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(rand(6,20), rand(0,59));
  return d.toISOString();
}

async function seed() {
  console.log('🌱 Seeding RideMate database...\n');
  const hash = await bcrypt.hash('password123', 10);

  const db = { users: [], rides: [], bookings: [] };
  const cityNames = Object.keys(cities);

  // ===== GENERATE USERS (RIDERS) =====
  console.log('👥 Creating riders...');
  for (let i = 1; i <= 50; i++) {
    const isMale = Math.random() > 0.45;
    const fn = pick(isMale ? firstNames.male : firstNames.female);
    const ln = pick(lastNames);
    const city = pick(cityNames);
    db.users.push({
      id: `user-${String(i).padStart(3,'0')}`,
      firstName: fn, lastName: ln, name: `${fn} ${ln}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@gmail.com`,
      phone: `+91 ${rand(70000,99999)} ${rand(10000,99999)}`,
      password: hash, role: 'user',
      city,
      rating: +(4.2 + Math.random()*0.8).toFixed(1),
      totalRides: rand(2,60),
      moneySaved: rand(500,12000),
      co2Saved: +(rand(10,200) + Math.random()*10).toFixed(1),
      createdAt: genISO(-rand(30,365))
    });
  }

  // ===== GENERATE DRIVERS =====
  console.log('🚗 Creating drivers...');
  for (let i = 1; i <= 30; i++) {
    const isMale = Math.random() > 0.35;
    const fn = pick(isMale ? firstNames.male : firstNames.female);
    const ln = pick(lastNames);
    const city = pick(cityNames);
    const v = pick(vehicles);
    const st = cities[city].state;
    db.users.push({
      id: `driver-${String(i).padStart(3,'0')}`,
      firstName: fn, lastName: ln, name: `${fn} ${ln}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}.driver${i}@gmail.com`,
      phone: `+91 ${rand(70000,99999)} ${rand(10000,99999)}`,
      password: hash, role: 'driver',
      city,
      rating: +(4.4 + Math.random()*0.6).toFixed(2),
      totalRides: rand(20,300),
      moneySaved: 0, co2Saved: 0,
      vehicle: v.name, vehicleType: v.type, vehicleColor: pick(colors),
      plate: genPlate(st),
      availableSeats: v.type === 'mpv' ? rand(4,6) : v.type === 'suv' ? rand(3,4) : rand(2,3),
      totalEarnings: rand(5000,60000),
      ridersServed: rand(50,800),
      createdAt: genISO(-rand(60,500))
    });
  }

  const drivers = db.users.filter(u => u.role === 'driver');
  const riders = db.users.filter(u => u.role === 'user');

  // ===== GENERATE RIDES =====
  console.log('🗺️  Creating rides...');
  // Active future rides
  for (let i = 1; i <= 80; i++) {
    const driver = pick(drivers);
    const city = driver.city;
    const areas = cities[city].areas;
    const [from, to] = pickN(areas, 2);
    const dayOffset = rand(1,14);
    db.rides.push({
      id: `ride-${String(i).padStart(3,'0')}`,
      driverId: driver.id,
      driverName: driver.name,
      driverRating: driver.rating,
      vehicle: driver.vehicle,
      vehicleColor: driver.vehicleColor,
      from: `${from}, ${city}`,
      to: `${to}, ${city}`,
      date: genDate(dayOffset),
      time: genTime(),
      totalSeats: driver.availableSeats,
      availableSeats: rand(1, driver.availableSeats),
      price: rand(40,350),
      notes: pick(rideNotes),
      status: 'active',
      createdAt: genISO(-rand(0,3))
    });
  }

  // Completed past rides
  for (let i = 81; i <= 150; i++) {
    const driver = pick(drivers);
    const city = driver.city;
    const areas = cities[city].areas;
    const [from, to] = pickN(areas, 2);
    const dayOffset = -rand(1,60);
    db.rides.push({
      id: `ride-${String(i).padStart(3,'0')}`,
      driverId: driver.id,
      driverName: driver.name,
      driverRating: driver.rating,
      vehicle: driver.vehicle,
      vehicleColor: driver.vehicleColor,
      from: `${from}, ${city}`,
      to: `${to}, ${city}`,
      date: genDate(dayOffset),
      time: genTime(),
      totalSeats: driver.availableSeats,
      availableSeats: 0,
      price: rand(40,300),
      notes: '',
      status: 'completed',
      createdAt: genISO(dayOffset - 2)
    });
  }

  // ===== GENERATE BOOKINGS =====
  console.log('📋 Creating bookings...');
  let bookingCount = 0;

  // Bookings for active rides
  const activeRides = db.rides.filter(r => r.status === 'active');
  for (const ride of activeRides) {
    const booked = ride.totalSeats - ride.availableSeats;
    const bookedRiders = pickN(riders.filter(r => r.city === ride.from.split(', ').pop() || true), Math.min(booked, riders.length));
    for (let j = 0; j < booked && j < bookedRiders.length; j++) {
      bookingCount++;
      db.bookings.push({
        id: `booking-${String(bookingCount).padStart(3,'0')}`,
        rideId: ride.id,
        userId: bookedRiders[j].id,
        userName: bookedRiders[j].name,
        driverId: ride.driverId,
        driverName: ride.driverName,
        from: ride.from, to: ride.to,
        date: ride.date, time: ride.time,
        price: ride.price,
        vehicle: ride.vehicle,
        driverRating: ride.driverRating,
        status: 'confirmed',
        createdAt: genISO(-rand(0,2))
      });
    }
  }

  // Bookings for completed rides
  const completedRides = db.rides.filter(r => r.status === 'completed');
  for (const ride of completedRides) {
    const numBookings = rand(1, ride.totalSeats);
    const bookedRiders = pickN(riders, numBookings);
    for (let j = 0; j < numBookings; j++) {
      bookingCount++;
      const dayOffset = -rand(1,60);
      db.bookings.push({
        id: `booking-${String(bookingCount).padStart(3,'0')}`,
        rideId: ride.id,
        userId: bookedRiders[j].id,
        userName: bookedRiders[j].name,
        driverId: ride.driverId,
        driverName: ride.driverName,
        from: ride.from, to: ride.to,
        date: ride.date, time: ride.time,
        price: ride.price,
        vehicle: ride.vehicle,
        driverRating: ride.driverRating,
        status: 'confirmed',
        createdAt: genISO(dayOffset)
      });
    }
  }

  // A few cancelled bookings
  for (let i = 0; i < 15; i++) {
    bookingCount++;
    const ride = pick(activeRides);
    const rider = pick(riders);
    db.bookings.push({
      id: `booking-${String(bookingCount).padStart(3,'0')}`,
      rideId: ride.id,
      userId: rider.id,
      userName: rider.name,
      driverId: ride.driverId,
      driverName: ride.driverName,
      from: ride.from, to: ride.to,
      date: ride.date, time: ride.time,
      price: ride.price,
      vehicle: ride.vehicle,
      driverRating: ride.driverRating,
      status: 'cancelled',
      createdAt: genISO(-rand(0,5))
    });
  }

  // ===== WRITE DATABASE =====
  const dbPath = path.join(__dirname, 'db.json');
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

  console.log(`
  ✅ Database seeded successfully!
  ─────────────────────────────────
  👥 Riders:     ${riders.length}
  🚗 Drivers:    ${drivers.length}
  🗺️  Rides:      ${db.rides.length} (${activeRides.length} active, ${completedRides.length} completed)
  📋 Bookings:   ${db.bookings.length}
  🏙️  Cities:     ${cityNames.length} (${cityNames.join(', ')})
  ─────────────────────────────────
  🔑 All passwords: password123
  📧 Sample rider:  ${riders[0].email}
  📧 Sample driver: ${drivers[0].email}
  `);
}

seed().catch(console.error);
