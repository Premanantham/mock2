(() => {
  'use strict';

  const RECIPES_STORAGE_PREFIX = 'cookbookcloud_recipes_v1:';
  const ROSTER_STORAGE_PREFIX = 'cookbookcloud_family_roster_v1:';

  const CATEGORIES = [
    { key: 'Mains', label: 'Mains', description: 'Hearty table centerpieces' },
    { key: 'Baking', label: 'Baking', description: 'Loaves, crusts & breads' },
    { key: 'Desserts', label: 'Desserts', description: 'Sweet family traditions' },
    { key: 'Soups', label: 'Soups', description: 'Warm simmered bowls' },
    { key: 'Breakfast', label: 'Breakfast', description: 'Slow weekend mornings' },
    { key: 'Salads', label: 'Salads', description: 'Crisp seasonal sides' },
  ];

  function familySlug(familyName) {
    return String(familyName || 'default').trim().toLowerCase().replace(/\s+/g, '-');
  }

  function deriveSurname(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    return parts.length >= 2 ? parts[parts.length - 1] : 'Rivera';
  }

  function buildSeedRecipes(session) {
    const surname = deriveSurname(session && session.fullName);
    const selfName = (session && session.fullName) || 'Elena Morales';

    return [
      {
        id: 'rec_soup_01',
        title: 'Roasted Garlic & Thyme Soup',
        category: 'Soups',
        prepTime: '35 min',
        servings: 4,
        author: selfName,
        addedAt: '2026-12-30T18:10:00.000Z',
        favorite: false,
        imageUrl: 'assets/recipe-soup.jpg',
        summary: 'Slow-roasted vine tomatoes and sweet garlic blended velvety smooth with fresh garden thyme.',
        ingredients: [
          '1 kg ripe plum tomatoes, halved',
          '1 whole head of garlic, top trimmed',
          '3 tbsp extra-virgin olive oil',
          '500 ml vegetable or chicken stock',
          '4 sprigs fresh thyme & sea salt',
        ],
        steps: [
          'Roast tomatoes and foil-wrapped garlic with olive oil and salt at 200°C for 30 minutes.',
          'Squeeze softened garlic cloves into a pot with the roasted tomatoes and warm stock.',
          'Simmer gently with fresh thyme for 10 minutes, remove stems, and blend until silky.',
          'Finish with a drizzle of olive oil and serve alongside toasted rustic bread.',
        ],
        notes: 'Best made on chilly Sunday evenings with leftover sourdough.',
      },
      {
        id: 'rec_flan_02',
        title: 'Abuela’s Caramel Flan',
        category: 'Desserts',
        prepTime: '1h 10m',
        servings: 8,
        author: `Rosa ${surname}`,
        addedAt: '2026-12-29T15:20:00.000Z',
        favorite: true,
        imageUrl: 'assets/recipe-flan.jpg',
        summary: 'Silky vanilla-bean custard crowned with deep amber caramel that pools cleanly when unmolded.',
        ingredients: [
          '150 g granulated sugar (for caramel)',
          '4 large eggs plus 2 egg yolks',
          '1 can (395 g) sweetened condensed milk',
          '1 can (354 ml) evaporated milk',
          '1 tsp pure vanilla extract',
        ],
        steps: [
          'Melt sugar in a small saucepan over medium heat until deep amber, then swirl across a round tin.',
          'Whisk eggs, yolks, both milks, and vanilla gently without whipping in extra air.',
          'Strain custard over the cooled caramel and bake in a water bath at 165°C for 50 minutes.',
          'Chill overnight before running a warm knife along the edge and inverting onto a plate.',
        ],
        notes: 'Never skip straining the custard — that is the secret to the glass-smooth texture.',
      },
      {
        id: 'rec_pancake_03',
        title: 'Cardamom Morning Pancakes',
        category: 'Breakfast',
        prepTime: '25 min',
        servings: 4,
        author: `Lucas ${surname}`,
        addedAt: '2026-12-28T08:45:00.000Z',
        favorite: false,
        imageUrl: 'assets/recipe-pancakes.jpg',
        summary: 'Fluffy buttermilk griddle cakes warmly spiced with freshly ground cardamom and toasted pecans.',
        ingredients: [
          '180 g all-purpose flour',
          '1 tsp freshly ground cardamom',
          '2 tsp baking powder & pinch of salt',
          '250 ml buttermilk & 1 large egg',
          '40 g melted butter & toasted pecans',
        ],
        steps: [
          'Whisk flour, cardamom, baking powder, and salt in a large mixing bowl.',
          'Stir buttermilk, egg, and melted butter into dry ingredients until just combined.',
          'Ladle onto a lightly buttered griddle over medium heat until bubbles form, then flip.',
          'Serve stacked warm with maple syrup, butter, and toasted pecans.',
        ],
        notes: 'Grind green cardamom pods right before mixing for the brightest aroma.',
      },
      {
        id: 'rec_pasta_04',
        title: 'Sunday Tomato & Basil Ragu',
        category: 'Mains',
        prepTime: '1h 45m',
        servings: 6,
        author: `David ${surname}`,
        addedAt: '2026-12-27T17:00:00.000Z',
        favorite: true,
        imageUrl: 'assets/recipe-pasta.jpg',
        summary: 'Rich slow-simmered crushed tomatoes tossed over tender pasta with torn basil and aged parmesan.',
        ingredients: [
          '2 cans (400 g each) San Marzano tomatoes',
          '1 sweet onion, finely grated',
          '4 garlic cloves, thinly sliced',
          '1 large bunch fresh basil',
          '500 g rigatoni pasta & aged parmesan',
        ],
        steps: [
          'Sweat grated onion and garlic gently in olive oil until translucent and fragrant.',
          'Crush tomatoes by hand into the pot with half the basil stems and simmer low for 75 minutes.',
          'Boil pasta until just al dente, reserving a mug of starchy cooking water.',
          'Fold pasta, sauce, torn basil, and a splash of pasta water together before topping with cheese.',
        ],
        notes: 'Our go-to table centerpiece whenever everyone comes home for the weekend.',
      },
      {
        id: 'rec_bread_05',
        title: 'Rosemary Country Sourdough',
        category: 'Baking',
        prepTime: '45 min',
        servings: 10,
        author: selfName,
        addedAt: '2026-12-24T11:30:00.000Z',
        favorite: true,
        imageUrl: 'assets/recipe-sourdough.jpg',
        summary: 'Blistered golden crust and open tender crumb speckled with sea salt and chopped rosemary.',
        ingredients: [
          '450 g bread flour & 50 g whole wheat flour',
          '360 ml warm water',
          '100 g active sourdough starter',
          '10 g fine sea salt',
          '2 tbsp finely chopped fresh rosemary',
        ],
        steps: [
          'Mix flour, water, and starter; rest 30 minutes before folding in salt and rosemary.',
          'Perform 4 sets of stretch-and-folds spaced 30 minutes apart until dough feels airy.',
          'Shape tightly into a boule and cold-proof overnight in a floured basket.',
          'Bake inside a preheated Dutch oven at 245°C covered for 20 minutes, then uncovered until deep golden.',
        ],
        notes: 'Let cool at least 1 hour before slicing so the crumb sets properly.',
      },
      {
        id: 'rec_biryani_06',
        title: 'Saffron Family Biryani',
        category: 'Mains',
        prepTime: '55 min',
        servings: 6,
        author: `Maya Patel`,
        addedAt: '2026-12-21T19:00:00.000Z',
        favorite: true,
        imageUrl: 'assets/recipe-biryani.jpg',
        summary: 'Fragrant basmati rice layered with saffron milk, caramelized onions, warm spices, and fresh cilantro.',
        ingredients: [
          '400 g aged basmati rice, rinsed & soaked',
          '2 large onions, thinly sliced & golden-fried',
          '1 pinch saffron steeped in warm milk',
          'Whole cardamom, cinnamon, cloves & bay leaf',
          'Fresh cilantro, mint & toasted almonds',
        ],
        steps: [
          'Parboil basmati rice with whole aromatics until 70% tender, then drain gently.',
          'Layer half the rice in a heavy clay pot with fried onions, mint, and cilantro.',
          'Top with remaining rice, drizzle saffron milk across the surface, and seal tightly with a lid.',
          'Steam on the lowest flame for 20 minutes, rest 10 minutes, and fluff with toasted almonds.',
        ],
        notes: 'Shared during holiday dinners — pairs beautifully with cucumber yogurt raita.',
      },
    ];
  }

  function loadRecipes(session) {
    const key = RECIPES_STORAGE_PREFIX + familySlug(session && session.familyName);
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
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
      // Ignore quota errors (e.g., very large inline images)
    }
  }

  function resetRecipes(session) {
    const seeded = buildSeedRecipes(session);
    saveRecipes(session, seeded);
    return seeded;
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
    // Matches the default starter roster in family.js (4 active + 1 pending invite)
    return { active: 4, pending: 1, total: 5 };
  }

  function formatShortDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Recently';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  window.CookbookRecipes = {
    CATEGORIES,
    loadRecipes,
    saveRecipes,
    resetRecipes,
    getFamilyMemberStats,
    formatShortDate,
  };
})();
