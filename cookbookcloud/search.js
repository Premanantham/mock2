(() => {
  'use strict';

  const auth = window.CookbookAuth;
  const recipeStore = window.CookbookRecipes;
  const session = auth.getSession();

  const RECENT_SEARCHES_KEY_PREFIX = 'cookbookcloud_recent_searches_v1:';
  const MAX_RECENT = 6;
  const SAMPLE_SUGGESTIONS = [
    { label: 'Saffron', query: 'saffron', scope: 'ingredients' },
    { label: 'Roasting', query: 'roasting', scope: 'method' },
    { label: 'Rosa', query: 'Rosa', scope: 'author' },
    { label: 'Desserts', query: 'Desserts', scope: 'category' },
    { label: 'Garlic', query: 'garlic', scope: 'ingredients' },
    { label: 'Steaming', query: 'steaming', scope: 'method' },
    { label: 'Hibiscus', query: 'hibiscus', scope: 'title' },
  ];

  // Views & nav
  const userBar = document.getElementById('home-user-bar');
  const searchView = document.getElementById('search-view');
  const signedOutView = document.getElementById('signed-out-view');

  const navInitials = document.getElementById('nav-avatar-initials');
  const navImage = document.getElementById('nav-avatar-image');
  const navUserName = document.getElementById('nav-user-name');
  const navFamilyName = document.getElementById('nav-family-name');
  const signOutBtn = document.getElementById('sign-out-btn');

  // Search controls
  const shelfEyebrow = document.getElementById('search-shelf-eyebrow');
  const searchForm = document.getElementById('smart-search-form');
  const queryInput = document.getElementById('smart-query');
  const clearBtn = document.getElementById('smart-clear-btn');
  const scopeChips = document.getElementById('scope-chips');
  const suggestionChips = document.getElementById('suggestion-chips');
  const recentRow = document.getElementById('recent-searches-row');
  const recentChips = document.getElementById('recent-search-chips');
  const clearRecentBtn = document.getElementById('clear-recent-btn');

  // Filter controls
  const filterCategory = document.getElementById('filter-category');
  const filterMethod = document.getElementById('filter-method');
  const filterAuthor = document.getElementById('filter-author');
  const filterTime = document.getElementById('filter-time');
  const filterFavOnly = document.getElementById('filter-fav-only');
  const sortSelect = document.getElementById('search-sort');

  // Results elements
  const resultsHeading = document.getElementById('results-heading');
  const resultsCount = document.getElementById('results-count');
  const activeFilterPills = document.getElementById('active-filter-pills');
  const resultsGrid = document.getElementById('search-results-grid');
  const searchEmpty = document.getElementById('search-empty');
  const emptyResetBtn = document.getElementById('empty-reset-all-btn');

  // Toast
  const toastEl = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');
  const toastClose = document.getElementById('toast-close');

  if (!session) {
    userBar.hidden = true;
    searchView.hidden = true;
    signedOutView.hidden = false;
    return;
  }

  const recentKey =
    RECENT_SEARCHES_KEY_PREFIX + String(session.familyName || 'default').trim().toLowerCase().replace(/\s+/g, '-');

  const state = {
    recipes: [],
    categories: [],
    query: '',
    scope: 'all',
    category: 'all',
    method: 'all',
    author: 'all',
    maxTime: 'all',
    favOnly: false,
    sort: 'relevance',
    recent: [],
    toastTimer: null,
  };

  /* ------------------------------------------------------------
     DOM Helpers (100% XSS-safe)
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

  function appendHighlightedText(parent, text, tokens) {
    const source = String(text || '');
    if (!tokens || tokens.length === 0) {
      parent.textContent = source;
      return;
    }
    const escaped = tokens
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .filter(Boolean);
    if (escaped.length === 0) {
      parent.textContent = source;
      return;
    }
    const re = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = source.split(re);
    const lowerTokens = new Set(tokens.map((t) => t.toLowerCase()));
    parts.forEach((part) => {
      if (!part) return;
      if (lowerTokens.has(part.toLowerCase())) {
        parent.appendChild(createEl('mark', { className: 'search-highlight' }, part));
      } else {
        parent.appendChild(document.createTextNode(part));
      }
    });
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
    }, 3600);
  }

  function hideToast() {
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    toastEl.hidden = true;
  }

  /* ------------------------------------------------------------
     Recent Searches Persistence
  ------------------------------------------------------------ */
  function loadRecentSearches() {
    try {
      const raw = window.localStorage.getItem(recentKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((s) => typeof s === 'string' && s.trim()).slice(0, MAX_RECENT);
      }
    } catch {
      // Ignore storage access errors
    }
    return [];
  }

  function saveRecentSearch(q) {
    const clean = String(q || '').trim();
    if (clean.length < 2) return;
    state.recent = [clean, ...state.recent.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, MAX_RECENT);
    try {
      window.localStorage.setItem(recentKey, JSON.stringify(state.recent));
    } catch {
      // Ignore quota errors
    }
    renderRecentChips();
  }

  function clearRecentSearches() {
    state.recent = [];
    try {
      window.localStorage.removeItem(recentKey);
    } catch {
      // Ignore storage errors
    }
    renderRecentChips();
  }

  /* ------------------------------------------------------------
     Smart Scoring & Matching Engine
  ------------------------------------------------------------ */
  function tokenize(q) {
    return String(q || '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
  }

  function scoreRecipe(recipe, tokens, scope) {
    const methods = recipeStore.getCookingMethods(recipe);
    const fields = {
      title: { label: 'Name', text: recipe.title || '', weight: 10 },
      ingredients: {
        label: 'Ingredient',
        text: (recipe.ingredientItems || []).map((i) => `${i.qty} ${i.name}`).join(' · '),
        weight: 6,
      },
      category: { label: 'Category', text: recipe.category || '', weight: 7 },
      method: { label: 'Method', text: methods.join(', '), weight: 5 },
      author: { label: 'Chef', text: recipe.author || '', weight: 7 },
    };

    if (tokens.length === 0) {
      return { matches: true, score: 0, matchedFields: [], methods };
    }

    const activeKeys = scope === 'all' ? Object.keys(fields) : [scope];
    let totalScore = 0;
    const matchedLabels = new Set();

    for (const token of tokens) {
      let tokenMatched = false;
      for (const key of activeKeys) {
        const f = fields[key];
        const lower = f.text.toLowerCase();
        if (lower.includes(token)) {
          tokenMatched = true;
          matchedLabels.add(f.label);
          totalScore += f.weight;
          if (key === 'title' && lower.startsWith(token)) totalScore += 4;
        }
      }
      // Also allow summary match when searching all fields
      if (!tokenMatched && scope === 'all' && String(recipe.summary || '').toLowerCase().includes(token)) {
        tokenMatched = true;
        matchedLabels.add('Description');
        totalScore += 3;
      }
      if (!tokenMatched) {
        return { matches: false, score: 0, matchedFields: [], methods };
      }
    }

    return { matches: true, score: totalScore, matchedFields: Array.from(matchedLabels), methods };
  }

  function getMatches() {
    const tokens = tokenize(state.query);
    const entries = [];

    for (const recipe of state.recipes) {
      const methods = recipeStore.getCookingMethods(recipe);
      const mins = recipeStore.parseDurationMinutes(recipe.prepTime);

      if (state.category !== 'all' && recipe.category !== state.category) continue;
      if (state.method !== 'all' && !methods.includes(state.method)) continue;
      if (state.author !== 'all' && recipe.author !== state.author) continue;
      if (state.favOnly && !recipe.favorite) continue;

      if (state.maxTime === '30' && mins > 30) continue;
      if (state.maxTime === '60' && mins > 60) continue;
      if (state.maxTime === '61' && mins <= 60) continue;

      const evalRes = scoreRecipe(recipe, tokens, state.scope);
      if (!evalRes.matches) continue;

      entries.push({ recipe, score: evalRes.score, matchedFields: evalRes.matchedFields, methods, mins });
    }

    if (state.sort === 'title') {
      entries.sort((a, b) => a.recipe.title.localeCompare(b.recipe.title));
    } else if (state.sort === 'quickest') {
      entries.sort((a, b) => a.mins - b.mins || a.recipe.title.localeCompare(b.recipe.title));
    } else if (state.sort === 'newest') {
      entries.sort((a, b) => new Date(b.recipe.addedAt) - new Date(a.recipe.addedAt));
    } else {
      entries.sort((a, b) => b.score - a.score || new Date(b.recipe.addedAt) - new Date(a.recipe.addedAt));
    }

    return { entries, tokens };
  }

  /* ------------------------------------------------------------
     Rendering
  ------------------------------------------------------------ */
  function populateFilterDropdowns() {
    filterCategory.replaceChildren(
      createEl('option', { value: 'all' }, 'All categories'),
      ...state.categories.map((c) => createEl('option', { value: c.key }, c.label))
    );

    const methodSet = new Set();
    const authorSet = new Set();
    state.recipes.forEach((r) => {
      recipeStore.getCookingMethods(r).forEach((m) => methodSet.add(m));
      if (r.author) authorSet.add(r.author);
    });

    filterMethod.replaceChildren(
      createEl('option', { value: 'all' }, 'All methods'),
      ...Array.from(methodSet).sort().map((m) => createEl('option', { value: m }, m))
    );

    filterAuthor.replaceChildren(
      createEl('option', { value: 'all' }, 'All family chefs'),
      ...Array.from(authorSet).sort().map((a) => createEl('option', { value: a }, a))
    );
  }

  function renderSuggestions() {
    const nodes = SAMPLE_SUGGESTIONS.map((item) => {
      const btn = createEl('button', { type: 'button', className: 'suggestion-chip' }, item.label);
      btn.addEventListener('click', () => {
        state.query = item.query;
        queryInput.value = item.query;
        setScope(item.scope);
        saveRecentSearch(item.query);
        renderResults();
      });
      return btn;
    });
    suggestionChips.replaceChildren(...nodes);
  }

  function renderRecentChips() {
    if (state.recent.length === 0) {
      recentRow.hidden = true;
      return;
    }
    recentRow.hidden = false;
    const nodes = state.recent.map((term) => {
      const btn = createEl('button', { type: 'button', className: 'suggestion-chip suggestion-chip--recent' }, term);
      btn.addEventListener('click', () => {
        state.query = term;
        queryInput.value = term;
        renderResults();
      });
      return btn;
    });
    recentChips.replaceChildren(...nodes);
  }

  function setScope(nextScope) {
    state.scope = nextScope;
    Array.from(scopeChips.querySelectorAll('.filter-pill')).forEach((btn) => {
      const active = btn.getAttribute('data-scope') === nextScope;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function renderActivePills() {
    const pills = [];
    const addPill = (label, onRemove) => {
      const pill = createEl('button', { type: 'button', className: 'active-filter-pill', 'aria-label': `Remove filter ${label}` });
      pill.appendChild(createEl('span', {}, label));
      pill.appendChild(createEl('span', { className: 'pill-x', 'aria-hidden': 'true' }, '×'));
      pill.addEventListener('click', onRemove);
      pills.push(pill);
    };

    if (state.query.trim()) {
      addPill(`Query: “${state.query.trim()}”`, () => {
        state.query = '';
        queryInput.value = '';
        renderResults();
      });
    }
    if (state.scope !== 'all') {
      const names = { title: 'Recipe name', ingredients: 'Ingredients', category: 'Category', method: 'Cooking method', author: 'Family member' };
      addPill(`In: ${names[state.scope] || state.scope}`, () => {
        setScope('all');
        renderResults();
      });
    }
    if (state.category !== 'all') {
      addPill(`Category: ${state.category}`, () => {
        state.category = 'all';
        filterCategory.value = 'all';
        renderResults();
      });
    }
    if (state.method !== 'all') {
      addPill(`Method: ${state.method}`, () => {
        state.method = 'all';
        filterMethod.value = 'all';
        renderResults();
      });
    }
    if (state.author !== 'all') {
      addPill(`Chef: ${state.author}`, () => {
        state.author = 'all';
        filterAuthor.value = 'all';
        renderResults();
      });
    }
    if (state.maxTime !== 'all') {
      const labels = { '30': '≤ 30 min', '60': '≤ 1 hour', '61': '> 1 hour' };
      addPill(`Time: ${labels[state.maxTime]}`, () => {
        state.maxTime = 'all';
        filterTime.value = 'all';
        renderResults();
      });
    }
    if (state.favOnly) {
      addPill('Favourites only', () => {
        state.favOnly = false;
        filterFavOnly.checked = false;
        renderResults();
      });
    }

    if (pills.length === 0) {
      activeFilterPills.replaceChildren();
      activeFilterPills.hidden = true;
      return;
    }

    const clearAll = createEl('button', { type: 'button', className: 'inline-link link-subtle pills-clear-all' }, 'Clear all');
    clearAll.addEventListener('click', resetAllFilters);
    activeFilterPills.replaceChildren(...pills, clearAll);
    activeFilterPills.hidden = false;
  }

  function buildSearchCard(entry, tokens) {
    const { recipe, matchedFields, methods } = entry;
    const url = `recipe.html?id=${encodeURIComponent(recipe.id)}`;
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
      state.recipes = recipeStore.loadRecipes(session);
      renderResults();
      showToast(
        recipe.favorite ? `Added “${recipe.title}” to favourites.` : `Removed “${recipe.title}” from favourites.`,
        recipe.favorite ? 'success' : 'info'
      );
    });
    media.appendChild(heartBtn);
    media.addEventListener('click', () => {
      if (state.query.trim()) saveRecentSearch(state.query);
      window.location.assign(url);
    });

    const body = createEl('div', { className: 'recipe-card-body' });

    const titleLink = createEl('a', { href: url, className: 'recipe-title-btn recipe-title-link' });
    appendHighlightedText(titleLink, recipe.title, tokens);
    titleLink.addEventListener('click', () => {
      if (state.query.trim()) saveRecentSearch(state.query);
    });
    body.appendChild(titleLink);

    if (matchedFields.length > 0) {
      body.appendChild(createEl('span', { className: 'match-reason-badge' }, `Matched: ${matchedFields.join(' · ')}`));
    }

    const summaryEl = createEl('p', { className: 'recipe-card-summary' });
    appendHighlightedText(summaryEl, recipe.summary || 'A cherished family recipe.', tokens);
    body.appendChild(summaryEl);

    // Method tags row
    if (methods.length > 0) {
      const methodRow = createEl('div', { className: 'method-tag-row' });
      methods.slice(0, 3).forEach((m) => {
        const chip = createEl('span', { className: 'method-tag' });
        appendHighlightedText(chip, m, tokens);
        methodRow.appendChild(chip);
      });
      body.appendChild(methodRow);
    }

    const meta = createEl('div', { className: 'recipe-card-meta' });
    const authorLine = createEl('span', { className: 'recipe-meta-author' });
    authorLine.appendChild(document.createTextNode('By '));
    appendHighlightedText(authorLine, recipe.author, tokens);
    meta.appendChild(authorLine);
    meta.appendChild(createEl('span', { className: 'recipe-meta-stats' }, `${recipe.prepTime} · ${recipe.servings} serv.`));

    const foot = createEl('div', { className: 'recipe-card-foot' });
    foot.appendChild(createEl('span', { className: 'recipe-meta-date' }, `Added ${recipeStore.formatShortDate(recipe.addedAt)}`));
    const viewLink = createEl('a', { href: url, className: 'recipe-view-link' }, 'View recipe →');
    viewLink.addEventListener('click', () => {
      if (state.query.trim()) saveRecentSearch(state.query);
    });
    foot.appendChild(viewLink);

    body.appendChild(meta);
    body.appendChild(foot);
    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function renderResults() {
    clearBtn.hidden = !state.query;
    const { entries, tokens } = getMatches();

    renderActivePills();

    if (state.query.trim()) {
      resultsHeading.textContent = `Results for “${state.query.trim()}”`;
    } else {
      resultsHeading.textContent = 'Matching recipes';
    }
    resultsCount.textContent = `${entries.length} of ${state.recipes.length} ${state.recipes.length === 1 ? 'recipe' : 'recipes'} shown`;

    if (entries.length === 0) {
      resultsGrid.replaceChildren();
      searchEmpty.hidden = false;
    } else {
      searchEmpty.hidden = true;
      resultsGrid.replaceChildren(...entries.map((entry) => buildSearchCard(entry, tokens)));
    }
  }

  function resetAllFilters() {
    state.query = '';
    state.category = 'all';
    state.method = 'all';
    state.author = 'all';
    state.maxTime = 'all';
    state.favOnly = false;
    queryInput.value = '';
    filterCategory.value = 'all';
    filterMethod.value = 'all';
    filterAuthor.value = 'all';
    filterTime.value = 'all';
    filterFavOnly.checked = false;
    setScope('all');
    renderResults();
  }

  /* ------------------------------------------------------------
     Events
  ------------------------------------------------------------ */
  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    state.query = queryInput.value;
    if (state.query.trim()) saveRecentSearch(state.query);
    renderResults();
  });

  queryInput.addEventListener('input', () => {
    state.query = queryInput.value;
    renderResults();
  });

  clearBtn.addEventListener('click', () => {
    state.query = '';
    queryInput.value = '';
    queryInput.focus();
    renderResults();
  });

  Array.from(scopeChips.querySelectorAll('.filter-pill')).forEach((btn) => {
    btn.addEventListener('click', () => {
      setScope(btn.getAttribute('data-scope') || 'all');
      renderResults();
    });
  });

  filterCategory.addEventListener('change', () => { state.category = filterCategory.value; renderResults(); });
  filterMethod.addEventListener('change', () => { state.method = filterMethod.value; renderResults(); });
  filterAuthor.addEventListener('change', () => { state.author = filterAuthor.value; renderResults(); });
  filterTime.addEventListener('change', () => { state.maxTime = filterTime.value; renderResults(); });
  filterFavOnly.addEventListener('change', () => { state.favOnly = filterFavOnly.checked; renderResults(); });
  sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; renderResults(); });

  emptyResetBtn.addEventListener('click', resetAllFilters);
  clearRecentBtn.addEventListener('click', clearRecentSearches);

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

  state.categories = recipeStore.getCategories(session);
  state.recipes = recipeStore.loadRecipes(session);
  state.recent = loadRecentSearches();

  populateFilterDropdowns();
  renderSuggestions();
  renderRecentChips();

  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    if (q) {
      state.query = q;
      queryInput.value = q;
    }
    const cat = params.get('category');
    if (cat && state.categories.some((c) => c.key === cat)) {
      state.category = cat;
      filterCategory.value = cat;
    }
  } catch {
    // Ignore parse failures
  }

  renderResults();
  userBar.hidden = false;
  signedOutView.hidden = true;
  searchView.hidden = false;
})();
