(() => {
  'use strict';

  const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
  const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u;
  const FAMILY_PATTERN = /^[\p{L}\p{M}\d][\p{L}\p{M}\d\s'&.,-]*$/u;

  // DOM references
  const form = document.getElementById('registration-form');
  const registrationView = document.getElementById('registration-view');
  const successView = document.getElementById('success-view');
  const errorSummary = document.getElementById('form-error-summary');
  const errorSummaryText = document.getElementById('form-error-summary-text');

  // Photo upload controls
  const photoDropzone = document.getElementById('photo-dropzone');
  const photoInput = document.getElementById('profile-photo');
  const uploadPhotoBtn = document.getElementById('upload-photo-btn');
  const uploadPhotoLabel = document.getElementById('upload-photo-label');
  const removePhotoBtn = document.getElementById('remove-photo-btn');
  const avatarPreview = document.getElementById('avatar-preview');
  const avatarInitials = document.getElementById('avatar-initials');
  const avatarImage = document.getElementById('avatar-image');
  const photoFilename = document.getElementById('photo-filename');
  const photoError = document.getElementById('photo-error');

  // Text & password inputs
  const fullNameInput = document.getElementById('full-name');
  const familyNameInput = document.getElementById('family-name');
  const familyNameHint = document.getElementById('family-name-hint');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirm-password');

  // Inline error & feedback elements
  const fullNameError = document.getElementById('full-name-error');
  const familyNameError = document.getElementById('family-name-error');
  const emailError = document.getElementById('email-error');
  const passwordError = document.getElementById('password-error');
  const confirmPasswordError = document.getElementById('confirm-password-error');
  const confirmMatchFeedback = document.getElementById('confirm-match-feedback');
  const passwordCaps = document.getElementById('password-caps');
  const confirmCaps = document.getElementById('confirm-caps');

  // Strength meter & checklist
  const strengthBars = document.querySelector('.strength-bars');
  const strengthLabel = document.getElementById('strength-label');
  const requirementItems = Array.from(document.querySelectorAll('#password-requirements li'));

  // Password toggles
  const togglePasswordBtn = document.getElementById('toggle-password');
  const toggleConfirmBtn = document.getElementById('toggle-confirm-password');

  // Submit & secondary buttons
  const submitBtn = document.getElementById('submit-btn');
  const submitSpinner = document.getElementById('submit-spinner');
  const submitLabel = document.getElementById('submit-label');

  // Success view elements
  const successHeading = document.getElementById('success-heading');
  const summaryInitials = document.getElementById('summary-initials');
  const summaryPhoto = document.getElementById('summary-photo');
  const summaryName = document.getElementById('summary-name');
  const summaryEmail = document.getElementById('summary-email');
  const summaryFamily = document.getElementById('summary-family');
  const summaryPhotoStatus = document.getElementById('summary-photo-status');
  const onboardingShelfText = document.getElementById('onboarding-shelf-text');
  const goToLoginBtn = document.getElementById('go-to-login-btn');
  const registerAnotherBtn = document.getElementById('register-another-btn');
  const copyShelfBtn = document.getElementById('copy-shelf-btn');

  // Toast elements
  const toastEl = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');
  const toastClose = document.getElementById('toast-close');

  // State
  const state = {
    touched: {
      fullName: false,
      familyName: false,
      email: false,
      password: false,
      confirmPassword: false,
    },
    submittedOnce: false,
    isSubmitting: false,
    photoDataUrl: null,
    photoName: '',
    photoErrorMsg: '',
    registeredFamilyName: '',
    toastTimer: null,
  };

  /* ------------------------------------------------------------
     Helpers
  ------------------------------------------------------------ */
  function computeInitials(name) {
    const cleaned = name.trim().replace(/\s+/g, ' ');
    if (!cleaned) return 'CC';
    const parts = cleaned.split(' ').filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function evaluatePasswordRules(value) {
    return {
      length: value.length >= 8,
      upper: /[A-Z]/.test(value),
      lower: /[a-z]/.test(value),
      number: /\d/.test(value),
      special: /[^A-Za-z0-9\s]/.test(value),
    };
  }

  function computeStrength(value, rules) {
    if (!value) {
      return { level: 0, text: 'Strength: —' };
    }
    const passed = Object.values(rules).filter(Boolean).length;
    if (value.length < 6 || passed <= 2) {
      return { level: 1, text: 'Strength: Weak' };
    }
    if (passed === 3) {
      return { level: 2, text: 'Strength: Fair' };
    }
    if (passed === 4) {
      return { level: 3, text: 'Strength: Good' };
    }
    return value.length >= 12
      ? { level: 4, text: 'Strength: Very strong' }
      : { level: 4, text: 'Strength: Strong' };
  }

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
      const line1 = document.createElementNS(svgNS, 'path');
      line1.setAttribute('d', 'M12 16v-4M12 8h.01');
      svg.appendChild(circle);
      svg.appendChild(line1);
    }
    return svg;
  }

  function showToast(message, type = 'info') {
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
    }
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

  /* ------------------------------------------------------------
     Validators
  ------------------------------------------------------------ */
  function validateFullName() {
    const val = fullNameInput.value.trim();
    if (!val) return 'Please enter your full name.';
    if (val.length < 2) return 'Full name must be at least 2 characters.';
    if (!NAME_PATTERN.test(val)) {
      return 'Use letters, spaces, hyphens, or apostrophes only.';
    }
    return '';
  }

  function validateFamilyName() {
    const val = familyNameInput.value.trim();
    if (!val) return 'Please enter your family or kitchen name.';
    if (val.length < 2) return 'Family name must be at least 2 characters.';
    if (!FAMILY_PATTERN.test(val)) {
      return 'Please avoid special symbols in your family name.';
    }
    return '';
  }

  function validateEmail() {
    const val = emailInput.value.trim();
    if (!val) return 'Please enter your email address.';
    if (/\s/.test(val) || !EMAIL_PATTERN.test(val)) {
      return 'Enter a valid email address (for example, name@example.com).';
    }
    return '';
  }

  function validatePassword() {
    const val = passwordInput.value;
    if (!val) return 'Please create a password.';
    const rules = evaluatePasswordRules(val);
    const missing = [];
    if (!rules.length) missing.push('8+ characters');
    if (!rules.upper) missing.push('an uppercase letter');
    if (!rules.lower) missing.push('a lowercase letter');
    if (!rules.number) missing.push('a number');
    if (!rules.special) missing.push('a special character');
    if (missing.length > 0) {
      return `Password needs ${missing.join(', ')}.`;
    }
    return '';
  }

  function validateConfirmPassword() {
    const val = confirmPasswordInput.value;
    if (!val) return 'Please confirm your password.';
    if (val !== passwordInput.value) {
      return 'Passwords do not match. Please re-enter the same password.';
    }
    return '';
  }

  function updatePasswordStrengthUI() {
    const val = passwordInput.value;
    const rules = evaluatePasswordRules(val);
    const strength = computeStrength(val, rules);

    strengthBars.setAttribute('data-level', String(strength.level));
    strengthLabel.setAttribute('data-level', String(strength.level));
    strengthLabel.textContent = strength.text;

    requirementItems.forEach((item) => {
      const ruleName = item.getAttribute('data-rule');
      item.classList.toggle('is-met', Boolean(rules[ruleName]));
    });
  }

  function updateConfirmMatchUI() {
    const pwd = passwordInput.value;
    const confirm = confirmPasswordInput.value;
    const matches = Boolean(pwd) && Boolean(confirm) && pwd === confirm;
    confirmMatchFeedback.hidden = !matches;
  }

  function updateAvatarPreview() {
    avatarInitials.textContent = computeInitials(fullNameInput.value);
    if (state.photoDataUrl) {
      avatarImage.src = state.photoDataUrl;
      avatarImage.hidden = false;
      avatarInitials.hidden = true;
      uploadPhotoLabel.textContent = 'Change photo';
      removePhotoBtn.hidden = false;
    } else {
      avatarImage.removeAttribute('src');
      avatarImage.hidden = true;
      avatarInitials.hidden = false;
      uploadPhotoLabel.textContent = 'Upload photo';
      removePhotoBtn.hidden = true;
      photoFilename.textContent = 'Add a friendly face to your kitchen profile';
    }
  }

  function updateFamilyPreview() {
    const val = familyNameInput.value.trim();
    if (val) {
      familyNameHint.textContent = `Shelf preview: ${val}`;
      familyNameHint.classList.add('is-preview');
    } else {
      familyNameHint.textContent = 'Used as your shared cookbook shelf name.';
      familyNameHint.classList.remove('is-preview');
    }
  }

  function validateFieldAndRender(fieldKey) {
    switch (fieldKey) {
      case 'fullName': {
        const msg = validateFullName();
        setFieldError(fullNameInput, fullNameError, msg);
        return msg;
      }
      case 'familyName': {
        const msg = validateFamilyName();
        setFieldError(familyNameInput, familyNameError, msg);
        return msg;
      }
      case 'email': {
        const msg = validateEmail();
        setFieldError(emailInput, emailError, msg);
        return msg;
      }
      case 'password': {
        const msg = validatePassword();
        setFieldError(passwordInput, passwordError, msg);
        return msg;
      }
      case 'confirmPassword': {
        const msg = validateConfirmPassword();
        setFieldError(confirmPasswordInput, confirmPasswordError, msg);
        return msg;
      }
      default:
        return '';
    }
  }

  function refreshErrorSummaryIfNeeded() {
    if (!state.submittedOnce) return;
    const errors = [
      state.photoErrorMsg,
      validateFullName(),
      validateFamilyName(),
      validateEmail(),
      validatePassword(),
      validateConfirmPassword(),
    ].filter(Boolean);

    if (errors.length === 0) {
      errorSummary.hidden = true;
      errorSummaryText.textContent = '';
    } else {
      const noun = errors.length === 1 ? 'field' : 'fields';
      errorSummaryText.textContent = `Please review ${errors.length} highlighted ${noun} before creating your account.`;
      errorSummary.hidden = false;
    }
  }

  /* ------------------------------------------------------------
     Password Visibility Toggle
  ------------------------------------------------------------ */
  function wirePasswordToggle(buttonEl, inputEl, fieldLabel) {
    const eyeIcon = buttonEl.querySelector('.icon-eye');
    const eyeOffIcon = buttonEl.querySelector('.icon-eye-off');

    buttonEl.addEventListener('click', () => {
      const reveal = inputEl.type === 'password';
      inputEl.type = reveal ? 'text' : 'password';
      buttonEl.setAttribute('aria-pressed', String(reveal));
      buttonEl.setAttribute('aria-label', reveal ? `Hide ${fieldLabel}` : `Show ${fieldLabel}`);
      eyeIcon.hidden = reveal;
      eyeOffIcon.hidden = !reveal;

      // Preserve focus cleanly so keyboard users keep typing effortlessly
      inputEl.focus({ preventScroll: true });
      const end = inputEl.value.length;
      if (typeof inputEl.setSelectionRange === 'function') {
        try {
          inputEl.setSelectionRange(end, end);
        } catch {
          // Ignore selection errors on unsupported input states
        }
      }
    });
  }

  function wireCapsLockHint(inputEl, warningEl) {
    const update = (event) => {
      if (typeof event.getModifierState === 'function') {
        warningEl.hidden = !event.getModifierState('CapsLock');
      }
    };
    inputEl.addEventListener('keydown', update);
    inputEl.addEventListener('keyup', update);
    inputEl.addEventListener('blur', () => {
      warningEl.hidden = true;
    });
  }

  /* ------------------------------------------------------------
     Profile Photo Validation & Preview
  ------------------------------------------------------------ */
  function clearPhotoError() {
    state.photoErrorMsg = '';
    photoDropzone.classList.remove('has-error');
    setFieldError(photoInput, photoError, '');
  }

  function setPhotoError(msg) {
    state.photoErrorMsg = msg;
    photoDropzone.classList.add('has-error');
    setFieldError(photoInput, photoError, msg);
    refreshErrorSummaryIfNeeded();
  }

  function handleSelectedPhoto(file) {
    if (!file) return;

    clearPhotoError();

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      photoInput.value = '';
      setPhotoError('Please choose a JPG, PNG, or WebP image file.');
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      photoInput.value = '';
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      setPhotoError(`This image is ${mb} MB. Please choose a photo under 5 MB.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const imgProbe = new Image();
      imgProbe.onload = () => {
        state.photoDataUrl = dataUrl;
        state.photoName = file.name;
        const sizeLabel = file.size < 1024 * 1024
          ? `${Math.max(1, Math.round(file.size / 1024))} KB`
          : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
        photoFilename.textContent = `${file.name} (${sizeLabel})`;
        updateAvatarPreview();
        refreshErrorSummaryIfNeeded();
      };
      imgProbe.onerror = () => {
        photoInput.value = '';
        setPhotoError('We could not read that image file. Try a different JPG, PNG, or WebP.');
      };
      imgProbe.src = dataUrl;
    };
    reader.onerror = () => {
      photoInput.value = '';
      setPhotoError('Unable to load the selected file. Please try again.');
    };
    reader.readAsDataURL(file);
  }

  function clearPhotoSelection() {
    state.photoDataUrl = null;
    state.photoName = '';
    photoInput.value = '';
    clearPhotoError();
    updateAvatarPreview();
    refreshErrorSummaryIfNeeded();
  }

  avatarPreview.addEventListener('click', (event) => {
    event.stopPropagation();
    photoInput.click();
  });

  uploadPhotoBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    photoInput.click();
  });

  removePhotoBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    clearPhotoSelection();
    uploadPhotoBtn.focus();
  });

  photoInput.addEventListener('change', () => {
    const file = photoInput.files && photoInput.files[0];
    if (file) handleSelectedPhoto(file);
  });

  photoDropzone.addEventListener('keydown', (event) => {
    if (event.target !== photoDropzone) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      photoInput.click();
    }
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    photoDropzone.addEventListener(evt, (event) => {
      event.preventDefault();
      event.stopPropagation();
      photoDropzone.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    photoDropzone.addEventListener(evt, (event) => {
      event.preventDefault();
      event.stopPropagation();
      photoDropzone.classList.remove('is-dragover');
    });
  });

  photoDropzone.addEventListener('drop', (event) => {
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) handleSelectedPhoto(file);
  });

  /* ------------------------------------------------------------
     Live Field Wiring
  ------------------------------------------------------------ */
  fullNameInput.addEventListener('input', () => {
    updateAvatarPreview();
    if (state.touched.fullName || state.submittedOnce) {
      validateFieldAndRender('fullName');
      refreshErrorSummaryIfNeeded();
    }
  });

  fullNameInput.addEventListener('blur', () => {
    state.touched.fullName = true;
    fullNameInput.value = fullNameInput.value.trim();
    updateAvatarPreview();
    validateFieldAndRender('fullName');
    refreshErrorSummaryIfNeeded();
  });

  familyNameInput.addEventListener('input', () => {
    updateFamilyPreview();
    if (state.touched.familyName || state.submittedOnce) {
      validateFieldAndRender('familyName');
      refreshErrorSummaryIfNeeded();
    }
  });

  familyNameInput.addEventListener('blur', () => {
    state.touched.familyName = true;
    familyNameInput.value = familyNameInput.value.trim();
    updateFamilyPreview();
    validateFieldAndRender('familyName');
    refreshErrorSummaryIfNeeded();
  });

  emailInput.addEventListener('input', () => {
    if (state.touched.email || state.submittedOnce) {
      validateFieldAndRender('email');
      refreshErrorSummaryIfNeeded();
    }
  });

  emailInput.addEventListener('blur', () => {
    state.touched.email = true;
    emailInput.value = emailInput.value.trim();
    validateFieldAndRender('email');
    refreshErrorSummaryIfNeeded();
  });

  passwordInput.addEventListener('input', () => {
    updatePasswordStrengthUI();
    updateConfirmMatchUI();
    if (state.touched.password || state.submittedOnce) {
      validateFieldAndRender('password');
    }
    if (state.touched.confirmPassword || state.submittedOnce) {
      validateFieldAndRender('confirmPassword');
    }
    refreshErrorSummaryIfNeeded();
  });

  passwordInput.addEventListener('blur', () => {
    state.touched.password = true;
    validateFieldAndRender('password');
    refreshErrorSummaryIfNeeded();
  });

  confirmPasswordInput.addEventListener('input', () => {
    updateConfirmMatchUI();
    if (state.touched.confirmPassword || state.submittedOnce) {
      validateFieldAndRender('confirmPassword');
      refreshErrorSummaryIfNeeded();
    }
  });

  confirmPasswordInput.addEventListener('blur', () => {
    state.touched.confirmPassword = true;
    validateFieldAndRender('confirmPassword');
    refreshErrorSummaryIfNeeded();
  });

  wirePasswordToggle(togglePasswordBtn, passwordInput, 'password');
  wirePasswordToggle(toggleConfirmBtn, confirmPasswordInput, 'confirm password');
  wireCapsLockHint(passwordInput, passwordCaps);
  wireCapsLockHint(confirmPasswordInput, confirmCaps);

  /* ------------------------------------------------------------
     Submission & Success View
  ------------------------------------------------------------ */
  function setSubmitting(submitting) {
    state.isSubmitting = submitting;
    submitBtn.disabled = submitting;
    submitSpinner.hidden = !submitting;
    submitLabel.textContent = submitting ? 'Creating your account…' : 'Create CookbookCloud Account';
  }

  function showSuccessView() {
    const fullName = fullNameInput.value.trim();
    const firstName = fullName.split(/\s+/)[0] || fullName;
    const familyName = familyNameInput.value.trim();
    const email = emailInput.value.trim();

    state.registeredFamilyName = familyName;

    if (window.CookbookAuth && typeof window.CookbookAuth.saveRegisteredUser === 'function') {
      window.CookbookAuth.saveRegisteredUser({
        fullName,
        familyName,
        email,
        password: passwordInput.value,
        photoDataUrl: state.photoDataUrl,
      });
    }

    if (goToLoginBtn) {
      goToLoginBtn.setAttribute('href', `login.html?registered=1&email=${encodeURIComponent(email)}`);
    }

    successHeading.textContent = `Welcome to CookbookCloud, ${firstName}!`;
    summaryName.textContent = fullName;
    summaryEmail.textContent = email;
    summaryFamily.textContent = familyName;
    onboardingShelfText.textContent = `Family shelf ready: ${familyName}`;

    summaryInitials.textContent = computeInitials(fullName);
    if (state.photoDataUrl) {
      summaryPhoto.src = state.photoDataUrl;
      summaryPhoto.hidden = false;
      summaryInitials.hidden = true;
      summaryPhotoStatus.textContent = 'Photo added';
    } else {
      summaryPhoto.removeAttribute('src');
      summaryPhoto.hidden = true;
      summaryInitials.hidden = false;
      summaryPhotoStatus.textContent = 'Using initials';
    }

    registrationView.hidden = true;
    successView.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    successView.focus({ preventScroll: true });

    showToast('Registration successful! Your family account is ready.', 'success');
  }

  function resetToFormView() {
    form.reset();
    state.submittedOnce = false;
    state.isSubmitting = false;
    state.registeredFamilyName = '';
    Object.keys(state.touched).forEach((key) => {
      state.touched[key] = false;
    });

    // Reset password visibility back to masked
    [
      { btn: togglePasswordBtn, input: passwordInput, label: 'password' },
      { btn: toggleConfirmBtn, input: confirmPasswordInput, label: 'confirm password' },
    ].forEach(({ btn, input, label }) => {
      input.type = 'password';
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', `Show ${label}`);
      btn.querySelector('.icon-eye').hidden = false;
      btn.querySelector('.icon-eye-off').hidden = true;
    });

    clearPhotoSelection();
    [
      [fullNameInput, fullNameError],
      [familyNameInput, familyNameError],
      [emailInput, emailError],
      [passwordInput, passwordError],
      [confirmPasswordInput, confirmPasswordError],
    ].forEach(([input, err]) => setFieldError(input, err, ''));

    errorSummary.hidden = true;
    errorSummaryText.textContent = '';
    confirmMatchFeedback.hidden = true;
    passwordCaps.hidden = true;
    confirmCaps.hidden = true;
    updatePasswordStrengthUI();
    updateFamilyPreview();
    setSubmitting(false);

    successView.hidden = true;
    registrationView.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fullNameInput.focus({ preventScroll: true });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (state.isSubmitting) return;

    state.submittedOnce = true;
    Object.keys(state.touched).forEach((key) => {
      state.touched[key] = true;
    });

    // Trim text values before final validation
    fullNameInput.value = fullNameInput.value.trim();
    familyNameInput.value = familyNameInput.value.trim();
    emailInput.value = emailInput.value.trim();
    updateAvatarPreview();
    updateFamilyPreview();

    const fieldChecks = [
      { el: photoDropzone, msg: state.photoErrorMsg },
      { el: fullNameInput, msg: validateFieldAndRender('fullName') },
      { el: familyNameInput, msg: validateFieldAndRender('familyName') },
      { el: emailInput, msg: validateFieldAndRender('email') },
      { el: passwordInput, msg: validateFieldAndRender('password') },
      { el: confirmPasswordInput, msg: validateFieldAndRender('confirmPassword') },
    ];

    const invalid = fieldChecks.filter((entry) => Boolean(entry.msg));
    if (invalid.length > 0) {
      refreshErrorSummaryIfNeeded();
      invalid[0].el.focus();
      if (typeof invalid[0].el.scrollIntoView === 'function') {
        invalid[0].el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    errorSummary.hidden = true;
    setSubmitting(true);

    // Brief async transition for realistic registration feedback
    window.setTimeout(() => {
      setSubmitting(false);
      showSuccessView();
    }, 550);
  });

  /* ------------------------------------------------------------
     Secondary Actions
  ------------------------------------------------------------ */
  registerAnotherBtn.addEventListener('click', () => {
    resetToFormView();
  });

  copyShelfBtn.addEventListener('click', async () => {
    const shelfName = state.registeredFamilyName;
    if (!shelfName) return;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shelfName);
        showToast(`Copied "${shelfName}" to clipboard.`, 'success');
      } else {
        showToast(`Shelf name: ${shelfName}`, 'info');
      }
    } catch {
      showToast(`Shelf name: ${shelfName}`, 'info');
    }
  });

  toastClose.addEventListener('click', hideToast);

  // Initialize UI defaults
  updateAvatarPreview();
  updateFamilyPreview();
  updatePasswordStrengthUI();
})();
