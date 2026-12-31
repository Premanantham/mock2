(() => {
  'use strict';

  const auth = window.CookbookAuth;
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const RESEND_COOLDOWN_SECONDS = 15;
  const FAILED_ATTEMPT_SUGGEST_RESET = 3;

  // Views
  const loginView = document.getElementById('login-view');
  const forgotView = document.getElementById('forgot-view');
  const forgotSentView = document.getElementById('forgot-sent-view');

  // Login form elements
  const loginForm = document.getElementById('login-form');
  const loginAlert = document.getElementById('login-alert');
  const loginAlertText = document.getElementById('login-alert-text');
  const alertForgotBtn = document.getElementById('alert-forgot-btn');
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const emailError = document.getElementById('login-email-error');
  const passwordError = document.getElementById('login-password-error');
  const capsWarning = document.getElementById('login-caps');
  const rememberCheckbox = document.getElementById('remember-me');
  const togglePasswordBtn = document.getElementById('toggle-login-password');
  const forgotPasswordBtn = document.getElementById('forgot-password-btn');
  const submitBtn = document.getElementById('login-submit-btn');
  const submitSpinner = document.getElementById('login-spinner');
  const submitLabel = document.getElementById('login-submit-label');
  const fillDemoBtn = document.getElementById('fill-demo-btn');

  // Forgot password elements
  const forgotForm = document.getElementById('forgot-form');
  const backToLoginTop = document.getElementById('back-to-login-top');
  const forgotEmailInput = document.getElementById('forgot-email');
  const forgotEmailError = document.getElementById('forgot-email-error');
  const forgotSubmitBtn = document.getElementById('forgot-submit-btn');
  const forgotSpinner = document.getElementById('forgot-spinner');
  const forgotSubmitLabel = document.getElementById('forgot-submit-label');

  // Forgot sent elements
  const forgotSentEmail = document.getElementById('forgot-sent-email');
  const forgotBackBtn = document.getElementById('forgot-back-btn');
  const resendResetBtn = document.getElementById('resend-reset-btn');

  // Toast elements
  const toastEl = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');
  const toastClose = document.getElementById('toast-close');

  const state = {
    touched: {
      email: false,
      password: false,
      forgotEmail: false,
    },
    submittedLoginOnce: false,
    submittedForgotOnce: false,
    isSigningIn: false,
    isSendingReset: false,
    failedAttempts: 0,
    resetEmailTarget: '',
    resendRemaining: 0,
    resendTimer: null,
    toastTimer: null,
  };

  /* ------------------------------------------------------------
     Helpers
  ------------------------------------------------------------ */
  function setFieldError(inputEl, errorEl, message) {
    if (message) {
      errorEl.textContent = message;
      errorEl.hidden = false;
      if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
    } else {
      errorEl.textContent = '';
      errorEl.hidden = true;
      if (inputEl) inputEl.removeAttribute('aria-invalid');
    }
  }

  function showLoginAlert(message, suggestReset = false) {
    loginAlertText.textContent = message;
    alertForgotBtn.hidden = !suggestReset;
    loginAlert.hidden = false;
  }

  function hideLoginAlert() {
    loginAlertText.textContent = '';
    alertForgotBtn.hidden = true;
    loginAlert.hidden = true;
  }

  function createToastIcon(type) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.3');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');

    if (type === 'success') {
      const polyline = document.createElementNS(svgNS, 'polyline');
      polyline.setAttribute('points', '20 6 9 17 4 12');
      svg.appendChild(polyline);
    } else {
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', '12');
      circle.setAttribute('cy', '12');
      circle.setAttribute('r', '10');
      const line = document.createElementNS(svgNS, 'path');
      line.setAttribute('d', 'M12 16v-4M12 8h.01');
      svg.appendChild(circle);
      svg.appendChild(line);
    }
    return svg;
  }

  function showToast(message, type = 'info') {
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    toastEl.className = `toast toast--${type}`;
    toastIcon.replaceChildren(createToastIcon(type));
    toastMessage.textContent = message;
    toastEl.hidden = false;

    state.toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
      state.toastTimer = null;
    }, 4500);
  }

  function hideToast() {
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    toastEl.hidden = true;
  }

  function showView(target) {
    loginView.hidden = target !== 'login';
    forgotView.hidden = target !== 'forgot';
    forgotSentView.hidden = target !== 'sent';
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (target === 'login') {
      emailInput.focus({ preventScroll: true });
    } else if (target === 'forgot') {
      forgotEmailInput.focus({ preventScroll: true });
    } else if (target === 'sent') {
      forgotSentView.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------
     Validators
  ------------------------------------------------------------ */
  function validateEmailValue(rawValue) {
    const val = String(rawValue || '').trim();
    if (!val) return 'Please enter your email address.';
    if (/\s/.test(val) || !EMAIL_PATTERN.test(val)) {
      return 'Enter a valid email address (for example, name@example.com).';
    }
    return '';
  }

  function validatePasswordValue(val) {
    if (!val) return 'Please enter your password.';
    if (val.length < 6) return 'Password must be at least 6 characters.';
    return '';
  }

  /* ------------------------------------------------------------
     Password Visibility & Caps Lock
  ------------------------------------------------------------ */
  const eyeIcon = togglePasswordBtn.querySelector('.icon-eye');
  const eyeOffIcon = togglePasswordBtn.querySelector('.icon-eye-off');

  togglePasswordBtn.addEventListener('click', () => {
    const reveal = passwordInput.type === 'password';
    passwordInput.type = reveal ? 'text' : 'password';
    togglePasswordBtn.setAttribute('aria-pressed', String(reveal));
    togglePasswordBtn.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
    eyeIcon.hidden = reveal;
    eyeOffIcon.hidden = !reveal;

    passwordInput.focus({ preventScroll: true });
    const end = passwordInput.value.length;
    if (typeof passwordInput.setSelectionRange === 'function') {
      try {
        passwordInput.setSelectionRange(end, end);
      } catch {
        // Ignore selection errors
      }
    }
  });

  const updateCapsLock = (event) => {
    if (typeof event.getModifierState === 'function') {
      capsWarning.hidden = !event.getModifierState('CapsLock');
    }
  };
  passwordInput.addEventListener('keydown', updateCapsLock);
  passwordInput.addEventListener('keyup', updateCapsLock);
  passwordInput.addEventListener('blur', () => {
    capsWarning.hidden = true;
  });

  /* ------------------------------------------------------------
     Live Login Validation
  ------------------------------------------------------------ */
  emailInput.addEventListener('input', () => {
    if (state.touched.email || state.submittedLoginOnce) {
      setFieldError(emailInput, emailError, validateEmailValue(emailInput.value));
    }
    if (!loginAlert.hidden) hideLoginAlert();
  });

  emailInput.addEventListener('blur', () => {
    state.touched.email = true;
    emailInput.value = emailInput.value.trim();
    setFieldError(emailInput, emailError, validateEmailValue(emailInput.value));
  });

  passwordInput.addEventListener('input', () => {
    if (state.touched.password || state.submittedLoginOnce) {
      setFieldError(passwordInput, passwordError, validatePasswordValue(passwordInput.value));
    }
    if (!loginAlert.hidden) hideLoginAlert();
  });

  passwordInput.addEventListener('blur', () => {
    state.touched.password = true;
    setFieldError(passwordInput, passwordError, validatePasswordValue(passwordInput.value));
  });

  /* ------------------------------------------------------------
     Login Submission & Navigation
  ------------------------------------------------------------ */
  function setSigningIn(active, label = 'Signing in…') {
    state.isSigningIn = active;
    submitBtn.disabled = active;
    submitSpinner.hidden = !active;
    submitLabel.textContent = active ? label : 'Sign in to CookbookCloud';
  }

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (state.isSigningIn) return;

    state.submittedLoginOnce = true;
    state.touched.email = true;
    state.touched.password = true;
    emailInput.value = emailInput.value.trim();

    const emailMsg = validateEmailValue(emailInput.value);
    const passwordMsg = validatePasswordValue(passwordInput.value);

    setFieldError(emailInput, emailError, emailMsg);
    setFieldError(passwordInput, passwordError, passwordMsg);

    const invalid = [];
    if (emailMsg) invalid.push(emailInput);
    if (passwordMsg) invalid.push(passwordInput);

    if (invalid.length > 0) {
      const noun = invalid.length === 1 ? 'field' : 'fields';
      showLoginAlert(`Please check ${invalid.length} highlighted ${noun} and try again.`);
      invalid[0].focus();
      return;
    }

    hideLoginAlert();
    setSigningIn(true, 'Signing in…');

    window.setTimeout(() => {
      const result = auth.authenticate(emailInput.value, passwordInput.value);

      if (!result.ok) {
        state.failedAttempts += 1;
        setSigningIn(false);

        const suggestReset = state.failedAttempts >= FAILED_ATTEMPT_SUGGEST_RESET;
        const msg = suggestReset
          ? 'Still having trouble signing in? Your email or password didn’t match any account in this browser.'
          : 'Invalid email or password. Please check your details and try again.';

        showLoginAlert(msg, suggestReset);
        passwordInput.setAttribute('aria-invalid', 'true');
        passwordInput.focus();
        passwordInput.select();
        return;
      }

      auth.startSession(result.user, rememberCheckbox.checked);
      state.failedAttempts = 0;
      submitLabel.textContent = 'Opening your kitchen…';
      showToast('Signed in! Opening your family kitchen…', 'success');

      window.setTimeout(() => {
        window.location.assign('home.html');
      }, 450);
    }, 500);
  });

  /* ------------------------------------------------------------
     Demo Helper & Navigation Links
  ------------------------------------------------------------ */
  fillDemoBtn.addEventListener('click', () => {
    emailInput.value = auth.DEMO_EMAIL;
    passwordInput.value = auth.DEMO_PASSWORD_HINT;
    rememberCheckbox.checked = true;
    setFieldError(emailInput, emailError, '');
    setFieldError(passwordInput, passwordError, '');
    hideLoginAlert();
    showToast('Demo credentials filled. Click Sign in to continue.', 'info');
    submitBtn.focus();
  });

  /* ------------------------------------------------------------
     Forgot Password Flow
  ------------------------------------------------------------ */
  function openForgotPasswordView() {
    hideLoginAlert();
    state.submittedForgotOnce = false;
    state.touched.forgotEmail = false;
    setFieldError(forgotEmailInput, forgotEmailError, '');
    const prefill = emailInput.value.trim();
    if (prefill) {
      forgotEmailInput.value = prefill;
    }
    showView('forgot');
  }

  function clearResendCooldown() {
    if (state.resendTimer) {
      window.clearInterval(state.resendTimer);
      state.resendTimer = null;
    }
    state.resendRemaining = 0;
    resendResetBtn.disabled = false;
    resendResetBtn.textContent = 'Resend reset link';
  }

  function startResendCooldown() {
    clearResendCooldown();
    state.resendRemaining = RESEND_COOLDOWN_SECONDS;
    resendResetBtn.disabled = true;
    resendResetBtn.textContent = `Resend available in ${state.resendRemaining}s`;

    state.resendTimer = window.setInterval(() => {
      state.resendRemaining -= 1;
      if (state.resendRemaining <= 0) {
        clearResendCooldown();
      } else {
        resendResetBtn.textContent = `Resend available in ${state.resendRemaining}s`;
      }
    }, 1000);
  }

  function setSendingReset(active) {
    state.isSendingReset = active;
    forgotSubmitBtn.disabled = active;
    forgotSpinner.hidden = !active;
    forgotSubmitLabel.textContent = active ? 'Preparing reset link…' : 'Send reset link';
  }

  forgotPasswordBtn.addEventListener('click', openForgotPasswordView);
  alertForgotBtn.addEventListener('click', openForgotPasswordView);

  backToLoginTop.addEventListener('click', () => {
    clearResendCooldown();
    showView('login');
  });

  forgotBackBtn.addEventListener('click', () => {
    clearResendCooldown();
    showView('login');
  });

  forgotEmailInput.addEventListener('input', () => {
    if (state.touched.forgotEmail || state.submittedForgotOnce) {
      setFieldError(forgotEmailInput, forgotEmailError, validateEmailValue(forgotEmailInput.value));
    }
  });

  forgotEmailInput.addEventListener('blur', () => {
    state.touched.forgotEmail = true;
    forgotEmailInput.value = forgotEmailInput.value.trim();
    setFieldError(forgotEmailInput, forgotEmailError, validateEmailValue(forgotEmailInput.value));
  });

  forgotForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (state.isSendingReset) return;

    state.submittedForgotOnce = true;
    state.touched.forgotEmail = true;
    forgotEmailInput.value = forgotEmailInput.value.trim();

    const msg = validateEmailValue(forgotEmailInput.value);
    setFieldError(forgotEmailInput, forgotEmailError, msg);
    if (msg) {
      forgotEmailInput.focus();
      return;
    }

    state.resetEmailTarget = forgotEmailInput.value;
    setSendingReset(true);

    window.setTimeout(() => {
      setSendingReset(false);
      forgotSentEmail.textContent = state.resetEmailTarget;
      showView('sent');
      startResendCooldown();
      showToast('Password reset instructions prepared.', 'success');
    }, 480);
  });

  resendResetBtn.addEventListener('click', () => {
    if (state.resendRemaining > 0 || !state.resetEmailTarget) return;
    startResendCooldown();
    showToast(`Reset link re-sent for ${state.resetEmailTarget}.`, 'success');
  });

  toastClose.addEventListener('click', hideToast);

  /* ------------------------------------------------------------
     Initialize Remembered Email & URL Query Hint
  ------------------------------------------------------------ */
  const remembered = auth.getRememberedEmail();
  if (remembered) {
    emailInput.value = remembered;
    rememberCheckbox.checked = true;
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get('email');
    if (emailParam && !emailInput.value) {
      emailInput.value = emailParam.trim();
    }
    if (params.get('signedout') === '1') {
      showToast('You have been signed out safely.', 'info');
    } else if (params.get('registered') === '1') {
      showToast('Account ready! Sign in with your new credentials.', 'success');
    }
  } catch {
    // Ignore query parse failures
  }
})();
