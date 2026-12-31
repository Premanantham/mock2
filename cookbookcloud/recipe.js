(() => {
  'use strict';

  const auth = window.CookbookAuth;
  const recipeStore = window.CookbookRecipes;
  const session = auth.getSession();

  // Views & nav
  const userBar = document.getElementById('home-user-bar');
  const recipeView = document.getElementById('recipe-view');
  const notFoundView = document.getElementById('not-found-view');
  const signedOutView = document.getElementById('signed-out-view');

  const navInitials = document.getElementById('nav-avatar-initials');
  const navImage = document.getElementById('nav-avatar-image');
  const navUserName = document.getElementById('nav-user-name');
  const navFamilyName = document.getElementById('nav-family-name');
  const signOutBtn = document.getElementById('sign-out-btn');

  // Detail display elements
  const printFamilyLabel = document.getElementById('print-family-label');
  const crumbCategory = document.getElementById('rd-crumb-category');
  const rdImage = document.getElementById('rd-image');
  const rdImagePlaceholder = document.getElementById('rd-image-placeholder');
  const rdCategoryBadge = document.getElementById('rd-category-badge');
  const rdAuthorLine = document.getElementById('rd-author-line');
  const rdTitle = document.getElementById('rd-title');
  const rdSummary = document.getElementById('rd-summary');

  // Action buttons
  const favBtn = document.getElementById('rd-fav-btn');
  const favIcon = document.getElementById('rd-fav-icon');
  const favLabel = document.getElementById('rd-fav-label');
  const editBtn = document.getElementById('rd-edit-btn');
  const printBtn = document.getElementById('rd-print-btn');
  const shareBtn = document.getElementById('rd-share-btn');

  // Timing & Serving scaler
  const rdPrepTime = document.getElementById('rd-prep-time');
  const rdCookTime = document.getElementById('rd-cook-time');
  const rdTotalTime = document.getElementById('rd-total-time');
  const rdServings = document.getElementById('rd-servings');
  const servingsDecBtn = document.getElementById('servings-dec-btn');
  const servingsIncBtn = document.getElementById('servings-inc-btn');
  const servingsResetBtn = document.getElementById('servings-reset-btn');

  // Ingredients, steps, tips, memory, related
  const ingList = document.getElementById('rd-ingredients-list');
  const ingSub = document.getElementById('rd-ing-sub');
  const resetIngChecksBtn = document.getElementById('reset-ing-checks-btn');
  const stepsList = document.getElementById('rd-steps-list');
  const stepsProgress = document.getElementById('rd-steps-progress');
  const tipsPanel = document.getElementById('rd-tips-panel');
  const tipsList = document.getElementById('rd-tips-list');
  const memoryPanel = document.getElementById('rd-memory-panel');
  const memoryText = document.getElementById('rd-memory-text');
  const relatedSection = document.getElementById('rd-related-section');
  const relatedGrid = document.getElementById('rd-related-grid');

  // Edit modal
  const editModal = document.getElementById('edit-recipe-modal');
  const editForm = document.getElementById('edit-recipe-form');
  const editTitle = document.getElementById('edit-title');
  const editTitleError = document.getElementById('edit-title-error');
  const editCategory = document.getElementById('edit-category');
  const editServings = document.getElementById('edit-servings');
  const editPrepDuration = document.getElementById('edit-prep-duration');
  const editCookDuration = document.getElementById('edit-cook-duration');
  const editTotalTime = document.getElementById('edit-total-time');
  const editSummary = document.getElementById('edit-summary');
  const editIngredients = document.getElementById('edit-ingredients');
  const editIngredientsError = document.getElementById('edit-ingredients-error');
  const editSteps = document.getElementById('edit-steps');
  const editStepsError = document.getElementById('edit-steps-error');
  const editTips = document.getElementById('edit-tips');
  const editNotes = document.getElementById('edit-notes');

  // Share modal
  const shareModal = document.getElementById('share-modal');
  const shareLinkInput = document.getElementById('share-link-input');
  const shareTextPreview = document.getElementById('share-text-preview');
  const copyLinkBtn = document.getElementById('copy-link-btn');
  const copySummaryBtn = document.getElementById('copy-summary-btn');

  // Toast
  const toastEl = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');
  const toastClose = document.getElementById('toast-close');

  if (!session) {
    userBar.hidden = true;
    recipeView.hidden = true;
    notFoundView.hidden = true;
    signedOutView.hidden = false;
    return;
  }

  const state = {
    recipe: null,
    allRecipes: [],
    currentServings: 4,
    checkedIngredients: new Set(),
    doneSteps: new Set(),
    activeModalId: null,
    lastTriggerEl: null,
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

  function showToast(message, type = 'info') {
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    toastEl.className = `toast no-print toast--${type}`;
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
    }, 3800);
  }

  function hideToast() {
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    toastEl.hidden = true;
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

  /* ------------------------------------------------------------
     Modal Management
  ------------------------------------------------------------ */
  function openModal(modalId, focusEl, triggerEl) {
    closeAllModals(false);
    const modal = document.getElementById(modalId);
    if (!modal) return;
    state.activeModalId = modalId;
    state.lastTriggerEl = triggerEl || document.activeElement || null;
    modal.hidden = false;
    document.body.classList.add('has-modal-open');
    if (focusEl && typeof focusEl.focus === 'function') focusEl.focus();
  }

  function closeAllModals(restoreFocus = true) {
    [editModal, shareModal].forEach((m) => { m.hidden = true; });
    document.body.classList.remove('has-modal-open');
    state.activeModalId = null;
    if (restoreFocus && state.lastTriggerEl && typeof state.lastTriggerEl.focus === 'function') {
      state.lastTriggerEl.focus();
    }
    if (restoreFocus) state.lastTriggerEl = null;
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.activeModalId) {
      event.preventDefault();
      closeAllModals(true);
    }
  });

  [editModal, shareModal].forEach((backdrop) => {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) closeAllModals(true);
    });
  });

  Array.from(document.querySelectorAll('[data-close-modal]')).forEach((btn) => {
    btn.addEventListener('click', () => closeAllModals(true));
  });

  /* ------------------------------------------------------------
     Rendering
  ------------------------------------------------------------ */
  function renderFavoriteButton() {
    const isFav = Boolean(state.recipe.favorite);
    favBtn.classList.toggle('is-fav', isFav);
    favBtn.setAttribute('aria-pressed', String(isFav));
    favIcon.setAttribute('fill', isFav ? 'currentColor' : 'none');
    favLabel.textContent = isFav ? 'Favourited' : 'Favourite';
  }

  function renderIngredients() {
    const baseServings = state.recipe.servings || 4;
    const ratio = state.currentServings / baseServings;
    const items = state.recipe.ingredientItems || [];

    rdServings.textContent = `${state.currentServings}`;
    servingsDecBtn.disabled = state.currentServings <= 1;
    servingsIncBtn.disabled = state.currentServings >= 40;
    servingsResetBtn.hidden = state.currentServings === baseServings;
    ingSub.textContent =
      state.currentServings === baseServings
        ? `${items.length} ingredients · Original ${baseServings} servings`
        : `${items.length} ingredients · Scaled for ${state.currentServings} servings (from ${baseServings})`;

    const nodes = items.map((item, idx) => {
      const checked = state.checkedIngredients.has(idx);
      const li = createEl('li', { className: `rd-ing-row${checked ? ' is-checked' : ''}` });
      const label = createEl('label', { className: 'rd-ing-label' });
      const cb = createEl('input', { type: 'checkbox', className: 'rd-ing-cb' });
      cb.checked = checked;
      cb.addEventListener('change', () => {
        if (cb.checked) state.checkedIngredients.add(idx);
        else state.checkedIngredients.delete(idx);
        li.classList.toggle('is-checked', cb.checked);
        resetIngChecksBtn.hidden = state.checkedIngredients.size === 0;
      });
      const scaledQty = recipeStore.scaleQuantity(item.qty, ratio);
      label.appendChild(cb);
      label.appendChild(createEl('span', { className: 'rd-ing-qty' }, scaledQty));
      label.appendChild(createEl('span', { className: 'rd-ing-name' }, item.name));
      li.appendChild(label);
      return li;
    });

    ingList.replaceChildren(...nodes);
    resetIngChecksBtn.hidden = state.checkedIngredients.size === 0;
  }

  function renderSteps() {
    const steps = state.recipe.steps || [];
    stepsProgress.textContent = `${state.doneSteps.size}/${steps.length} done`;

    const nodes = steps.map((text, idx) => {
      const isDone = state.doneSteps.has(idx);
      const li = createEl('li', { className: `rd-step-row${isDone ? ' is-done' : ''}` });
      const btn = createEl('button', {
        type: 'button',
        className: 'rd-step-btn',
        'aria-pressed': String(isDone),
      });
      const badge = createEl('span', { className: 'rd-step-num', 'aria-hidden': 'true' });
      if (isDone) {
        badge.appendChild(createSvg(14, 14, [['polyline', { points: '20 6 9 17 4 12' }]], 2.6));
      } else {
        badge.textContent = String(idx + 1);
      }
      btn.appendChild(badge);
      btn.appendChild(createEl('span', { className: 'rd-step-text' }, text));
      btn.addEventListener('click', () => {
        if (state.doneSteps.has(idx)) state.doneSteps.delete(idx);
        else state.doneSteps.add(idx);
        renderSteps();
      });
      li.appendChild(btn);
      return li;
    });

    stepsList.replaceChildren(...nodes);
  }

  function renderRelated() {
    const others = state.allRecipes.filter((r) => r.id !== state.recipe.id);
    if (others.length === 0) {
      relatedSection.hidden = true;
      return;
    }
    const sorted = others.sort((a, b) => {
      const sameA = a.category === state.recipe.category ? 1 : 0;
      const sameB = b.category === state.recipe.category ? 1 : 0;
      return sameB - sameA || new Date(b.addedAt) - new Date(a.addedAt);
    }).slice(0, 3);

    const cards = sorted.map((r) => {
      const card = createEl('a', {
        className: 'recipe-card rd-related-card',
        href: `recipe.html?id=${encodeURIComponent(r.id)}`,
      });
      const media = createEl('div', { className: 'recipe-card-media' });
      if (r.imageUrl) {
        media.appendChild(createEl('img', { className: 'recipe-card-img', src: r.imageUrl, alt: r.title, loading: 'lazy' }));
      } else {
        media.appendChild(createEl('div', { className: 'recipe-card-placeholder' }, r.category));
      }
      const badges = createEl('div', { className: 'recipe-card-badges' });
      badges.appendChild(createEl('span', { className: 'recipe-category-badge' }, r.category));
      media.appendChild(badges);

      const body = createEl('div', { className: 'recipe-card-body' });
      body.appendChild(createEl('h3', { className: 'rd-related-title' }, r.title));
      body.appendChild(createEl('p', { className: 'recipe-meta-date' }, `${r.prepTime} · ${r.servings} serv.`));

      card.appendChild(media);
      card.appendChild(body);
      return card;
    });

    relatedGrid.replaceChildren(...cards);
    relatedSection.hidden = false;
  }

  function renderAll() {
    const r = state.recipe;
    document.title = `${r.title} — CookbookCloud`;
    printFamilyLabel.textContent = session.familyName;
    crumbCategory.textContent = r.category;
    rdCategoryBadge.textContent = r.category;
    rdAuthorLine.textContent = `By ${r.author} · Added ${recipeStore.formatShortDate(r.addedAt)} · ${session.familyName}`;
    rdTitle.textContent = r.title;
    rdSummary.textContent = r.summary || 'A cherished dish saved to your family cookbook.';

    if (r.imageUrl) {
      rdImage.src = r.imageUrl;
      rdImage.alt = r.title;
      rdImage.hidden = false;
      rdImagePlaceholder.hidden = true;
    } else {
      rdImage.removeAttribute('src');
      rdImage.hidden = true;
      rdImagePlaceholder.hidden = false;
    }

    rdPrepTime.textContent = r.prepDuration || '15 min';
    rdCookTime.textContent = r.cookDuration || r.prepTime;
    rdTotalTime.textContent = r.prepTime;

    renderFavoriteButton();
    renderIngredients();
    renderSteps();

    if (Array.isArray(r.tips) && r.tips.length > 0) {
      tipsList.replaceChildren(...r.tips.map((t) => createEl('li', {}, t)));
      tipsPanel.hidden = false;
    } else {
      tipsPanel.hidden = true;
    }

    if (r.notes) {
      memoryText.textContent = r.notes;
      memoryPanel.hidden = false;
    } else {
      memoryPanel.hidden = true;
    }

    renderRelated();
  }

  /* ------------------------------------------------------------
     Actions: Favourite, Servings, Print, Share, Edit
  ------------------------------------------------------------ */
  favBtn.addEventListener('click', () => {
    state.recipe.favorite = !state.recipe.favorite;
    const saved = recipeStore.updateRecipe(session, state.recipe);
    if (saved) state.recipe = saved;
    renderFavoriteButton();
    showToast(
      state.recipe.favorite ? `Added “${state.recipe.title}” to favourites.` : `Removed “${state.recipe.title}” from favourites.`,
      state.recipe.favorite ? 'success' : 'info'
    );
  });

  servingsDecBtn.addEventListener('click', () => {
    if (state.currentServings > 1) {
      state.currentServings -= 1;
      renderIngredients();
    }
  });

  servingsIncBtn.addEventListener('click', () => {
    if (state.currentServings < 40) {
      state.currentServings += 1;
      renderIngredients();
    }
  });

  servingsResetBtn.addEventListener('click', () => {
    state.currentServings = state.recipe.servings;
    renderIngredients();
  });

  resetIngChecksBtn.addEventListener('click', () => {
    state.checkedIngredients.clear();
    renderIngredients();
  });

  printBtn.addEventListener('click', () => {
    if (typeof window.print === 'function') {
      window.print();
    } else {
      showToast('Printing is not supported in this environment.', 'info');
    }
  });

  function buildShareText() {
    const r = state.recipe;
    const baseServings = r.servings || 4;
    const ratio = state.currentServings / baseServings;
    const ingLines = r.ingredientItems.map((it) => `- ${recipeStore.scaleQuantity(it.qty, ratio)} ${it.name}`).join('\n');
    const stepLines = r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
    return `${r.title} (${r.category})\nPrep: ${r.prepDuration} | Cook: ${r.cookDuration} | Serves: ${state.currentServings}\n\nIngredients:\n${ingLines}\n\nSteps:\n${stepLines}`;
  }

  async function copyToClipboard(text, successMsg) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        showToast(successMsg, 'success');
        return true;
      }
    } catch {
      // Fallback toast below
    }
    showToast('Select and copy the text from the dialog.', 'info');
    return false;
  }

  shareBtn.addEventListener('click', async () => {
    const shareUrl = window.location.href || `recipe.html?id=${encodeURIComponent(state.recipe.id)}`;
    const shareText = buildShareText();

    if (navigator.share && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${state.recipe.title} — CookbookCloud`,
          text: `${state.recipe.title} (${state.recipe.prepTime}, serves ${state.currentServings})`,
          url: shareUrl,
        });
        showToast('Shared recipe!', 'success');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    shareLinkInput.value = shareUrl;
    shareTextPreview.value = shareText;
    openModal('share-modal', copySummaryBtn, shareBtn);
  });

  copyLinkBtn.addEventListener('click', () => {
    copyToClipboard(shareLinkInput.value, 'Recipe link copied to clipboard.');
  });

  copySummaryBtn.addEventListener('click', () => {
    copyToClipboard(shareTextPreview.value, 'Formatted recipe copied to clipboard.');
  });

  /* ------------------------------------------------------------
     Edit Recipe Modal
  ------------------------------------------------------------ */
  function populateEditCategories() {
    const allCats = recipeStore.getCategories(session);
    editCategory.replaceChildren(
      ...allCats.map((cat) => createEl('option', { value: cat.key }, cat.label))
    );
  }

  editBtn.addEventListener('click', () => {
    populateEditCategories();
    const r = state.recipe;
    editTitle.value = r.title;
    editCategory.value = r.category;
    editServings.value = String(r.servings);
    editPrepDuration.value = r.prepDuration || '';
    editCookDuration.value = r.cookDuration || '';
    editTotalTime.value = r.prepTime || '';
    editSummary.value = r.summary || '';
    editIngredients.value = r.ingredientItems.map(recipeStore.formatIngredientLine).join('\n');
    editSteps.value = r.steps.join('\n');
    editTips.value = (r.tips || []).join('\n');
    editNotes.value = r.notes || '';

    setFieldError(editTitle, editTitleError, '');
    setFieldError(editIngredients, editIngredientsError, '');
    setFieldError(editSteps, editStepsError, '');
    openModal('edit-recipe-modal', editTitle, editBtn);
  });

  editForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = editTitle.value.trim();
    const ingLines = editIngredients.value.split('\n').map((s) => s.trim()).filter(Boolean);
    const stepLines = editSteps.value.split('\n').map((s) => s.trim()).filter(Boolean);
    const tipLines = editTips.value.split('\n').map((s) => s.trim()).filter(Boolean);

    let firstInvalid = null;
    if (!title || title.length < 2) {
      setFieldError(editTitle, editTitleError, 'Please enter a recipe title (at least 2 characters).');
      firstInvalid = firstInvalid || editTitle;
    } else setFieldError(editTitle, editTitleError, '');

    if (ingLines.length === 0) {
      setFieldError(editIngredients, editIngredientsError, 'Add at least one ingredient.');
      firstInvalid = firstInvalid || editIngredients;
    } else setFieldError(editIngredients, editIngredientsError, '');

    if (stepLines.length === 0) {
      setFieldError(editSteps, editStepsError, 'Add at least one instruction step.');
      firstInvalid = firstInvalid || editSteps;
    } else setFieldError(editSteps, editStepsError, '');

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const prepDuration = editPrepDuration.value.trim() || state.recipe.prepDuration;
    const cookDuration = editCookDuration.value.trim() || state.recipe.cookDuration;
    const totalTime = editTotalTime.value.trim() || cookDuration;
    const servings = Math.max(1, Math.min(40, parseInt(editServings.value, 10) || state.recipe.servings));
    const ingredientItems = ingLines.map(recipeStore.parseIngredientLine).filter(Boolean);

    const updated = {
      ...state.recipe,
      title,
      category: editCategory.value || state.recipe.category,
      servings,
      prepDuration,
      cookDuration,
      prepTime: totalTime,
      summary: editSummary.value.trim(),
      ingredientItems,
      ingredients: ingredientItems.map(recipeStore.formatIngredientLine),
      steps: stepLines,
      tips: tipLines,
      notes: editNotes.value.trim(),
    };

    const saved = recipeStore.updateRecipe(session, updated);
    if (saved) {
      state.recipe = saved;
      state.allRecipes = recipeStore.loadRecipes(session);
      state.currentServings = saved.servings;
      state.checkedIngredients.clear();
      state.doneSteps.clear();
    }

    closeAllModals(true);
    renderAll();
    showToast(`Saved changes to “${title}”.`, 'success');
  });

  signOutBtn.addEventListener('click', () => {
    auth.clearSession();
    window.location.assign('login.html?signedout=1');
  });

  toastClose.addEventListener('click', hideToast);

  /* ------------------------------------------------------------
     Initialize Page
  ------------------------------------------------------------ */
  navUserName.textContent = session.fullName;
  navFamilyName.textContent = session.familyName;
  navInitials.textContent = auth.computeInitials(session.fullName);
  if (session.photoDataUrl) {
    navImage.src = session.photoDataUrl;
    navImage.hidden = false;
    navInitials.hidden = true;
  }
  userBar.hidden = false;

  populateEditCategories();

  state.allRecipes = recipeStore.loadRecipes(session);
  let targetId = '';
  try {
    const params = new URLSearchParams(window.location.search);
    targetId = params.get('id') || '';
  } catch {
    targetId = '';
  }

  const found = targetId
    ? state.allRecipes.find((r) => r.id === targetId) || null
    : state.allRecipes[0] || null;

  if (!found) {
    recipeView.hidden = true;
    signedOutView.hidden = true;
    notFoundView.hidden = false;
    return;
  }

  state.recipe = found;
  state.currentServings = found.servings || 4;
  signedOutView.hidden = true;
  notFoundView.hidden = true;
  recipeView.hidden = false;
  renderAll();
})();
