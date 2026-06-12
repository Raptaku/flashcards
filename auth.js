var currentUser = null;

var authOverlay = document.getElementById('auth-overlay');
var authForm = document.getElementById('auth-form');
var authTitle = document.getElementById('auth-title');
var authEmail = document.getElementById('auth-email');
var authPassword = document.getElementById('auth-password');
var authSubmit = document.getElementById('auth-submit');
var authToggleEl = document.getElementById('auth-toggle');
var authError = document.getElementById('auth-error');
var authSwitchText = document.getElementById('auth-switch-text');
var userMenu = document.getElementById('user-menu');
var userEmail = document.getElementById('user-email');
var signOutBtn = document.getElementById('signout-btn');

var isLogin = true;

function showAuthError(msg) {
  authError.textContent = msg;
  authError.hidden = false;
}

function clearAuthError() {
  authError.textContent = '';
  authError.hidden = true;
}

function toggleAuthMode() {
  isLogin = !isLogin;
  authTitle.textContent = isLogin ? 'Connexion' : 'Inscription';
  authSubmit.textContent = isLogin ? 'Se connecter' : "S'inscrire";
  authSwitchText.textContent = isLogin ? 'Pas encore de compte ?' : 'Deja un compte ?';
  authToggleEl.textContent = isLogin ? 'Creer un compte' : 'Se connecter';
  clearAuthError();
}

authToggleEl.addEventListener('click', toggleAuthMode);

authForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  clearAuthError();

  var email = authEmail.value.trim();
  var password = authPassword.value;

  if (!email || !password) {
    showAuthError('Veuillez remplir tous les champs.');
    return;
  }

  if (!isLogin && password.length < 6) {
    showAuthError('Le mot de passe doit contenir au moins 6 caracteres.');
    return;
  }

  authSubmit.disabled = true;
  authSubmit.textContent = 'Chargement...';

  try {
    var result;
    if (isLogin) {
      result = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
    } else {
      result = await supabaseClient.auth.signUp({ email: email, password: password });
    }

    if (result.error) {
      showAuthError(result.error.message);
      authSubmit.disabled = false;
      authSubmit.textContent = isLogin ? 'Se connecter' : "S'inscrire";
      return;
    }

    if (!isLogin) {
      showAuthError('Inscription reussie ! Verifiez votre email pour confirmer.');
      authSubmit.disabled = false;
      authSubmit.textContent = "S'inscrire";
    }
  } catch (err) {
    showAuthError('Erreur de connexion au serveur.');
    authSubmit.disabled = false;
    authSubmit.textContent = isLogin ? 'Se connecter' : "S'inscrire";
  }
});

signOutBtn.addEventListener('click', async function () {
  await supabaseClient.auth.signOut();
});

function handleSession(session) {
  if (session) {
    currentUser = session.user;
    authOverlay.classList.remove('open');
    userMenu.hidden = false;
    userEmail.textContent = session.user.email;
  } else {
    currentUser = null;
    authOverlay.classList.add('open');
    userMenu.hidden = true;
  }
  if (window.__onAuthChange) {
    window.__onAuthChange(session ? session.user : null);
  }
}

// Check initial session
supabaseClient.auth.getSession().then(function (result) {
  var loadingOverlay = document.getElementById('loading-overlay');
  if (loadingOverlay) loadingOverlay.hidden = true;
  handleSession(result.data.session);
});

// Listen for auth changes
supabaseClient.auth.onAuthStateChange(function (event, session) {
  handleSession(session);
});
