(() => {
  'use strict';

  const RECIPES_STORAGE_PREFIX = 'cookbookcloud_recipes_v1:';
  const CATEGORIES_STORAGE_PREFIX = 'cookbookcloud_categories_v1:';
  const ROSTER_STORAGE_PREFIX = 'cookbookcloud_family_roster_v1:';

  const BUILTIN_CATEGORIES = [
    {
      key: 'Breakfast',
      label: 'Breakfast',
      description: 'Slow weekend mornings & griddle favorites',
      icon: 'sun',
      color: 'amber',
      isCustom: false,
    },
    {
      key: 'Lunch',
      label: 'Lunch',
      description: 'Midday soups, bowls & light plates',
      icon: 'bowl',
      color: 'sage',
      isCustom: false,
    },
    {
      key: 'Dinner',
      label: 'Dinner',
      description: 'Comforting evening table centerpieces',
      icon: 'utensils',
      color: 'terracotta',
      isCustom: false,
    },
    {
      key: 'Snacks',
      label: 'Snacks',
      description: 'Crisp bites & afternoon nibbles',
      icon: 'flame',
      color: 'amber',
      isCustom: false,
    },
    {
      key: 'Desserts',
      label: 'Desserts',
      description: 'Custards, cakes & sweet traditions',
      icon: 'sparkle',
      color: 'plum',
      isCustom: false,
    },
    {
      key: 'Traditional Food',
      label: 'Traditional Food',
      description: 'Passed-down heirloom family classics',
      icon: 'book',
      color: 'espresso',
      isCustom: false,
    },
    {
      key: 'Festival Food',
      label: 'Festival Food',
      description: 'Celebratory feasts & holiday spreads',
      icon: 'star',
      color: 'terracotta',
      isCustom: false,
    },
    {
      key: 'Drinks',
      label: 'Drinks',
      description: 'Teas, coolers, tonics & warm mugs',
      icon: 'cup',
      color: 'teal',
      isCustom: false,
    },
  ];

  // Maps older prototype category keys cleanly into the expanded 8-category system
  const LEGACY_CATEGORY_MAP = {
    Mains: 'Dinner',
    Baking: 'Traditional Food',
    Soups: 'Lunch',
    Salads: 'Lunch',
  };

  const CATEGORY_ICONS = [
    { key: 'leaf', label: 'Herb' },
    { key: 'flame', label: 'Spiced' },
    { key: 'bowl', label: 'Bowl' },
    { key: 'utensils', label: 'Plate' },
    { key: 'cup', label: 'Drink' },
    { key: 'sparkle', label: 'Sweet' },
    { key: 'book', label: 'Heirloom' },
    { key: 'star', label: 'Special' },
  ];

  const CATEGORY_COLORS = [
    { key: 'terracotta', label: 'Terracotta' },
    { key: 'sage', label: 'Sage' },
    { key: 'teal', label: 'Slate Teal' },
    { key: 'amber', label: 'Amber' },
    { key: 'plum', label: 'Plum' },
    { key: 'espresso', label: 'Espresso' },
  ];

  function familySlug(familyName) {
    return String(familyName || 'default').trim().toLowerCase().replace(/\s+/g, '-');
  }

  function deriveSurname(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    return parts.length >= 2 ? parts[parts.length - 1] : 'Rivera';
  }

  function getCustomCategoriesKey(session) {
    return CATEGORIES_STORAGE_PREFIX + familySlug(session && session.familyName);
  }

  function loadCustomCategories(session) {
    try {
      const raw = window.localStorage.getItem(getCustomCategoriesKey(session));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed
            .filter((c) => c && c.key && c.label)
            .map((c) => ({
              key: String(c.key),
              label: String(c.label).trim(),
              description: String(c.description || '').trim() || 'Custom family recipe collection',
              icon: CATEGORY_ICONS.some((i) => i.key === c.icon) ? c.icon : 'leaf',
              color: CATEGORY_COLORS.some((col) => col.key === c.color) ? c.color : 'sage',
              isCustom: true,
              createdAt: c.createdAt || new Date().toISOString(),
            }));
        }
      }
    } catch {
      // Ignore storage access errors
    }
    return [];
  }

  function saveCustomCategories(session, list) {
    try {
      window.localStorage.setItem(getCustomCategoriesKey(session), JSON.stringify(list));
    } catch {
      // Ignore quota errors
    }
  }

  function getCategories(session) {
    return [...BUILTIN_CATEGORIES, ...loadCustomCategories(session)];
  }

  function createCustomCategory(session, { label, description = '', icon = 'leaf', color = 'sage' }) {
    const cleanLabel = String(label || '').trim();
    if (cleanLabel.length < 2) {
      return { ok: false, error: 'Category name must be at least 2 characters.' };
    }
    if (cleanLabel.length > 32) {
      return { ok: false, error: 'Category name must be 32 characters or fewer.' };
    }
    const existing = getCategories(session);
    if (existing.some((c) => c.label.toLowerCase() === cleanLabel.toLowerCase())) {
      return { ok: false, error: `A category named “${cleanLabel}” already exists.` };
    }

    const customs = loadCustomCategories(session);
    const next = {
      key: cleanLabel,
      label: cleanLabel,
      description: String(description || '').trim() || 'Custom family recipe collection',
      icon: CATEGORY_ICONS.some((i) => i.key === icon) ? icon : 'leaf',
      color: CATEGORY_COLORS.some((col) => col.key === color) ? color : 'sage',
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
    customs.push(next);
    saveCustomCategories(session, customs);
    return { ok: true, category: next };
  }

  function updateCustomCategory(session, originalKey, { label, description = '', icon = 'leaf', color = 'sage' }) {
    const customs = loadCustomCategories(session);
    const idx = customs.findIndex((c) => c.key === originalKey);
    if (idx === -1) return { ok: false, error: 'Custom category not found.' };

    const cleanLabel = String(label || '').trim();
    if (cleanLabel.length < 2) {
      return { ok: false, error: 'Category name must be at least 2 characters.' };
    }
    if (cleanLabel.length > 32) {
      return { ok: false, error: 'Category name must be 32 characters or fewer.' };
    }

    const allCats = getCategories(session);
    const conflict = allCats.some(
      (c) => c.key !== originalKey && c.label.toLowerCase() === cleanLabel.toLowerCase()
    );
    if (conflict) {
      return { ok: false, error: `A category named “${cleanLabel}” already exists.` };
    }

    const updated = {
      ...customs[idx],
      key: cleanLabel,
      label: cleanLabel,
      description: String(description || '').trim() || 'Custom family recipe collection',
      icon: CATEGORY_ICONS.some((i) => i.key === icon) ? icon : customs[idx].icon,
      color: CATEGORY_COLORS.some((col) => col.key === color) ? color : customs[idx].color,
    };
    customs[idx] = updated;
    saveCustomCategories(session, customs);

    // Keep recipes attached if renamed
    if (originalKey !== cleanLabel) {
      const recipes = loadRecipes(session);
      let changed = false;
      recipes.forEach((r) => {
        if (r.category === originalKey) {
          r.category = cleanLabel;
          changed = true;
        }
      });
      if (changed) saveRecipes(session, recipes);
    }

    return { ok: true, category: updated };
  }

  function deleteCustomCategory(session, key, fallbackCategory = 'Traditional Food') {
    const customs = loadCustomCategories(session);
    const idx = customs.findIndex((c) => c.key === key);
    if (idx === -1) return { ok: false, error: 'Only custom categories can be deleted.' };

    customs.splice(idx, 1);
    saveCustomCategories(session, customs);

    const recipes = loadRecipes(session);
    let movedCount = 0;
    recipes.forEach((r) => {
      if (r.category === key) {
        r.category = fallbackCategory;
        movedCount += 1;
      }
    });
    if (movedCount > 0) saveRecipes(session, recipes);

    return { ok: true, movedCount, fallbackCategory };
  }

  function resetCustomCategories(session) {
    saveCustomCategories(session, []);
    return getCategories(session);
  }

  function getCategoryMeta(session, key) {
    const resolved = LEGACY_CATEGORY_MAP[key] || key;
    const all = getCategories(session);
    return (
      all.find((c) => c.key === resolved) ||
      { key: resolved, label: resolved || 'Uncategorized', description: '', icon: 'leaf', color: 'sage', isCustom: true }
    );
  }

  function getIconShapes(iconKey) {
    switch (iconKey) {
      case 'sun':
        return [
          ['circle', { cx: 12, cy: 12, r: 4 }],
          ['path', { d: 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' }],
        ];
      case 'bowl':
        return [
          ['path', { d: 'M4 12h16a8 8 0 0 1-16 0Z' }],
          ['path', { d: 'M9 5c0 2 1 2 1 4M14 5c0 2 1 2 1 4' }],
        ];
      case 'utensils':
        return [
          ['path', { d: 'M3 13h18a9 9 0 0 1-18 0Z' }],
          ['path', { d: 'M12 4v3M8 5l1 2M16 5l-1 2' }],
        ];
      case 'flame':
        return [
          ['path', { d: 'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5Z' }],
        ];
      case 'sparkle':
        return [
          ['path', { d: 'M12 3l1.5 3.5L17 8l-3.5 1.5L12 13l-1.5-3.5L7 8l3.5-1.5L12 3Z' }],
          ['path', { d: 'M6 17h12M8 21h8' }],
        ];
      case 'book':
        return [
          ['path', { d: 'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20' }],
        ];
      case 'star':
        return [
          ['polygon', { points: '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2' }],
        ];
      case 'cup':
        return [
          ['path', { d: 'M17 8h1a4 4 0 1 1 0 8h-1' }],
          ['path', { d: 'M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z' }],
          ['line', { x1: 6, y1: 2, x2: 6, y2: 4 }],
          ['line', { x1: 10, y1: 2, x2: 10, y2: 4 }],
          ['line', { x1: 14, y1: 2, x2: 14, y2: 4 }],
        ];
      case 'leaf':
        return [
          ['path', { d: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z' }],
          ['path', { d: 'M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12' }],
        ];
      default:
        return [
          ['rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.5 }],
          ['rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.5 }],
          ['rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.5 }],
          ['rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 }],
        ];
    }
  }

  /* ------------------------------------------------------------
     Ingredient Parsing & Scaling
  ------------------------------------------------------------ */
  const UNICODE_FRACTIONS = {
    '¼': 0.25,
    '½': 0.5,
    '¾': 0.75,
    '⅓': 1 / 3,
    '⅔': 2 / 3,
    '⅛': 0.125,
  };

  function parseLeadingNumber(token) {
    const s = String(token || '').trim();
    if (!s) return null;
    if (UNICODE_FRACTIONS[s]) return UNICODE_FRACTIONS[s];
    const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
    if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
    const frac = s.match(/^(\d+)\/(\d+)$/);
    if (frac && Number(frac[2]) !== 0) return Number(frac[1]) / Number(frac[2]);
    if (/^\d+(?:\.\d+)?$/.test(s)) return Number(s);
    return null;
  }

  function formatScaledNumber(num) {
    if (!Number.isFinite(num)) return '';
    const rounded = Math.round(num * 100) / 100;
    if (Math.abs(rounded - Math.round(rounded)) < 0.02) return String(Math.round(rounded));
    const whole = Math.floor(rounded);
    const frac = rounded - whole;
    const known = [
      [0.25, '¼'],
      [0.33, '⅓'],
      [0.5, '½'],
      [0.67, '⅔'],
      [0.75, '¾'],
    ];
    for (const [val, glyph] of known) {
      if (Math.abs(frac - val) < 0.06) {
        return whole > 0 ? `${whole}${glyph}` : glyph;
      }
    }
    return String(Math.round(rounded * 10) / 10);
  }

  function parseIngredientLine(line) {
    const raw = String(line || '').trim();
    if (!raw) return null;
    const m = raw.match(
      /^((?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛])(?:\s*(?:g|kg|ml|l|cups?|tbsp|tsp|oz|lb|lbs|cans?|cloves?|sprigs?|bunches?|bunch|pinch(?:es)?|heads?|large|small|medium|slices?|whole))?)\s+(.+)$/i
    );
    if (m) return { qty: m[1].trim(), name: m[2].trim() };
    return { qty: 'To taste', name: raw };
  }

  function scaleQuantity(qtyText, ratio) {
    const qty = String(qtyText || '').trim();
    if (!qty || Math.abs(ratio - 1) < 0.001) return qty;
    const m = qty.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛])(.*)$/);
    if (!m) return qty;
    const base = parseLeadingNumber(m[1]);
    if (base === null) return qty;
    return `${formatScaledNumber(base * ratio)}${m[2]}`;
  }

  function formatIngredientLine(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj.trim();
    const q = String(obj.qty || '').trim();
    const n = String(obj.name || '').trim();
    if (!q || q.toLowerCase() === 'to taste') return n;
    return `${q} ${n}`.trim();
  }

  /* ------------------------------------------------------------
     Seed Recipes (One for Every Built-in Category)
  ------------------------------------------------------------ */
  function buildSeedRecipes(session) {
    const surname = deriveSurname(session && session.fullName);
    const selfName = (session && session.fullName) || 'Elena Morales';

    return [
      {
        id: 'rec_drinks_08',
        title: 'Hibiscus Citrus Iced Tea',
        category: 'Drinks',
        prepDuration: '10 min',
        cookDuration: '10 min',
        prepTime: '20 min',
        servings: 4,
        author: selfName,
        addedAt: '2026-12-31T08:15:00.000Z',
        favorite: true,
        imageUrl: null,
        summary: 'Vibrant ruby hibiscus tea bright with blood orange slices, fresh mint, and a hint of honey.',
        ingredientItems: [
          { qty: '30 g', name: 'dried hibiscus petals' },
          { qty: '1 l', name: 'filtered water' },
          { qty: '3 tbsp', name: 'raw honey or maple syrup' },
          { qty: '1', name: 'blood orange, thinly sliced' },
          { qty: '4 sprigs', name: 'fresh garden mint' },
        ],
        ingredients: [
          '30 g dried hibiscus petals',
          '1 l filtered water',
          '3 tbsp raw honey or maple syrup',
          '1 blood orange, thinly sliced',
          '4 sprigs fresh garden mint',
        ],
        steps: [
          'Bring half the water to a gentle simmer, remove from heat, and add dried hibiscus petals.',
          'Steep covered for 10 minutes until deep ruby red, then strain cleanly into a glass pitcher.',
          'Stir honey into the warm tea until dissolved, then top with the remaining cold water.',
          'Chill thoroughly and serve over ice garnished with blood orange rounds and slapped mint sprigs.',
        ],
        tips: [
          'Do not boil the petals directly or the infusion turns slightly bitter.',
          'Add sparkling water right before serving for a crisp afternoon spritzer.',
        ],
        notes: 'Everyone asks for a pitcher of this on warm Sunday afternoons.',
      },
      {
        id: 'rec_snacks_07',
        title: 'Spiced Chickpeas & Flatbread',
        category: 'Snacks',
        prepDuration: '10 min',
        cookDuration: '25 min',
        prepTime: '35 min',
        servings: 6,
        author: `Lucas ${surname}`,
        addedAt: '2026-12-30T21:00:00.000Z',
        favorite: false,
        imageUrl: null,
        summary: 'Crunchy paprika-roasted chickpeas paired with crisp sesame flatbread bites and flaky sea salt.',
        ingredientItems: [
          { qty: '400 g', name: 'cooked chickpeas, patted very dry' },
          { qty: '2 tbsp', name: 'extra-virgin olive oil' },
          { qty: '1 tsp', name: 'smoked paprika & cumin' },
          { qty: '1 sprig', name: 'fresh rosemary, finely chopped' },
          { qty: '120 g', name: 'sesame flatbread crisps' },
        ],
        ingredients: [
          '400 g cooked chickpeas, patted very dry',
          '2 tbsp extra-virgin olive oil',
          '1 tsp smoked paprika & cumin',
          '1 sprig fresh rosemary, finely chopped',
          '120 g sesame flatbread crisps',
        ],
        steps: [
          'Preheat the oven to 200°C (400°F) and dry chickpeas thoroughly between clean kitchen towels.',
          'Toss chickpeas with olive oil, salt, and half the smoked paprika on a bare baking sheet.',
          'Roast 25 minutes, shaking the pan halfway through, until golden and crisp throughout.',
          'Toss warm chickpeas with remaining spices and rosemary; serve beside sesame flatbread crisps.',
        ],
        tips: [
          'Remove any loose chickpea skins before roasting for extra-crunchy bites.',
          'Leave the bowl uncovered on the counter so steam never softens the crunch.',
        ],
        notes: 'Our favorite snack bowl while dinner simmers on the stove.',
      },
      {
        id: 'rec_soup_01',
        title: 'Roasted Garlic & Thyme Soup',
        category: 'Lunch',
        prepDuration: '10 min',
        cookDuration: '40 min',
        prepTime: '50 min',
        servings: 4,
        author: selfName,
        addedAt: '2026-12-30T18:10:00.000Z',
        favorite: false,
        imageUrl: 'assets/recipe-soup.jpg',
        summary: 'Slow-roasted vine tomatoes and sweet garlic blended velvety smooth with fresh garden thyme.',
        ingredientItems: [
          { qty: '1 kg', name: 'ripe plum tomatoes, halved' },
          { qty: '1 head', name: 'whole garlic, top trimmed' },
          { qty: '3 tbsp', name: 'extra-virgin olive oil' },
          { qty: '500 ml', name: 'vegetable or chicken stock' },
          { qty: '4 sprigs', name: 'fresh thyme' },
          { qty: '1 tsp', name: 'flaky sea salt & cracked black pepper' },
        ],
        ingredients: [
          '1 kg ripe plum tomatoes, halved',
          '1 head whole garlic, top trimmed',
          '3 tbsp extra-virgin olive oil',
          '500 ml vegetable or chicken stock',
          '4 sprigs fresh thyme',
          '1 tsp flaky sea salt & cracked black pepper',
        ],
        steps: [
          'Preheat the oven to 200°C (400°F). Arrange halved tomatoes cut-side up on a parchment-lined tray and drizzle with olive oil and salt.',
          'Wrap the trimmed garlic head loosely in foil with a splash of olive oil and roast alongside the tomatoes for 30 minutes until deeply caramelized.',
          'Let the garlic cool briefly, then squeeze the sweet roasted cloves straight into a heavy pot with the tomatoes and all tray juices.',
          'Pour in the warm stock, tuck in the fresh thyme sprigs, and simmer gently for 10 minutes to meld the flavors.',
          'Remove woody thyme stems and blend until velvety smooth. Taste for seasoning, swirl with olive oil, and serve with grilled sourdough.',
        ],
        tips: [
          'Save every drop of tomato juice from the roasting tray — that is where the deepest sweetness hides.',
          'Blend on low speed first, then gradually increase to avoid splashing hot soup under the lid.',
        ],
        notes: 'Best made on chilly afternoons with leftover sourdough.',
      },
      {
        id: 'rec_flan_02',
        title: 'Abuela’s Caramel Flan',
        category: 'Desserts',
        prepDuration: '20 min',
        cookDuration: '50 min',
        prepTime: '1h 10m',
        servings: 8,
        author: `Rosa ${surname}`,
        addedAt: '2026-12-29T15:20:00.000Z',
        favorite: true,
        imageUrl: 'assets/recipe-flan.jpg',
        summary: 'Silky vanilla-bean custard crowned with deep amber caramel that pools cleanly when unmolded.',
        ingredientItems: [
          { qty: '150 g', name: 'granulated sugar (for caramel)' },
          { qty: '4 large', name: 'whole eggs, room temperature' },
          { qty: '2', name: 'egg yolks, room temperature' },
          { qty: '395 g', name: 'sweetened condensed milk (1 can)' },
          { qty: '354 ml', name: 'evaporated milk (1 can)' },
          { qty: '1 tsp', name: 'pure vanilla extract' },
        ],
        ingredients: [
          '150 g granulated sugar (for caramel)',
          '4 large whole eggs, room temperature',
          '2 egg yolks, room temperature',
          '395 g sweetened condensed milk (1 can)',
          '354 ml evaporated milk (1 can)',
          '1 tsp pure vanilla extract',
        ],
        steps: [
          'Preheat the oven to 165°C (325°F) and place a kettle of water on to boil for the water bath.',
          'Melt granulated sugar in a dry saucepan over medium heat, swirling gently until deep amber. Immediately coat a 22 cm round tin.',
          'Whisk eggs, yolks, condensed milk, evaporated milk, and vanilla gently without whipping in air.',
          'Strain the custard over the cooled caramel, cover tightly with foil, and bake in a water bath for 50 minutes.',
          'Cool to room temperature, chill overnight, then run a warm knife along the rim and invert cleanly onto a plate.',
        ],
        tips: [
          'Swirl the caramel pan gently rather than stirring with a spoon to prevent grainy sugar crystals.',
          'Straining the custard removes stray egg chalazae and guarantees a glass-smooth slice.',
        ],
        notes: 'Never skip straining the custard — that is the secret to the glass-smooth texture.',
      },
      {
        id: 'rec_pancake_03',
        title: 'Cardamom Morning Pancakes',
        category: 'Breakfast',
        prepDuration: '10 min',
        cookDuration: '15 min',
        prepTime: '25 min',
        servings: 4,
        author: `Lucas ${surname}`,
        addedAt: '2026-12-28T08:45:00.000Z',
        favorite: false,
        imageUrl: 'assets/recipe-pancakes.jpg',
        summary: 'Fluffy buttermilk griddle cakes warmly spiced with freshly ground cardamom and toasted pecans.',
        ingredientItems: [
          { qty: '180 g', name: 'all-purpose flour' },
          { qty: '1 tsp', name: 'freshly ground green cardamom' },
          { qty: '2 tsp', name: 'baking powder' },
          { qty: '250 ml', name: 'buttermilk' },
          { qty: '1 large', name: 'egg, lightly beaten' },
          { qty: '40 g', name: 'unsalted butter, melted' },
          { qty: '50 g', name: 'toasted pecans, roughly chopped' },
        ],
        ingredients: [
          '180 g all-purpose flour',
          '1 tsp freshly ground green cardamom',
          '2 tsp baking powder',
          '250 ml buttermilk',
          '1 large egg, lightly beaten',
          '40 g unsalted butter, melted',
          '50 g toasted pecans, roughly chopped',
        ],
        steps: [
          'Whisk flour, cardamom, baking powder, and a pinch of salt together in a large bowl.',
          'Combine buttermilk, egg, and melted butter, then fold gently into the dry mixture.',
          'Rest batter 5 minutes while heating a lightly buttered skillet over medium-low heat.',
          'Ladle 60 ml portions, cook until bubbles appear, flip, and brown 90 seconds more.',
          'Stack warm and finish with butter, maple syrup, and toasted pecans.',
        ],
        tips: [
          'Crush whole green cardamom pods right before mixing for the brightest citrus-floral aroma.',
          'Stop mixing the moment dry flour streaks disappear — over-stirring makes pancakes tough.',
        ],
        notes: 'Grind green cardamom pods right before mixing for the brightest aroma.',
      },
      {
        id: 'rec_pasta_04',
        title: 'Sunday Tomato & Basil Ragu',
        category: 'Dinner',
        prepDuration: '20 min',
        cookDuration: '1h 25m',
        prepTime: '1h 45m',
        servings: 6,
        author: `David ${surname}`,
        addedAt: '2026-12-27T17:00:00.000Z',
        favorite: true,
        imageUrl: 'assets/recipe-pasta.jpg',
        summary: 'Rich slow-simmered crushed tomatoes tossed over tender rigatoni with torn basil and aged parmesan.',
        ingredientItems: [
          { qty: '800 g', name: 'San Marzano whole peeled tomatoes (2 cans)' },
          { qty: '1', name: 'sweet onion, finely grated' },
          { qty: '4 cloves', name: 'garlic, thinly sliced' },
          { qty: '1 bunch', name: 'fresh basil (stems & leaves separated)' },
          { qty: '500 g', name: 'rigatoni pasta' },
          { qty: '60 g', name: 'aged parmesan, finely grated' },
        ],
        ingredients: [
          '800 g San Marzano whole peeled tomatoes (2 cans)',
          '1 sweet onion, finely grated',
          '4 cloves garlic, thinly sliced',
          '1 bunch fresh basil (stems & leaves separated)',
          '500 g rigatoni pasta',
          '60 g aged parmesan, finely grated',
        ],
        steps: [
          'Sweat grated onion gently in olive oil over low heat for 10 minutes until glossy.',
          'Add sliced garlic and cook 2 minutes until fragrant without browning.',
          'Crush tomatoes by hand into the pot with basil stems and simmer low for 75 minutes.',
          'Boil rigatoni just shy of al dente, reserving 120 ml starchy pasta water.',
          'Toss pasta in sauce with pasta water, torn basil leaves, and aged parmesan.',
        ],
        tips: [
          'Grating the onion melts it straight into the sauce for velvety body.',
          'Starchy pasta water emulsifies the ragu so it clings cleanly to every ridge.',
        ],
        notes: 'Our go-to table centerpiece whenever everyone comes home for the weekend.',
      },
      {
        id: 'rec_bread_05',
        title: 'Rosemary Country Sourdough',
        category: 'Traditional Food',
        prepDuration: '25 min',
        cookDuration: '45 min',
        prepTime: '1h 10m',
        servings: 10,
        author: selfName,
        addedAt: '2026-12-24T11:30:00.000Z',
        favorite: true,
        imageUrl: 'assets/recipe-sourdough.jpg',
        summary: 'Blistered golden crust and open tender crumb speckled with sea salt and chopped rosemary.',
        ingredientItems: [
          { qty: '450 g', name: 'strong bread flour' },
          { qty: '50 g', name: 'whole wheat flour' },
          { qty: '360 ml', name: 'warm filtered water' },
          { qty: '100 g', name: 'active bubbly sourdough starter' },
          { qty: '10 g', name: 'fine sea salt' },
          { qty: '2 tbsp', name: 'finely chopped fresh rosemary' },
        ],
        ingredients: [
          '450 g strong bread flour',
          '50 g whole wheat flour',
          '360 ml warm filtered water',
          '100 g active bubbly sourdough starter',
          '10 g fine sea salt',
          '2 tbsp finely chopped fresh rosemary',
        ],
        steps: [
          'Mix flours, warm water, and starter; rest 30 minutes before dimpling in salt and rosemary.',
          'Perform 4 sets of stretch-and-folds spaced 30 minutes apart.',
          'Shape snugly into a boule and cold-proof overnight in a floured basket.',
          'Bake in a preheated Dutch oven at 245°C covered 20 minutes, then uncovered until mahogany brown.',
        ],
        tips: [
          'Always wait at least 1 hour before slicing so steam finishes setting the crumb.',
          'Rub chopped rosemary with a drop of oil so it stays fragrant without scorching.',
        ],
        notes: 'Let cool at least 1 hour before slicing so the crumb sets properly.',
      },
      {
        id: 'rec_biryani_06',
        title: 'Saffron Family Biryani',
        category: 'Festival Food',
        prepDuration: '25 min',
        cookDuration: '30 min',
        prepTime: '55 min',
        servings: 6,
        author: 'Maya Patel',
        addedAt: '2026-12-21T19:00:00.000Z',
        favorite: true,
        imageUrl: 'assets/recipe-biryani.jpg',
        summary: 'Fragrant basmati rice layered with saffron milk, caramelized onions, warm spices, and fresh cilantro.',
        ingredientItems: [
          { qty: '400 g', name: 'aged basmati rice, rinsed & soaked' },
          { qty: '2 large', name: 'onions, thinly sliced & golden-fried' },
          { qty: '1 pinch', name: 'saffron threads steeped in 60 ml warm milk' },
          { qty: '4 pods', name: 'green cardamom with cinnamon & bay leaf' },
          { qty: '1 bunch', name: 'fresh cilantro & mint leaves' },
          { qty: '40 g', name: 'toasted sliced almonds' },
        ],
        ingredients: [
          '400 g aged basmati rice, rinsed & soaked',
          '2 large onions, thinly sliced & golden-fried',
          '1 pinch saffron threads steeped in 60 ml warm milk',
          '4 pods green cardamom with cinnamon & bay leaf',
          '1 bunch fresh cilantro & mint leaves',
          '40 g toasted sliced almonds',
        ],
        steps: [
          'Rinse basmati rice until clear, soak 20 minutes, and steep saffron in warm milk.',
          'Parboil rice with whole aromatics until 70% tender, then drain gently.',
          'Layer half the rice in a terracotta pot with fried onions, mint, and cilantro.',
          'Top with remaining rice, drizzle saffron milk, seal tightly, and steam 20 minutes on low heat.',
          'Rest 10 minutes before gently fluffing with toasted almonds.',
        ],
        tips: [
          'Drain parboiled rice while grains still have a slight firm core so they steam fluffy.',
          'Crush saffron lightly between your fingers before steeping to double its color and aroma.',
        ],
        notes: 'Shared during holiday dinners — pairs beautifully with cucumber yogurt raita.',
      },
    ];
  }

  function normalizeRecipe(recipe) {
    if (!recipe) return null;
    const mappedCategory = LEGACY_CATEGORY_MAP[recipe.category] || recipe.category || 'Dinner';
    const ingredientItems = Array.isArray(recipe.ingredientItems) && recipe.ingredientItems.length > 0
      ? recipe.ingredientItems.map((it) =>
          typeof it === 'string' ? parseIngredientLine(it) : { qty: String(it.qty || 'To taste'), name: String(it.name || '') }
        ).filter((it) => it && it.name)
      : (Array.isArray(recipe.ingredients) ? recipe.ingredients.map(parseIngredientLine).filter(Boolean) : []);

    const ingredients = ingredientItems.map(formatIngredientLine);
    const tips = Array.isArray(recipe.tips) && recipe.tips.length > 0
      ? recipe.tips.map((t) => String(t).trim()).filter(Boolean)
      : recipe.notes
        ? [String(recipe.notes).trim()]
        : [];

    const total = String(recipe.prepTime || '').trim() || '30 min';
    const prepDuration = String(recipe.prepDuration || '').trim() || '15 min';
    const cookDuration = String(recipe.cookDuration || '').trim() || total;

    return {
      ...recipe,
      category: mappedCategory,
      prepTime: total,
      prepDuration,
      cookDuration,
      servings: Math.max(1, Number(recipe.servings) || 4),
      ingredientItems,
      ingredients,
      steps: Array.isArray(recipe.steps) ? recipe.steps.map((s) => String(s).trim()).filter(Boolean) : [],
      tips,
      notes: String(recipe.notes || '').trim(),
      favorite: Boolean(recipe.favorite),
    };
  }

  function loadRecipes(session) {
    const key = RECIPES_STORAGE_PREFIX + familySlug(session && session.familyName);
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(normalizeRecipe).filter(Boolean);
      }
    } catch {
      // Ignore storage access errors
    }
    const seeded = buildSeedRecipes(session);
    saveRecipes(session, seeded);
    return seeded;
  }

  function saveRecipes(session, list) {
    const key = RECIPES_STORAGE_PREFIX + familySlug(session && session.familyName);
    try {
      window.localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // Ignore quota errors
    }
  }

  function resetRecipes(session) {
    const seeded = buildSeedRecipes(session);
    saveRecipes(session, seeded);
    return seeded;
  }

  function getRecipeById(session, id) {
    const list = loadRecipes(session);
    return list.find((r) => r.id === id) || null;
  }

  function updateRecipe(session, updated) {
    const list = loadRecipes(session);
    const idx = list.findIndex((r) => r.id === updated.id);
    const clean = normalizeRecipe(updated);
    if (idx === -1) return null;
    list[idx] = clean;
    saveRecipes(session, list);
    return clean;
  }

  function getFamilyMemberStats(session) {
    const key = ROSTER_STORAGE_PREFIX + familySlug(session && session.familyName);
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const active = parsed.filter((m) => m.status !== 'pending').length;
          const pending = parsed.filter((m) => m.status === 'pending').length;
          return { active, pending, total: parsed.length };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return { active: 4, pending: 1, total: 5 };
  }

  function formatShortDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Recently';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  const METHOD_KEYWORDS = [
    { key: 'Roasting', patterns: [/\broast(?:ed|ing)?\b/i, /\boven\b/i] },
    { key: 'Baking', patterns: [/\bbak(?:e|ed|ing)\b/i, /\bdutch oven\b/i, /\bwater bath\b/i, /\bsourdough\b/i] },
    { key: 'Simmering', patterns: [/\bsimmer(?:ed|ing)?\b/i, /\bboil(?:ed|ing)?\b/i, /\bragu\b/i, /\bsoup\b/i] },
    { key: 'Steaming', patterns: [/\bsteam(?:ed|ing)?\b/i, /\bparboil\b/i] },
    { key: 'Blending', patterns: [/\bblend(?:ed|ing)?\b/i, /\bpuree\b/i] },
    { key: 'Griddling', patterns: [/\bgriddle\b/i, /\bskillet\b/i, /\bpan-?fry\b/i, /\bpancake/i] },
    { key: 'Steeping', patterns: [/\bsteep(?:ed|ing)?\b/i, /\binfus(?:e|ed|ion)\b/i, /\bbrew(?:ed|ing)?\b/i] },
    { key: 'Frying', patterns: [/\bfry(?:ing)?\b/i, /\bfried\b/i, /\bsaut[eé]/i] },
    { key: 'Chilling', patterns: [/\bchill(?:ed|ing)?\b/i, /\bovernight\b/i, /\biced\b/i, /\bflan\b/i] },
  ];

  function getCookingMethods(recipe) {
    if (!recipe) return [];
    if (Array.isArray(recipe.methods) && recipe.methods.length > 0) {
      return recipe.methods;
    }
    const text = [
      recipe.title || '',
      recipe.summary || '',
      ...(Array.isArray(recipe.steps) ? recipe.steps : []),
    ].join(' ');
    const matched = [];
    METHOD_KEYWORDS.forEach((def) => {
      if (def.patterns.some((re) => re.test(text))) {
        matched.push(def.key);
      }
    });
    return matched.length > 0 ? matched : ['Stovetop'];
  }

  function parseDurationMinutes(str) {
    const s = String(str || '').toLowerCase();
    if (!s) return 0;
    let total = 0;
    const hr = s.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)/);
    const min = s.match(/(\d+)\s*(?:m|min|mins|minute|minutes)/);
    if (hr) total += Math.round(Number(hr[1]) * 60);
    if (min) total += Number(min[1]);
    if (!hr && !min) {
      const bare = s.match(/(\d+)/);
      if (bare) total = Number(bare[1]);
    }
    return total;
  }

  window.CookbookRecipes = {
    BUILTIN_CATEGORIES,
    CATEGORY_ICONS,
    CATEGORY_COLORS,
    get CATEGORIES() {
      return BUILTIN_CATEGORIES;
    },
    getCategories,
    loadCustomCategories,
    createCustomCategory,
    updateCustomCategory,
    deleteCustomCategory,
    resetCustomCategories,
    getCategoryMeta,
    getIconShapes,
    loadRecipes,
    saveRecipes,
    resetRecipes,
    getRecipeById,
    updateRecipe,
    normalizeRecipe,
    parseIngredientLine,
    scaleQuantity,
    formatIngredientLine,
    getCookingMethods,
    parseDurationMinutes,
    getFamilyMemberStats,
    formatShortDate,
  };
})();
