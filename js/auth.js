// ===== AUTH PAGE JS =====
let currentRole = 'user';

// Read URL params
const params = new URLSearchParams(window.location.search);
if (params.get('mode') === 'register') toggleAuthMode('register');
if (params.get('role') === 'driver') setRole('driver');

// Auto-redirect if already logged in
(function() {
  const user = getUser();
  if (user && getToken()) {
    window.location.href = user.role === 'driver' ? 'driver-dashboard.html' : 'user-dashboard.html';
  }
})();

function setRole(role) {
  currentRole = role;
  document.getElementById('role-user').classList.toggle('active', role === 'user');
  document.getElementById('role-driver').classList.toggle('active', role === 'driver');
  const df = document.getElementById('driver-fields');
  if (df) df.classList.toggle('hidden', role === 'user');
}

function toggleAuthMode(mode) {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const title = document.getElementById('auth-title');
  const subtitle = document.getElementById('auth-subtitle');
  if (mode === 'login') {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    title.textContent = 'Welcome Back';
    subtitle.textContent = 'Sign in to continue your journey';
  } else {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    title.textContent = 'Create Account';
    subtitle.textContent = currentRole === 'driver' ? 'Register as a driver partner' : 'Join RideMate today';
  }
}

function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  try {
    const user = loginUser(email, password, currentRole);
    showToast('Welcome back! Signing you in...', 'success');
    setTimeout(() => {
      window.location.href = user.role === 'driver' ? 'driver-dashboard.html' : 'user-dashboard.html';
    }, 600);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function handleRegister(e) {
  e.preventDefault();
  const data = {
    firstName: document.getElementById('reg-fname').value,
    lastName: document.getElementById('reg-lname').value,
    email: document.getElementById('reg-email').value,
    phone: document.getElementById('reg-phone').value,
    password: document.getElementById('reg-password').value,
    role: currentRole
  };
  if (currentRole === 'driver') {
    data.vehicle = document.getElementById('reg-vehicle').value;
    data.plate = document.getElementById('reg-plate').value;
    data.seats = document.getElementById('reg-seats').value;
  }
  try {
    const user = registerUser(data);
    showToast('Account created successfully!', 'success');
    setTimeout(() => {
      window.location.href = user.role === 'driver' ? 'driver-dashboard.html' : 'user-dashboard.html';
    }, 600);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function handleGoogleAuth() {
  showToast('Use email login for demo', 'info');
}
