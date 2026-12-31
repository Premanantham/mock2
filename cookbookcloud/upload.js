(() => {
  'use strict';

  const auth = window.CookbookAuth;
  const recipeStore = window.CookbookRecipes;
  const session = auth.getSession();

  const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
  const MAX_INLINE_IMAGE_BYTES = 300 * 1024; // Safely persist small images in localStorage
  const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'pdf']);
  const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']);

  // Views & nav
  const userBar = document.getElementById('home-user-bar');
  const uploadView = document.getElementById('upload-view');
  const signedOutView = document.getElementById('signed-out-view');

  const navInitials = document.getElementById('nav-avatar-initials');
  const navImage = document.getElementById('nav-avatar-image');
  const navUserName = document.getElementById('nav-user-name');
  const navFamilyName = document.getElementById('nav-family-name');
  const signOutBtn = document.getElementById('sign-out-btn');
  const shelfEyebrow = document.getElementById('upload-shelf-eyebrow');

  // Upload controls
  const uploadWorkspace = document.getElementById('upload-workspace');
  const uploadForm = document.getElementById('upload-form');
  const dropzone = document.getElementById('upload-dropzone');
  const browseBtn = document.getElementById('browse-file-btn');
  const fileInput = document.getElementById('recipe-file-input');
  const fileError = document.getElementById('file-error');

  // Preview panel
  const previewPanel = document.getElementById('file-preview-panel');
  const previewImage = document.getElementById('preview-image');
  const previewPdfCard = document.getElementById('preview-pdf-card');
  const previewTypeBadge = document.getElementById('preview-type-badge');
  const previewFileName = document.getElementById('preview-file-name');
  const previewFileSize = document.getElementById('preview-file-size');
  const previewDimensionsWrap = document.getElementById('preview-dimensions-wrap');
  const previewDimensions = document.getElementById('preview-dimensions');
  const replaceFileBtn = document.getElementById('replace-file-btn');
  const removeFileBtn = document.getElementById('remove-file-btn');

  // Progress elements
  const progressPanel = document.getElementById('progress-panel');
  const progressStatus = document.getElementById('progress-status');
  const progressPercent = document.getElementById('progress-percent');
  const progressTrack = document.getElementById('progress-track');
  const progressFill = document.getElementById('progress-fill');
  const cancelUploadBtn = document.getElementById('cancel-upload-btn');

  // Details form
  const titleInput = document.getElementById('upload-title');
  const titleError = document.getElementById('upload-title-error');
  const categorySelect = document.getElementById('upload-category');
  const authorInput = document.getElementById('upload-author');
  const notesInput = document.getElementById('upload-notes');
  const favInput = document.getElementById('upload-fav');
  const submitBtn = document.getElementById('upload-submit-btn');
  const submitSpinner = document.getElementById('upload-spinner');
  const submitLabel = document.getElementById('upload-submit-label');

  // Success & history
  const successPanel = document.getElementById('upload-success-panel');
  const successTitle = document.getElementById('upload-success-title');
  const successMeta = document.getElementById('upload-success-meta');
  const successNote = document.getElementById('upload-success-note');
  const openRecipeLink = document.getElementById('upload-open-recipe-link');
  const uploadAnotherBtn = document.getElementById('upload-another-btn');
  const historySection = document.getElementById('uploaded-history-section');
  const historyGrid = document.getElementById('uploaded-history-grid');

  // Toast
  const toastEl = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');
  const toastClose = document.getElementById('toast-close');

  if (!session) {
    userBar.hidden = true;
    uploadView.hidden = true;
    signedOutView.hidden = false;
    return;
  }

  const state = {
    selectedFile: null,
    fileKind: null, // 'image' | 'pdf'
    fileExt: '',
    dataUrl: null,
    dimensions: '',
    isUploading: false,
    progressTimer: null,
    toastTimer: null,
  };

  /* ------------------------------------------------------------
     Helpers
  ------------------------------------------------------------ */
  function createEl(tag, attrs = {}, text = null) {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'className') el.className = v;
      else if (k === 'hidden') el.hidden = Boolean(v);
      else if (k === 'disabled') el.disabled = Boolean(v);
      else el.setAttribute(k, v === true ? '' : String(v));
    });
    if (text !== null) el.textContent = text;
    return el;
  }

  function createSvg(width, height, shapes, strokeWidth = 2) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(strokeWidth));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    shapes.forEach(([tag, attrs]) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
      svg.appendChild(node);
    });
    return svg;
  }

  function formatFileSize(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  }

  function getFileExtension(name) {
    const parts = String(name || '').toLowerCase().split('.');
    return parts.length > 1 ? parts[parts.length - 1] : '';
  }

  function titleFromFilename(name) {
    return String(name || '')
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .slice(0, 80);
  }

  function showToast(message, type = 'info') {
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    toastEl.className = `toast toast--${type}`;
    toastIcon.replaceChildren(
      createSvg(
        18,
        18,
        type === 'success'
          ? [['polyline', { points: '20 6 9 17 4 12' }]]
          : [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M12 16v-4M12 8h.01' }]],
        2.2
      )
    );
    toastMessage.textContent = message;
    toastEl.hidden = false;
    state.toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
      state.toastTimer = null;
    }, 4200);
  }

  function hideToast() {
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    toastEl.hidden = true;
  }

  function setError(inputEl, errorEl, message) {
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

  function setProgress(percent, statusText) {
    const pct = Math.max(0, Math.min(100, Math.round(percent)));
    progressPercent.textContent = `${pct}%`;
    progressFill.style.width = `${pct}%`;
    progressTrack.setAttribute('aria-valuenow', String(pct));
    if (statusText) progressStatus.textContent = statusText;
  }

  function stopProgressTimer() {
    if (state.progressTimer) {
      window.clearInterval(state.progressTimer);
      state.progressTimer = null;
    }
  }

  /* ------------------------------------------------------------
     File Validation & Preview
  ------------------------------------------------------------ */
  function validateFileMeta(file) {
    if (!file) return { ok: false, error: 'Please select a handwritten recipe file to upload.' };
    const ext = getFileExtension(file.name);
    const mime = String(file.type || '').toLowerCase();

    const extOk = ALLOWED_EXTENSIONS.has(ext);
    const mimeOk = !mime || ALLOWED_MIMES.has(mime);
    if (!extOk || !mimeOk) {
      return {
        ok: false,
        error: 'Unsupported file type. Please upload a JPG, JPEG, PNG, or PDF file.',
      };
    }

    if (file.size <= 0) {
      return {
        ok: false,
        error: 'This file appears to be empty. Please choose a valid recipe image or PDF.',
      };
    }

    if (file.size > MAX_FILE_BYTES) {
      return {
        ok: false,
        error: `This file is ${formatFileSize(file.size)}. Maximum allowed size is 10 MB.`,
      };
    }

    return { ok: true, ext, isPdf: ext === 'pdf' || mime === 'application/pdf' };
  }

  function showSelectedFilePreview() {
    const file = state.selectedFile;
    if (!file) return;

    dropzone.hidden = true;
    previewPanel.hidden = false;
    previewFileName.textContent = file.name;
    previewFileSize.textContent = formatFileSize(file.size);
    previewTypeBadge.textContent = state.fileExt.toUpperCase();

    if (state.fileKind === 'pdf') {
      previewImage.hidden = true;
      previewImage.removeAttribute('src');
      previewPdfCard.hidden = false;
      previewDimensionsWrap.hidden = true;
      removeFileBtn.textContent = 'Remove file';
    } else {
      previewPdfCard.hidden = true;
      previewImage.src = state.dataUrl || '';
      previewImage.hidden = false;
      removeFileBtn.textContent = 'Remove image';
      if (state.dimensions) {
        previewDimensions.textContent = state.dimensions;
        previewDimensionsWrap.hidden = false;
      } else {
        previewDimensionsWrap.hidden = true;
      }
    }

    // Suggest recipe title from filename if user hasn't typed one yet
    if (!titleInput.value.trim()) {
      titleInput.value = titleFromFilename(file.name);
    }
  }

  function clearSelectedFile(focusDrop = false) {
    stopProgressTimer();
    state.selectedFile = null;
    state.fileKind = null;
    state.fileExt = '';
    state.dataUrl = null;
    state.dimensions = '';
    state.isUploading = false;

    fileInput.value = '';
    previewImage.removeAttribute('src');
    previewImage.hidden = true;
    previewPdfCard.hidden = true;
    previewPanel.hidden = true;
    dropzone.hidden = false;
    progressPanel.hidden = true;
    cancelUploadBtn.hidden = true;
    setProgress(0, 'Preparing upload…');
    setSubmitting(false);

    if (focusDrop) {
      browseBtn.focus();
    }
  }

  function handleFile(file) {
    if (state.isUploading) return;
    setError(fileInput, fileError, '');
    dropzone.classList.remove('has-error');

    const check = validateFileMeta(file);
    if (!check.ok) {
      fileInput.value = '';
      dropzone.classList.add('has-error');
      setError(fileInput, fileError, check.error);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      fileInput.value = '';
      dropzone.classList.add('has-error');
      setError(fileInput, fileError, 'Unable to read this file. Please try selecting it again.');
    };

    if (check.isPdf) {
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        // Lightweight PDF magic header check (%PDF-)
        const isBase64Pdf =
          result.startsWith('data:application/pdf;base64,JVBERi0') ||
          result.startsWith('data:application/octet-stream;base64,JVBERi0');
        if (result && result.includes(';base64,') && !isBase64Pdf) {
          fileInput.value = '';
          dropzone.classList.add('has-error');
          setError(fileInput, fileError, 'This file does not appear to be a valid PDF document.');
          return;
        }
        state.selectedFile = file;
        state.fileKind = 'pdf';
        state.fileExt = 'pdf';
        state.dataUrl = result;
        state.dimensions = '';
        showSelectedFilePreview();
        progressPanel.hidden = true;
        setProgress(0, 'Ready to upload');
      };
      reader.readAsDataURL(file);
      return;
    }

    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const probe = new Image();
      probe.onload = () => {
        state.selectedFile = file;
        state.fileKind = 'image';
        state.fileExt = check.ext;
        state.dataUrl = dataUrl;
        state.dimensions = probe.naturalWidth && probe.naturalHeight
          ? `${probe.naturalWidth} × ${probe.naturalHeight} px`
          : '';
        showSelectedFilePreview();
        progressPanel.hidden = true;
        setProgress(0, 'Ready to upload');
      };
      probe.onerror = () => {
        fileInput.value = '';
        dropzone.classList.add('has-error');
        setError(fileInput, fileError, 'This image could not be decoded. Please choose a valid JPG, JPEG, or PNG file.');
      };
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  /* ------------------------------------------------------------
     Upload Progress & Submit
  ------------------------------------------------------------ */
  function setSubmitting(active) {
    state.isUploading = active;
    submitBtn.disabled = active;
    replaceFileBtn.disabled = active;
    removeFileBtn.disabled = active;
    cancelUploadBtn.hidden = !active;
    submitSpinner.hidden = !active;
    submitLabel.textContent = active ? 'Uploading…' : 'Submit handwritten recipe';
  }

  function finishUpload() {
    const file = state.selectedFile;
    const title = titleInput.value.trim();
    const category = categorySelect.value || 'Traditional Food';
    const author = authorInput.value.trim() || session.fullName;
    const notes = notesInput.value.trim();
    const storedInlineImage =
      state.fileKind === 'image' && state.dataUrl && state.dataUrl.length <= MAX_INLINE_IMAGE_BYTES * 1.4
        ? state.dataUrl
        : null;

    const newRecipe = {
      id: `rec_card_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      category,
      prepDuration: '—',
      cookDuration: '—',
      prepTime: 'Handwritten card',
      servings: 4,
      author,
      addedAt: new Date().toISOString(),
      favorite: Boolean(favInput.checked),
      imageUrl: storedInlineImage,
      summary: notes || `Scanned ${state.fileExt.toUpperCase()} handwritten recipe card (${formatFileSize(file.size)}).`,
      ingredientItems: [{ qty: 'See card', name: `Original scanned file: ${file.name}` }],
      ingredients: [`Original scanned file: ${file.name}`],
      steps: [
        'Open the attached handwritten recipe card photo or PDF to follow the original instructions.',
        'Use Edit on the recipe details page anytime to transcribe quantities and steps into searchable text.',
      ],
      tips: ['Keep original family recipe cards stored flat away from kitchen moisture and direct sunlight.'],
      notes,
      isHandwrittenUpload: true,
      uploadedFileMeta: {
        name: file.name,
        sizeBytes: file.size,
        sizeLabel: formatFileSize(file.size),
        type: state.fileExt.toUpperCase(),
        dimensions: state.dimensions || '',
      },
    };

    const list = recipeStore.loadRecipes(session);
    list.unshift(newRecipe);
    recipeStore.saveRecipes(session, list);

    setSubmitting(false);
    uploadWorkspace.hidden = true;
    successPanel.hidden = false;

    successTitle.textContent = `“${title}” saved!`;
    successMeta.textContent = `${state.fileExt.toUpperCase()} · ${formatFileSize(file.size)} · Added to ${category} by ${author}`;

    if (state.fileKind === 'pdf' || !storedInlineImage) {
      successNote.textContent =
        state.fileKind === 'pdf'
          ? 'Local demo note: PDF metadata and validation details were saved to your shelf. Connect cloud storage in production to host raw PDF binaries.'
          : 'Local demo note: This image exceeds the browser localStorage preview threshold, so the recipe card metadata was saved without embedding the full binary.';
      successNote.hidden = false;
    } else {
      successNote.hidden = true;
    }

    openRecipeLink.setAttribute('href', `recipe.html?id=${encodeURIComponent(newRecipe.id)}`);
    successPanel.focus({ preventScroll: true });
    renderHistory();
    showToast(`Uploaded “${title}” (100%).`, 'success');
  }

  uploadForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (state.isUploading) return;

    let firstInvalid = null;
    if (!state.selectedFile) {
      dropzone.classList.add('has-error');
      setError(fileInput, fileError, 'Please choose a JPG, JPEG, PNG, or PDF file before submitting.');
      firstInvalid = browseBtn;
    } else {
      setError(fileInput, fileError, '');
    }

    const title = titleInput.value.trim();
    if (!title || title.length < 2) {
      setError(titleInput, titleError, 'Please enter a recipe title (at least 2 characters).');
      firstInvalid = firstInvalid || titleInput;
    } else {
      setError(titleInput, titleError, '');
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    progressPanel.hidden = false;
    setSubmitting(true);
    let pct = 8;
    setProgress(pct, 'Validating file…');

    stopProgressTimer();
    state.progressTimer = window.setInterval(() => {
      pct = Math.min(100, pct + Math.floor(Math.random() * 18) + 14);
      if (pct < 40) setProgress(pct, 'Uploading handwritten card…');
      else if (pct < 85) setProgress(pct, `Uploading ${state.selectedFile.name}…`);
      else if (pct < 100) setProgress(pct, 'Saving to family shelf…');
      else {
        setProgress(100, 'Upload complete!');
        stopProgressTimer();
        window.setTimeout(finishUpload, 260);
      }
    }, 180);
  });

  cancelUploadBtn.addEventListener('click', () => {
    stopProgressTimer();
    setSubmitting(false);
    setProgress(0, 'Upload canceled');
    progressPanel.hidden = true;
    showToast('Upload canceled. Your selected file is still ready.', 'info');
  });

  /* ------------------------------------------------------------
     History List of Uploaded Handwritten Cards
  ------------------------------------------------------------ */
  function renderHistory() {
    const uploads = recipeStore.loadRecipes(session).filter((r) => r.isHandwrittenUpload);
    if (uploads.length === 0) {
      historySection.hidden = true;
      return;
    }

    const cards = uploads.map((r) => {
      const url = `recipe.html?id=${encodeURIComponent(r.id)}`;
      const card = createEl('article', { className: 'recipe-card' });
      const media = createEl('div', { className: 'recipe-card-media' });
      if (r.imageUrl) {
        media.appendChild(createEl('img', { className: 'recipe-card-img', src: r.imageUrl, alt: r.title, loading: 'lazy' }));
      } else {
        const meta = r.uploadedFileMeta || {};
        const ph = createEl('div', { className: 'recipe-card-placeholder cat-placeholder--espresso', 'aria-hidden': 'true' });
        ph.appendChild(
          createSvg(32, 32, [
            ['path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z' }],
            ['polyline', { points: '14 2 14 8 20 8' }],
          ], 1.7)
        );
        ph.appendChild(createEl('span', { className: 'placeholder-label' }, meta.type || 'SCAN'));
        media.appendChild(ph);
      }
      const badges = createEl('div', { className: 'recipe-card-badges' });
      badges.appendChild(createEl('span', { className: 'recipe-category-badge' }, r.category));
      if (r.uploadedFileMeta && r.uploadedFileMeta.type) {
        badges.appendChild(createEl('span', { className: 'recipe-new-badge' }, r.uploadedFileMeta.type));
      }
      media.appendChild(badges);
      media.addEventListener('click', () => window.location.assign(url));

      const body = createEl('div', { className: 'recipe-card-body' });
      body.appendChild(createEl('a', { href: url, className: 'recipe-title-btn recipe-title-link' }, r.title));
      body.appendChild(createEl('p', { className: 'recipe-card-summary' }, r.summary));
      const foot = createEl('div', { className: 'recipe-card-foot' });
      foot.appendChild(
        createEl(
          'span',
          { className: 'recipe-meta-date' },
          r.uploadedFileMeta ? `${r.uploadedFileMeta.sizeLabel} · ${r.author}` : r.author
        )
      );
      foot.appendChild(createEl('a', { href: url, className: 'recipe-view-link' }, 'View →'));
      body.appendChild(foot);

      card.appendChild(media);
      card.appendChild(body);
      return card;
    });

    historyGrid.replaceChildren(...cards);
    historySection.hidden = false;
  }

  /* ------------------------------------------------------------
     Event Wiring
  ------------------------------------------------------------ */
  browseBtn.addEventListener('click', () => fileInput.click());
  replaceFileBtn.addEventListener('click', () => fileInput.click());
  removeFileBtn.addEventListener('click', () => {
    clearSelectedFile(true);
    showToast('File removed.', 'info');
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (file) handleFile(file);
  });

  dropzone.addEventListener('keydown', (event) => {
    if (event.target !== dropzone) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      fileInput.click();
    }
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    dropzone.addEventListener(evt, (event) => {
      event.preventDefault();
      event.stopPropagation();
      dropzone.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    dropzone.addEventListener(evt, (event) => {
      event.preventDefault();
      event.stopPropagation();
      dropzone.classList.remove('is-dragover');
    });
  });

  dropzone.addEventListener('drop', (event) => {
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  titleInput.addEventListener('input', () => {
    if (!titleError.hidden) setError(titleInput, titleError, '');
  });

  uploadAnotherBtn.addEventListener('click', () => {
    uploadForm.reset();
    authorInput.value = session.fullName;
    clearSelectedFile(false);
    setError(titleInput, titleError, '');
    setError(fileInput, fileError, '');
    successPanel.hidden = true;
    uploadWorkspace.hidden = false;
    browseBtn.focus();
  });

  signOutBtn.addEventListener('click', () => {
    auth.clearSession();
    window.location.assign('login.html?signedout=1');
  });

  toastClose.addEventListener('click', hideToast);

  /* ------------------------------------------------------------
     Initialize
  ------------------------------------------------------------ */
  navUserName.textContent = session.fullName;
  navFamilyName.textContent = session.familyName;
  navInitials.textContent = auth.computeInitials(session.fullName);
  shelfEyebrow.textContent = session.familyName;
  authorInput.value = session.fullName;
  if (session.photoDataUrl) {
    navImage.src = session.photoDataUrl;
    navImage.hidden = false;
    navInitials.hidden = true;
  }

  const allCats = recipeStore.getCategories(session);
  categorySelect.replaceChildren(
    ...allCats.map((cat) => {
      const opt = createEl('option', { value: cat.key }, cat.label);
      if (cat.key === 'Traditional Food') opt.selected = true;
      return opt;
    })
  );

  renderHistory();
  userBar.hidden = false;
  signedOutView.hidden = true;
  uploadView.hidden = false;
})();
