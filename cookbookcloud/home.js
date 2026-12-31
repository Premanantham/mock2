(() => {
  'use strict';

  const auth = window.CookbookAuth;
  const recipeStore = window.CookbookRecipes;
  const session = auth.getSession();

  const MAX_RECIPE_PHOTO_BYTES = 3 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

  // Core view references
  const userBar = document.getElementById('home-user-bar');
  const kitchenView = document.getElementById('kitchen-view');
  const signedOutView = document.getElementById('signed-out-view');

  const navInitials = document.getElementById('nav-avatar-initials');
  const navImage = document.getElementById('nav-avatar-image');
  const navUserName = document.getElementById('nav-user-name');
  const navFamilyName = document.getElementById('nav-family-name');
  const signOutBtn = document.getElementById('sign-out-btn');

  const kitchenHeading = document.getElementById('kitchen-heading');
  const kitchenFamilyPill = document.getElementById('kitchen-family-pill');
  const sessionModePill = document.getElementById('session-mode-pill');

  // KPI elements
  const kpiTotalRecipes = document.getElementById('kpi-total-recipes');
  const kpiFamilyMembers = document.getElementById('kpi-family-members');
  const kpiFamilySub = document.getElementById('kpi-family-sub');
  const kpiFavourites = document.getElementById('kpi-favourites');
  const kpiCategories = document.getElementById('kpi-categories');

  // Controls
  const quickAddBtn = document.getElementById('quick-add-recipe-btn');
  const recentAddBtn = document.getElementById('recent-add-btn');
  const emptyAddBtn = document.getElementById('empty-add-btn');
  const searchInput = document.getElementById('recipe-search');
  const clearSearchBtn = document.getElementById('clear-search-btn');
  const sortSelect = document.getElementById('recipe-sort');
  const resetCategoryBtn = document.getElementById('reset-category-btn');
  const clearAllFiltersBtn = document.getElementById('clear-all-filters-btn');
  const emptyClearBtn = document.getElementById('empty-clear-btn');
  const resetRecipesBtn = document.getElementById('reset-recipes-btn');

  // Sections & grids
  const categoryGrid = document.getElementById('category-grid');
  const recentSection = document.getElementById('recent-section');
  const recentGrid = document.getElementById('recent-grid');
  const favouritesSection = document.getElementById('favourites-section');
  const favouritesGrid = document.getElementById('favourites-grid');
  const favouritesCountLabel = document.getElementById('favourites-count-label');
  const favouritesEmpty = document.getElementById('favourites-empty');
  const allRecipesHeading = document.getElementById('all-recipes-heading');
  const allRecipesSub = document.getElementById('all-recipes-sub');
  const allRecipesGrid = document.getElementById('all-recipes-grid');
  const recipesEmpty = document.getElementById('recipes-empty');

  // Add Recipe modal
  const addModal = document.getElementById('add-recipe-modal');
  const addForm = document.getElementById('add-recipe-form');
  const photoInput = document.getElementById('recipe-photo-input');
  const photoBtn = document.getElementById('recipe-photo-btn');
  const photoRemoveBtn = document.getElementById('recipe-photo-remove');
  const photoPreview = document.getElementById('recipe-photo-preview');
  const photoPlaceholder = document.getElementById('recipe-photo-placeholder');
  const photoError = document.getElementById('recipe-photo-error');
  const titleInput = document.getElementById('recipe-title-input');
  const titleError = document.getElementById('recipe-title-error');
  const categoryInput = document.getElementById('recipe-category-input');
  const timeInput = document.getElementById('recipe-time-input');
  const timeError = document.getElementById('recipe-time-error');
  const servingsInput = document.getElementById('recipe-servings-input');
  const summaryInput = document.getElementById('recipe-summary-input');
  const ingredientsInput = document.getElementById('recipe-ingredients-input');
  const ingredientsError = document.getElementById('recipe-ingredients-error');
  const stepsInput = document.getElementById('recipe-steps-input');
  const stepsError = document.getElementById('recipe-steps-error');
  const notesInput = document.getElementById('recipe-notes-input');
  const favInput = document.getElementById('recipe-fav-input');

  // Detail modal
  const detailModal = document.getElementById('recipe-detail-modal');
  const detailImage = document.getElementById('detail-image');
  const detailPlaceholder = document.getElementById('detail-placeholder');
  const detailCategory = document.getElementById('detail-category');
  const detailTitle = document.getElementById('detail-title');
  const detailMeta = document.getElementById('detail-meta');
  const detailSummary = document.getElementById('detail-summary');
  const detailIngredients = document.getElementById('detail-ingredients');
  const detailSteps = document.getElementById('detail-steps');
  const detailNotesBox = document.getElementById('detail-notes-box');
  const detailNotes = document.getElementById('detail-notes');
  const detailFavBtn = document.getElementById('detail-fav-btn');
  const detailDeleteBtn = document.getElementById('detail-delete-btn');

  // Toast
  const toastEl = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');
  const toastAction = document.getElementById('toast-action');
  const toastClose = document.getElementById('toast-close');

  if (!session) {
    userBar.hidden = true;
    kitchenView.hidden = true;
    signedOutView.hidden = false;
    return;
  }

  const state = {
    recipes: [],
    category: 'all',
    search: '',
    sort: 'newest',
    activeModalId: null,
    lastTriggerEl: null,
    newPhotoDataUrl: null,
    detailRecipeId: null,
    undoDelete: null,
    toastTimer: null,
  };

  /* ------------------------------------------------------------
     DOM Helpers (XSS-safe)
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

  function createSvg(width, height, shapes, strokeWidth = 2, fill = 'none') {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', fill);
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

  function categoryIconShapes(key) {
    switch (key) {
      case 'Mains':
        return [['path', { d: 'M3 13h18a9 9 0 0 1-18 0Z' }], ['path', { d: 'M12 4v3M8 5l1 2M16 5l-1 2' }]];
      case 'Baking':
        return [['path', { d: 'M5 13c0-4 3-7 7-7s7 3 7 7v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4Z' }], ['path', { d: 'M9 10h.01M15 10h.01M12 13h.01' }]];
      case 'Desserts':
        return [['path', { d: 'M12 3l1.5 3.5L17 8l-3.5 1.5L12 13l-1.5-3.5L7 8l3.5-1.5L12 3Z' }], ['path', { d: 'M6 17h12M8 21h8' }]];
      case 'Soups':
        return [['path', { d: 'M4 12h16a8 8 0 0 1-16 0Z' }], ['path', { d: 'M9 5c0 2 1 2 1 4M14 5c0 2 1 2 1 4' }]];
      case 'Breakfast':
        return [['circle', { cx: 12, cy: 12, r: 4 }], ['path', { d: 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' }]];
      case 'Salads':
        return [['path', { d: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z' }], ['path', { d: 'M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12' }]];
      default:
        return [['rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.5 }], ['rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.5 }], ['rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.5 }], ['rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 }]];
    }
  }

  function showToast(message, type = 'info', actionLabel = null, onAction = null) {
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

    if (actionLabel && typeof onAction === 'function') {
      toastAction.textContent = actionLabel;
      toastAction.hidden = false;
      toastAction.onclick = () => {
        onAction();
        hideToast();
      };
    } else {
      toastAction.hidden = true;
      toastAction.onclick = null;
    }

    toastEl.hidden = false;
    state.toastTimer = window.setTimeout(hideToast, actionLabel ? 6500 : 4000);
  }

  function hideToast() {
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    toastEl.hidden = true;
    toastAction.hidden = true;
    toastAction.onclick = null;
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
    if (focusEl && typeof focusEl.focus === 'function') {
      focusEl.focus();
    }
  }

  function closeAllModals(restoreFocus = true) {
    [addModal, detailModal].forEach((m) => { m.hidden = true; });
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

  [addModal, detailModal].forEach((backdrop) => {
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
  function renderKPIs() {
    const familyStats = recipeStore.getFamilyMemberStats(session);
    const favCount = state.recipes.filter((r) => r.favorite).length;
    const activeCats = new Set(state.recipes.map((r) => r.category)).size;

    kpiTotalRecipes.textContent = String(state.recipes.length);
    kpiFamilyMembers.textContent = String(familyStats.active);
    kpiFamilySub.textContent =
      familyStats.pending > 0
        ? `${familyStats.pending} pending invite${familyStats.pending === 1 ? '' : 's'} →`
        : 'Manage roles →';
    kpiFavourites.textContent = String(favCount);
    kpiCategories.textContent = String(activeCats);
  }

  function populateCategorySelect() {
    const allCats = recipeStore.getCategories(session);
    categoryInput.replaceChildren(
      ...allCats.map((cat) => createEl('option', { value: cat.key }, cat.label))
    );
  }

  function renderCategories() {
    const allCats = recipeStore.getCategories(session);
    const items = [
      { key: 'all', label: 'All recipes', icon: 'grid', count: state.recipes.length },
      ...allCats.map((cat) => ({
        key: cat.key,
        label: cat.label,
        icon: cat.icon,
        count: state.recipes.filter((r) => r.category === cat.key).length,
      })),
    ];

    const nodes = items.map((item) => {
      const active = state.category === item.key;
      const btn = createEl('button', {
        type: 'button',
        className: `category-tile${active ? ' is-active' : ''}`,
        'data-category': item.key,
        'aria-pressed': String(active),
      });
      const iconWrap = createEl('span', { className: 'category-tile-icon', 'aria-hidden': 'true' });
      iconWrap.appendChild(createSvg(19, 19, recipeStore.getIconShapes(item.icon), 1.9));
      btn.appendChild(iconWrap);
      btn.appendChild(createEl('span', { className: 'category-tile-label' }, item.label));
      btn.appendChild(createEl('span', { className: 'category-tile-count' }, `${item.count} ${item.count === 1 ? 'dish' : 'dishes'}`));
      btn.addEventListener('click', () => {
        state.category = item.key;
        render();
      });
      return btn;
    });

    categoryGrid.replaceChildren(...nodes);
    resetCategoryBtn.hidden = state.category === 'all';
  }

  function buildRecipeCard(recipe, options = {}) {
    const card = createEl('article', { className: 'recipe-card' });

    const media = createEl('div', { className: 'recipe-card-media' });
    if (recipe.imageUrl) {
      media.appendChild(createEl('img', { className: 'recipe-card-img', src: recipe.imageUrl, alt: recipe.title, loading: 'lazy' }));
    } else {
      const meta = recipeStore.getCategoryMeta(session, recipe.category);
      const ph = createEl('div', { className: `recipe-card-placeholder cat-placeholder--${meta.color || 'sage'}`, 'aria-hidden': 'true' });
      ph.appendChild(createSvg(34, 34, recipeStore.getIconShapes(meta.icon), 1.7));
      ph.appendChild(createEl('span', { className: 'placeholder-label' }, meta.label));
      media.appendChild(ph);
    }

    const badges = createEl('div', { className: 'recipe-card-badges' });
    badges.appendChild(createEl('span', { className: 'recipe-category-badge' }, recipe.category));
    if (options.isNew) {
      badges.appendChild(createEl('span', { className: 'recipe-new-badge' }, 'New'));
    }
    media.appendChild(badges);

    const heartBtn = createEl('button', {
      type: 'button',
      className: `fav-btn${recipe.favorite ? ' is-fav' : ''}`,
      'aria-pressed': String(Boolean(recipe.favorite)),
      'aria-label': recipe.favorite
        ? `Remove ${recipe.title} from favourites`
        : `Add ${recipe.title} to favourites`,
    });
    heartBtn.appendChild(
      createSvg(
        17,
        17,
        [['path', { d: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z' }]],
        2,
        recipe.favorite ? 'currentColor' : 'none'
      )
    );
    heartBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleFavorite(recipe.id);
    });
    media.appendChild(heartBtn);

    const recipeUrl = `recipe.html?id=${encodeURIComponent(recipe.id)}`;
    const body = createEl('div', { className: 'recipe-card-body' });
    const openBtn = createEl('a', { href: recipeUrl, className: 'recipe-title-btn recipe-title-link' }, recipe.title);
    body.appendChild(openBtn);
    body.appendChild(createEl('p', { className: 'recipe-card-summary' }, recipe.summary || 'A cherished family recipe ready to cook.'));

    const meta = createEl('div', { className: 'recipe-card-meta' });
    const authorLine = createEl('span', { className: 'recipe-meta-author' }, `By ${recipe.author}`);
    const details = createEl('span', { className: 'recipe-meta-stats' });
    details.appendChild(createEl('span', {}, recipe.prepTime));
    details.appendChild(createEl('span', { 'aria-hidden': 'true' }, '·'));
    details.appendChild(createEl('span', {}, `${recipe.servings} serv.`));
    meta.appendChild(authorLine);
    meta.appendChild(details);

    const dateLine = createEl('div', { className: 'recipe-card-foot' });
    dateLine.appendChild(createEl('span', { className: 'recipe-meta-date' }, `Added ${recipeStore.formatShortDate(recipe.addedAt)}`));
    const viewBtn = createEl('a', { href: recipeUrl, className: 'recipe-view-link' }, 'View recipe →');
    dateLine.appendChild(viewBtn);

    body.appendChild(meta);
    body.appendChild(dateLine);

    media.addEventListener('click', () => {
      window.location.assign(recipeUrl);
    });

    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function getFilteredAndSortedRecipes() {
    const q = state.search.trim().toLowerCase();
    const list = state.recipes.filter((r) => {
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (q) {
        const hay = [
          r.title,
          r.category,
          r.author,
          r.summary || '',
          ...(r.ingredients || []),
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === 'title') {
      return list.sort((a, b) => a.title.localeCompare(b.title));
    }
    if (state.sort === 'favourites') {
      return list.sort((a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)) || new Date(b.addedAt) - new Date(a.addedAt));
    }
    return list.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
  }

  function render() {
    const hasActiveFilter = state.category !== 'all' || Boolean(state.search.trim());
    clearSearchBtn.hidden = !state.search;
    clearAllFiltersBtn.hidden = !hasActiveFilter;

    renderKPIs();
    renderCategories();

    // Recently added (top 3 newest) — shown when not actively filtering
    recentSection.hidden = hasActiveFilter || state.recipes.length === 0;
    if (!recentSection.hidden) {
      const newest = [...state.recipes].sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt)).slice(0, 3);
      recentGrid.replaceChildren(...newest.map((r, i) => buildRecipeCard(r, { isNew: i === 0 })));
    }

    // Favourites section — shown when not actively filtering
    const favs = [...state.recipes]
      .filter((r) => r.favorite)
      .sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
    favouritesSection.hidden = hasActiveFilter;
    favouritesCountLabel.textContent = `${favs.length} ${favs.length === 1 ? 'dish' : 'dishes'}`;
    if (favs.length === 0) {
      favouritesGrid.replaceChildren();
      favouritesEmpty.hidden = false;
    } else {
      favouritesEmpty.hidden = true;
      favouritesGrid.replaceChildren(...favs.slice(0, 3).map((r) => buildRecipeCard(r)));
    }

    // All / Filtered recipes grid
    const filtered = getFilteredAndSortedRecipes();
    if (state.search.trim()) {
      allRecipesHeading.textContent = `Search results for “${state.search.trim()}”`;
      allRecipesSub.textContent = `${filtered.length} matching ${filtered.length === 1 ? 'recipe' : 'recipes'} found.`;
    } else if (state.category !== 'all') {
      allRecipesHeading.textContent = `${state.category} recipes`;
      allRecipesSub.textContent = `${filtered.length} ${filtered.length === 1 ? 'dish' : 'dishes'} in this category.`;
    } else {
      allRecipesHeading.textContent = 'All recipes';
      allRecipesSub.textContent = `${filtered.length} ${filtered.length === 1 ? 'dish' : 'dishes'} saved on your family shelf.`;
    }

    if (filtered.length === 0) {
      allRecipesGrid.replaceChildren();
      recipesEmpty.hidden = false;
    } else {
      recipesEmpty.hidden = true;
      allRecipesGrid.replaceChildren(...filtered.map((r) => buildRecipeCard(r)));
    }
  }

  /* ------------------------------------------------------------
     Recipe Actions
  ------------------------------------------------------------ */
  function toggleFavorite(recipeId) {
    const recipe = state.recipes.find((r) => r.id === recipeId);
    if (!recipe) return;
    recipe.favorite = !recipe.favorite;
    recipeStore.saveRecipes(session, state.recipes);
    render();

    if (state.detailRecipeId === recipeId && !detailModal.hidden) {
      detailFavBtn.textContent = recipe.favorite ? 'Remove favourite' : 'Add to favourites';
    }
    showToast(
      recipe.favorite ? `Added “${recipe.title}” to favourites.` : `Removed “${recipe.title}” from favourites.`,
      recipe.favorite ? 'success' : 'info'
    );
  }

  function openRecipeDetail(recipeId, triggerEl) {
    const recipe = state.recipes.find((r) => r.id === recipeId);
    if (!recipe) return;
    state.detailRecipeId = recipe.id;

    if (recipe.imageUrl) {
      detailImage.src = recipe.imageUrl;
      detailImage.alt = recipe.title;
      detailImage.hidden = false;
      detailPlaceholder.hidden = true;
    } else {
      detailImage.removeAttribute('src');
      detailImage.hidden = true;
      detailPlaceholder.replaceChildren(createSvg(40, 40, categoryIconShapes(recipe.category), 1.6));
      detailPlaceholder.hidden = false;
    }

    detailCategory.textContent = recipe.category;
    detailTitle.textContent = recipe.title;
    detailMeta.textContent = `By ${recipe.author} · Added ${recipeStore.formatShortDate(recipe.addedAt)} · ${recipe.prepTime} · Serves ${recipe.servings}`;
    detailSummary.textContent = recipe.summary || 'A family favorite saved to CookbookCloud.';

    const ingNodes = (recipe.ingredients || []).map((item) => {
      const li = createEl('li');
      const label = createEl('label', { className: 'ingredient-check' });
      const cb = createEl('input', { type: 'checkbox' });
      label.appendChild(cb);
      label.appendChild(createEl('span', {}, item));
      li.appendChild(label);
      return li;
    });
    detailIngredients.replaceChildren(...ingNodes);

    const stepNodes = (recipe.steps || []).map((step) => createEl('li', {}, step));
    detailSteps.replaceChildren(...stepNodes);

    if (recipe.notes) {
      detailNotes.textContent = recipe.notes;
      detailNotesBox.hidden = false;
    } else {
      detailNotesBox.hidden = true;
    }

    detailFavBtn.textContent = recipe.favorite ? 'Remove favourite' : 'Add to favourites';
    openModal('recipe-detail-modal', detailFavBtn, triggerEl);
  }

  detailFavBtn.addEventListener('click', () => {
    if (state.detailRecipeId) toggleFavorite(state.detailRecipeId);
  });

  detailDeleteBtn.addEventListener('click', () => {
    const idx = state.recipes.findIndex((r) => r.id === state.detailRecipeId);
    if (idx === -1) return;
    const removed = state.recipes[idx];
    state.undoDelete = { recipe: removed, index: idx };
    state.recipes.splice(idx, 1);
    recipeStore.saveRecipes(session, state.recipes);
    closeAllModals(true);
    render();

    showToast(`Deleted “${removed.title}”.`, 'info', 'Undo', () => {
      if (!state.undoDelete) return;
      state.recipes.splice(Math.min(state.undoDelete.index, state.recipes.length), 0, state.undoDelete.recipe);
      recipeStore.saveRecipes(session, state.recipes);
      const title = state.undoDelete.recipe.title;
      state.undoDelete = null;
      render();
      showToast(`Restored “${title}”.`, 'success');
    });
  });

  /* ------------------------------------------------------------
     Add Recipe Modal & Photo Upload
  ------------------------------------------------------------ */
  function clearNewPhoto() {
    state.newPhotoDataUrl = null;
    photoInput.value = '';
    photoPreview.removeAttribute('src');
    photoPreview.hidden = true;
    photoPlaceholder.hidden = false;
    photoRemoveBtn.hidden = true;
    setFieldError(photoInput, photoError, '');
  }

  function openAddRecipeModal(triggerEl, focusPhoto = false) {
    populateCategorySelect();
    addForm.reset();
    servingsInput.value = '4';
    clearNewPhoto();
    setFieldError(titleInput, titleError, '');
    setFieldError(timeInput, timeError, '');
    setFieldError(ingredientsInput, ingredientsError, '');
    setFieldError(stepsInput, stepsError, '');
    openModal('add-recipe-modal', focusPhoto ? photoBtn : titleInput, triggerEl);
  }

  photoBtn.addEventListener('click', () => photoInput.click());
  photoRemoveBtn.addEventListener('click', clearNewPhoto);

  photoInput.addEventListener('change', () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) return;
    setFieldError(photoInput, photoError, '');
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      photoInput.value = '';
      setFieldError(photoInput, photoError, 'Please select a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_RECIPE_PHOTO_BYTES) {
      photoInput.value = '';
      setFieldError(photoInput, photoError, 'Image must be under 3 MB for local storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.newPhotoDataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (state.newPhotoDataUrl) {
        photoPreview.src = state.newPhotoDataUrl;
        photoPreview.hidden = false;
        photoPlaceholder.hidden = true;
        photoRemoveBtn.hidden = false;
      }
    };
    reader.readAsDataURL(file);
  });

  addForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const prepTime = timeInput.value.trim();
    const servings = Math.max(1, Math.min(40, parseInt(servingsInput.value, 10) || 4));
    const ingredients = ingredientsInput.value.split('\n').map((s) => s.trim()).filter(Boolean);
    const steps = stepsInput.value.split('\n').map((s) => s.trim()).filter(Boolean);
    const summary = summaryInput.value.trim();
    const notes = notesInput.value.trim();

    let firstInvalid = null;
    if (!title || title.length < 2) {
      setFieldError(titleInput, titleError, 'Please enter a recipe title (at least 2 characters).');
      firstInvalid = firstInvalid || titleInput;
    } else setFieldError(titleInput, titleError, '');

    if (!prepTime) {
      setFieldError(timeInput, timeError, 'Please enter the prep or cook time.');
      firstInvalid = firstInvalid || timeInput;
    } else setFieldError(timeInput, timeError, '');

    if (ingredients.length === 0) {
      setFieldError(ingredientsInput, ingredientsError, 'Add at least one ingredient (one per line).');
      firstInvalid = firstInvalid || ingredientsInput;
    } else setFieldError(ingredientsInput, ingredientsError, '');

    if (steps.length === 0) {
      setFieldError(stepsInput, stepsError, 'Add at least one preparation step (one per line).');
      firstInvalid = firstInvalid || stepsInput;
    } else setFieldError(stepsInput, stepsError, '');

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const newRecipe = {
      id: `rec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      category: categoryInput.value || 'Mains',
      prepTime,
      servings,
      author: session.fullName,
      addedAt: new Date().toISOString(),
      favorite: Boolean(favInput.checked),
      imageUrl: state.newPhotoDataUrl,
      summary: summary || `${ingredients.length} ingredients · Ready in ${prepTime}.`,
      ingredients,
      steps,
      notes,
    };

    state.recipes.unshift(newRecipe);
    recipeStore.saveRecipes(session, state.recipes);
    state.category = 'all';
    state.search = '';
    searchInput.value = '';
    closeAllModals(true);
    render();
    showToast(`Saved “${title}” to ${session.familyName}!`, 'success');
  });

  /* ------------------------------------------------------------
     Filter, Search & Utility Events
  ------------------------------------------------------------ */
  quickAddBtn.addEventListener('click', () => openAddRecipeModal(quickAddBtn, false));
  recentAddBtn.addEventListener('click', () => openAddRecipeModal(recentAddBtn, false));
  emptyAddBtn.addEventListener('click', () => openAddRecipeModal(emptyAddBtn, false));

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    render();
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && searchInput.value.trim()) {
      event.preventDefault();
      window.location.assign(`search.html?q=${encodeURIComponent(searchInput.value.trim())}`);
    }
  });

  clearSearchBtn.addEventListener('click', () => {
    state.search = '';
    searchInput.value = '';
    searchInput.focus();
    render();
  });

  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    render();
  });

  function clearAllFilters() {
    state.category = 'all';
    state.search = '';
    searchInput.value = '';
    render();
  }

  resetCategoryBtn.addEventListener('click', () => {
    state.category = 'all';
    render();
  });
  clearAllFiltersBtn.addEventListener('click', clearAllFilters);
  emptyClearBtn.addEventListener('click', clearAllFilters);

  resetRecipesBtn.addEventListener('click', () => {
    state.recipes = recipeStore.resetRecipes(session);
    clearAllFilters();
    showToast('Sample family recipes restored.', 'success');
  });

  signOutBtn.addEventListener('click', () => {
    auth.clearSession();
    window.location.assign('login.html?signedout=1');
  });

  toastClose.addEventListener('click', hideToast);

  /* ------------------------------------------------------------
     Initialize Dashboard
  ------------------------------------------------------------ */
  const firstName = String(session.fullName || '').trim().split(/\s+/)[0] || 'Chef';

  navUserName.textContent = session.fullName;
  navFamilyName.textContent = session.familyName;
  navInitials.textContent = auth.computeInitials(session.fullName);

  if (session.photoDataUrl) {
    navImage.src = session.photoDataUrl;
    navImage.hidden = false;
    navInitials.hidden = true;
  }

  kitchenHeading.textContent = `Welcome back, ${firstName}!`;
  kitchenFamilyPill.textContent = session.familyName;
  sessionModePill.textContent = session.remembered ? 'Remembered on this device' : 'This session only';

  // Populate category select inside Add Recipe modal
  populateCategorySelect();

  state.recipes = recipeStore.loadRecipes(session);
  render();

  userBar.hidden = false;
  signedOutView.hidden = true;
  kitchenView.hidden = false;
})();
