(() => {
  'use strict';

  const auth = window.CookbookAuth;
  const recipeStore = window.CookbookRecipes;
  const session = auth.getSession();

  // Views & nav
  const userBar = document.getElementById('home-user-bar');
  const categoriesView = document.getElementById('categories-view');
  const signedOutView = document.getElementById('signed-out-view');

  const navInitials = document.getElementById('nav-avatar-initials');
  const navImage = document.getElementById('nav-avatar-image');
  const navUserName = document.getElementById('nav-user-name');
  const navFamilyName = document.getElementById('nav-family-name');
  const signOutBtn = document.getElementById('sign-out-btn');

  // Main controls & counters
  const shelfEyebrow = document.getElementById('cat-shelf-eyebrow');
  const createCategoryBtn = document.getElementById('create-category-btn');
  const statBuiltin = document.getElementById('stat-builtin-cats');
  const statCustom = document.getElementById('stat-custom-cats');
  const statTotalRecipes = document.getElementById('stat-total-recipes');

  const catCardsGrid = document.getElementById('cat-cards-grid');
  const catShowAllBtn = document.getElementById('cat-show-all-btn');
  const recipesSection = document.getElementById('cat-recipes-section');
  const recipesHeading = document.getElementById('cat-recipes-heading');
  const recipesSub = document.getElementById('cat-recipes-sub');
  const recipeSearch = document.getElementById('cat-recipe-search');
  const clearFilterBtn = document.getElementById('cat-clear-filter-btn');
  const recipesGrid = document.getElementById('cat-recipes-grid');
  const recipesEmpty = document.getElementById('cat-recipes-empty');
  const emptyResetBtn = document.getElementById('cat-empty-reset-btn');
  const resetCustomBtn = document.getElementById('reset-custom-cats-btn');

  // Create / edit modal
  const catModal = document.getElementById('category-modal');
  const catModalEyebrow = document.getElementById('category-modal-eyebrow');
  const catModalTitle = document.getElementById('category-modal-title');
  const catForm = document.getElementById('category-form');
  const catNameInput = document.getElementById('cat-name-input');
  const catNameError = document.getElementById('cat-name-error');
  const catDescInput = document.getElementById('cat-desc-input');
  const catIconPicker = document.getElementById('cat-icon-picker');
  const catColorPicker = document.getElementById('cat-color-picker');
  const catSaveBtn = document.getElementById('cat-save-btn');
  const catPreviewIcon = document.getElementById('cat-preview-icon');
  const catPreviewName = document.getElementById('cat-preview-name');
  const catPreviewDesc = document.getElementById('cat-preview-desc');

  // Delete modal
  const deleteModal = document.getElementById('delete-category-modal');
  const deleteMessage = document.getElementById('delete-cat-message');
  const deleteReassignWrap = document.getElementById('delete-reassign-wrap');
  const deleteReassignSelect = document.getElementById('delete-reassign-select');
  const confirmDeleteBtn = document.getElementById('confirm-delete-cat-btn');

  // Toast
  const toastEl = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');
  const toastClose = document.getElementById('toast-close');

  if (!session) {
    userBar.hidden = true;
    categoriesView.hidden = true;
    signedOutView.hidden = false;
    return;
  }

  const state = {
    categories: [],
    recipes: [],
    selectedCategory: 'all',
    search: '',
    editingKey: null,
    draftIcon: 'leaf',
    draftColor: 'sage',
    deletingKey: null,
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

  function refreshData() {
    state.categories = recipeStore.getCategories(session);
    state.recipes = recipeStore.loadRecipes(session);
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
    [catModal, deleteModal].forEach((m) => { m.hidden = true; });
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

  [catModal, deleteModal].forEach((backdrop) => {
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
  function renderStats() {
    const customCount = state.categories.filter((c) => c.isCustom).length;
    statBuiltin.textContent = String(recipeStore.BUILTIN_CATEGORIES.length);
    statCustom.textContent = String(customCount);
    statTotalRecipes.textContent = String(state.recipes.length);
    resetCustomBtn.hidden = customCount === 0;
  }

  function renderCategoryCards() {
    const allCard = createEl('div', {
      className: `cat-card${state.selectedCategory === 'all' ? ' is-active' : ''}`,
    });
    const allTrigger = createEl('button', {
      type: 'button',
      className: 'cat-card-main',
      'data-cat-key': 'all',
      'aria-pressed': String(state.selectedCategory === 'all'),
    });
    const allIcon = createEl('span', { className: 'cat-card-icon cat-tone--terracotta', 'aria-hidden': 'true' });
    allIcon.appendChild(createSvg(20, 20, recipeStore.getIconShapes('grid'), 1.9));
    allTrigger.appendChild(allIcon);
    allTrigger.appendChild(createEl('strong', { className: 'cat-card-title' }, 'All recipes'));
    allTrigger.appendChild(createEl('span', { className: 'cat-card-desc' }, 'Every dish in your cookbook'));
    allTrigger.appendChild(
      createEl('span', { className: 'cat-card-count' }, `${state.recipes.length} ${state.recipes.length === 1 ? 'dish' : 'dishes'}`)
    );
    allTrigger.addEventListener('click', () => {
      state.selectedCategory = 'all';
      render();
    });
    allCard.appendChild(allTrigger);

    const catNodes = state.categories.map((cat) => {
      const count = state.recipes.filter((r) => r.category === cat.key).length;
      const active = state.selectedCategory === cat.key;
      const card = createEl('div', { className: `cat-card${active ? ' is-active' : ''}` });

      const trigger = createEl('button', {
        type: 'button',
        className: 'cat-card-main',
        'data-cat-key': cat.key,
        'aria-pressed': String(active),
      });

      const topRow = createEl('div', { className: 'cat-card-top' });
      const iconWrap = createEl('span', {
        className: `cat-card-icon cat-tone--${cat.color || 'sage'}`,
        'aria-hidden': 'true',
      });
      iconWrap.appendChild(createSvg(20, 20, recipeStore.getIconShapes(cat.icon), 1.9));
      topRow.appendChild(iconWrap);
      if (cat.isCustom) {
        topRow.appendChild(createEl('span', { className: 'custom-badge' }, 'Custom'));
      }

      trigger.appendChild(topRow);
      trigger.appendChild(createEl('strong', { className: 'cat-card-title' }, cat.label));
      trigger.appendChild(createEl('span', { className: 'cat-card-desc' }, cat.description));
      trigger.appendChild(createEl('span', { className: 'cat-card-count' }, `${count} ${count === 1 ? 'dish' : 'dishes'}`));
      trigger.addEventListener('click', () => {
        state.selectedCategory = cat.key;
        render();
      });

      card.appendChild(trigger);

      if (cat.isCustom) {
        const actions = createEl('div', { className: 'cat-card-actions' });
        const editBtn = createEl('button', {
          type: 'button',
          className: 'btn-action-link',
          'aria-label': `Edit ${cat.label} category`,
        }, 'Edit');
        editBtn.addEventListener('click', () => openEditCategoryModal(cat, editBtn));

        const delBtn = createEl('button', {
          type: 'button',
          className: 'btn-action-link btn-action-link--danger',
          'aria-label': `Delete ${cat.label} category`,
        }, 'Delete');
        delBtn.addEventListener('click', () => openDeleteCategoryModal(cat, delBtn));

        actions.appendChild(editBtn);
        actions.appendChild(delBtn);
        card.appendChild(actions);
      }

      return card;
    });

    catCardsGrid.replaceChildren(allCard, ...catNodes);
    catShowAllBtn.hidden = state.selectedCategory === 'all';
  }

  function buildRecipeCard(recipe) {
    const url = `recipe.html?id=${encodeURIComponent(recipe.id)}`;
    const card = createEl('article', { className: 'recipe-card' });

    const media = createEl('div', { className: 'recipe-card-media' });
    if (recipe.imageUrl) {
      media.appendChild(createEl('img', { className: 'recipe-card-img', src: recipe.imageUrl, alt: recipe.title, loading: 'lazy' }));
    } else {
      const meta = recipeStore.getCategoryMeta(session, recipe.category);
      const ph = createEl('div', { className: 'recipe-card-placeholder', 'aria-hidden': 'true' });
      ph.appendChild(createSvg(28, 28, recipeStore.getIconShapes(meta.icon), 1.7));
      media.appendChild(ph);
    }

    const badges = createEl('div', { className: 'recipe-card-badges' });
    badges.appendChild(createEl('span', { className: 'recipe-category-badge' }, recipe.category));
    media.appendChild(badges);

    const heartBtn = createEl('button', {
      type: 'button',
      className: `fav-btn${recipe.favorite ? ' is-fav' : ''}`,
      'aria-pressed': String(Boolean(recipe.favorite)),
      'aria-label': recipe.favorite ? `Remove ${recipe.title} from favourites` : `Add ${recipe.title} to favourites`,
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
      recipe.favorite = !recipe.favorite;
      recipeStore.updateRecipe(session, recipe);
      refreshData();
      render();
      showToast(
        recipe.favorite ? `Added “${recipe.title}” to favourites.` : `Removed “${recipe.title}” from favourites.`,
        recipe.favorite ? 'success' : 'info'
      );
    });
    media.appendChild(heartBtn);
    media.addEventListener('click', () => window.location.assign(url));

    const body = createEl('div', { className: 'recipe-card-body' });
    body.appendChild(createEl('a', { href: url, className: 'recipe-title-btn recipe-title-link' }, recipe.title));
    body.appendChild(createEl('p', { className: 'recipe-card-summary' }, recipe.summary || 'A cherished family recipe.'));

    // Quick category reassignment control
    const reassignRow = createEl('div', { className: 'cat-reassign-row' });
    reassignRow.appendChild(createEl('label', { className: 'cat-reassign-label', for: `cat-move-${recipe.id}` }, 'Category'));
    const select = createEl('select', {
      id: `cat-move-${recipe.id}`,
      className: 'role-select cat-move-select',
      'aria-label': `Change category for ${recipe.title}`,
    });
    state.categories.forEach((c) => {
      const opt = createEl('option', { value: c.key }, c.label);
      opt.selected = recipe.category === c.key;
      select.appendChild(opt);
    });
    select.addEventListener('change', () => {
      const nextCat = select.value;
      if (nextCat === recipe.category) return;
      recipe.category = nextCat;
      recipeStore.updateRecipe(session, recipe);
      refreshData();
      render();
      showToast(`Moved “${recipe.title}” to ${nextCat}.`, 'success');
    });
    reassignRow.appendChild(select);

    const foot = createEl('div', { className: 'recipe-card-foot' });
    foot.appendChild(createEl('span', { className: 'recipe-meta-date' }, `${recipe.prepTime} · ${recipe.servings} serv.`));
    foot.appendChild(createEl('a', { href: url, className: 'recipe-view-link' }, 'View recipe →'));

    body.appendChild(reassignRow);
    body.appendChild(foot);

    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function renderRecipes() {
    const q = state.search.trim().toLowerCase();
    const filtered = state.recipes.filter((r) => {
      if (state.selectedCategory !== 'all' && r.category !== state.selectedCategory) return false;
      if (q) {
        const hay = `${r.title} ${r.category} ${r.author} ${r.summary || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));

    const hasFilter = state.selectedCategory !== 'all' || Boolean(q);
    clearFilterBtn.hidden = !hasFilter;

    if (state.selectedCategory === 'all') {
      recipesHeading.textContent = q ? `Search results for “${state.search.trim()}”` : 'All recipes';
      recipesSub.textContent = `${filtered.length} ${filtered.length === 1 ? 'dish' : 'dishes'} across ${state.categories.length} categories.`;
    } else {
      recipesHeading.textContent = state.selectedCategory;
      recipesSub.textContent = `${filtered.length} ${filtered.length === 1 ? 'dish' : 'dishes'} in this category.`;
    }

    if (filtered.length === 0) {
      recipesGrid.replaceChildren();
      recipesEmpty.hidden = false;
    } else {
      recipesEmpty.hidden = true;
      recipesGrid.replaceChildren(...filtered.map(buildRecipeCard));
    }
  }

  function render() {
    renderStats();
    renderCategoryCards();
    renderRecipes();
  }

  /* ------------------------------------------------------------
     Create / Edit Custom Category Modal
  ------------------------------------------------------------ */
  function renderPreview() {
    catPreviewIcon.className = `cat-card-icon cat-tone--${state.draftColor}`;
    catPreviewIcon.replaceChildren(createSvg(20, 20, recipeStore.getIconShapes(state.draftIcon), 1.9));
    catPreviewName.textContent = catNameInput.value.trim() || 'New Category';
    catPreviewDesc.textContent = catDescInput.value.trim() || 'Custom family recipe collection';
  }

  function renderPickers() {
    const iconBtns = recipeStore.CATEGORY_ICONS.map((icon) => {
      const active = state.draftIcon === icon.key;
      const btn = createEl('button', {
        type: 'button',
        className: `icon-choice${active ? ' is-selected' : ''}`,
        'data-icon': icon.key,
        'aria-pressed': String(active),
        'aria-label': icon.label,
        title: icon.label,
      });
      btn.appendChild(createSvg(18, 18, recipeStore.getIconShapes(icon.key), 1.9));
      btn.addEventListener('click', () => {
        state.draftIcon = icon.key;
        renderPickers();
        renderPreview();
      });
      return btn;
    });
    catIconPicker.replaceChildren(...iconBtns);

    const colorBtns = recipeStore.CATEGORY_COLORS.map((col) => {
      const active = state.draftColor === col.key;
      const btn = createEl('button', {
        type: 'button',
        className: `color-choice cat-tone--${col.key}${active ? ' is-selected' : ''}`,
        'data-color': col.key,
        'aria-pressed': String(active),
        'aria-label': col.label,
        title: col.label,
      });
      btn.addEventListener('click', () => {
        state.draftColor = col.key;
        renderPickers();
        renderPreview();
      });
      return btn;
    });
    catColorPicker.replaceChildren(...colorBtns);
  }

  function openCreateCategoryModal(triggerEl) {
    state.editingKey = null;
    state.draftIcon = 'leaf';
    state.draftColor = 'sage';
    catModalEyebrow.textContent = 'Custom Collection';
    catModalTitle.textContent = 'Create custom category';
    catSaveBtn.textContent = 'Create category';
    catNameInput.value = '';
    catDescInput.value = '';
    setFieldError(catNameInput, catNameError, '');
    renderPickers();
    renderPreview();
    openModal('category-modal', catNameInput, triggerEl);
  }

  function openEditCategoryModal(cat, triggerEl) {
    state.editingKey = cat.key;
    state.draftIcon = cat.icon || 'leaf';
    state.draftColor = cat.color || 'sage';
    catModalEyebrow.textContent = 'Edit Collection';
    catModalTitle.textContent = `Edit “${cat.label}”`;
    catSaveBtn.textContent = 'Save changes';
    catNameInput.value = cat.label;
    catDescInput.value = cat.description || '';
    setFieldError(catNameInput, catNameError, '');
    renderPickers();
    renderPreview();
    openModal('category-modal', catNameInput, triggerEl);
  }

  catNameInput.addEventListener('input', () => {
    renderPreview();
    if (!catNameError.hidden) setFieldError(catNameInput, catNameError, '');
  });
  catDescInput.addEventListener('input', renderPreview);

  catForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const payload = {
      label: catNameInput.value.trim(),
      description: catDescInput.value.trim(),
      icon: state.draftIcon,
      color: state.draftColor,
    };

    const result = state.editingKey
      ? recipeStore.updateCustomCategory(session, state.editingKey, payload)
      : recipeStore.createCustomCategory(session, payload);

    if (!result.ok) {
      setFieldError(catNameInput, catNameError, result.error);
      catNameInput.focus();
      return;
    }

    const wasEditing = Boolean(state.editingKey);
    const prevKey = state.editingKey;
    refreshData();
    if (wasEditing && state.selectedCategory === prevKey) {
      state.selectedCategory = result.category.key;
    } else if (!wasEditing) {
      state.selectedCategory = result.category.key;
    }
    closeAllModals(true);
    render();
    showToast(
      wasEditing ? `Updated category “${result.category.label}”.` : `Created custom category “${result.category.label}”.`,
      'success'
    );
  });

  /* ------------------------------------------------------------
     Delete Custom Category Modal
  ------------------------------------------------------------ */
  function openDeleteCategoryModal(cat, triggerEl) {
    state.deletingKey = cat.key;
    const count = state.recipes.filter((r) => r.category === cat.key).length;

    if (count > 0) {
      deleteMessage.textContent = `“${cat.label}” contains ${count} ${count === 1 ? 'recipe' : 'recipes'}. Choose where to move ${count === 1 ? 'it' : 'them'} before deleting.`;
      const targets = state.categories.filter((c) => c.key !== cat.key);
      deleteReassignSelect.replaceChildren(
        ...targets.map((t) => {
          const opt = createEl('option', { value: t.key }, t.label);
          if (t.key === 'Traditional Food') opt.selected = true;
          return opt;
        })
      );
      deleteReassignWrap.hidden = false;
    } else {
      deleteMessage.textContent = `Remove the empty custom category “${cat.label}”?`;
      deleteReassignWrap.hidden = true;
    }

    openModal('delete-category-modal', confirmDeleteBtn, triggerEl);
  }

  confirmDeleteBtn.addEventListener('click', () => {
    if (!state.deletingKey) return;
    const fallback = deleteReassignWrap.hidden ? 'Traditional Food' : deleteReassignSelect.value || 'Traditional Food';
    const removedName = state.deletingKey;
    const result = recipeStore.deleteCustomCategory(session, removedName, fallback);
    if (!result.ok) {
      showToast(result.error, 'info');
      closeAllModals(true);
      return;
    }

    if (state.selectedCategory === removedName) {
      state.selectedCategory = 'all';
    }
    state.deletingKey = null;
    refreshData();
    closeAllModals(true);
    render();
    showToast(
      result.movedCount > 0
        ? `Deleted “${removedName}” and moved ${result.movedCount} ${result.movedCount === 1 ? 'recipe' : 'recipes'} to ${fallback}.`
        : `Deleted custom category “${removedName}”.`,
      'info'
    );
  });

  /* ------------------------------------------------------------
     Events & Utility Actions
  ------------------------------------------------------------ */
  createCategoryBtn.addEventListener('click', () => openCreateCategoryModal(createCategoryBtn));

  function resetFilters() {
    state.selectedCategory = 'all';
    state.search = '';
    recipeSearch.value = '';
    render();
  }

  catShowAllBtn.addEventListener('click', () => {
    state.selectedCategory = 'all';
    render();
  });
  clearFilterBtn.addEventListener('click', resetFilters);
  emptyResetBtn.addEventListener('click', resetFilters);

  recipeSearch.addEventListener('input', () => {
    state.search = recipeSearch.value;
    renderRecipes();
  });

  resetCustomBtn.addEventListener('click', () => {
    const customs = recipeStore.loadCustomCategories(session);
    const recipes = recipeStore.loadRecipes(session);
    const customKeys = new Set(customs.map((c) => c.key));
    let moved = 0;
    recipes.forEach((r) => {
      if (customKeys.has(r.category)) {
        r.category = 'Traditional Food';
        moved += 1;
      }
    });
    if (moved > 0) recipeStore.saveRecipes(session, recipes);
    recipeStore.resetCustomCategories(session);
    state.selectedCategory = 'all';
    refreshData();
    render();
    showToast(
      moved > 0
        ? `Cleared custom categories and moved ${moved} ${moved === 1 ? 'recipe' : 'recipes'} to Traditional Food.`
        : 'Custom categories cleared.',
      'info'
    );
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
  shelfEyebrow.textContent = session.familyName;
  if (session.photoDataUrl) {
    navImage.src = session.photoDataUrl;
    navImage.hidden = false;
    navInitials.hidden = true;
  }

  refreshData();
  try {
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('category');
    if (catParam && state.categories.some((c) => c.key === catParam)) {
      state.selectedCategory = catParam;
    }
  } catch {
    // Ignore parse failures
  }

  render();
  userBar.hidden = false;
  signedOutView.hidden = true;
  categoriesView.hidden = false;

  if (recipesSection && state.selectedCategory !== 'all' && typeof recipesSection.scrollIntoView === 'function') {
    recipesSection.scrollIntoView({ behavior: 'smooth' });
  }
})();
