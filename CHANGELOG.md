## [0.3.0] - 2026-11-28

### 🚀 Features

- Share Election Atlas favicon and track final icon design

### 🐛 Bug Fixes

- **relay:** Use redirect manual so the Worker can reach CEC
- **ui:** Consistently place mayor results before council across responsive layouts

### 📚 Documentation

- Add live site link to README

### 🧪 Testing

- Verify mayor-first display order across responsive navigation and summaries

### ⚙️ Miscellaneous Tasks

- Upgrade GitHub Actions to Node 24 versions
- Ignore wrangler state and dev vars
## [0.2.0] - 2026-11-28

### 🚀 Features

- Migrate to Vue 3 and map-first animated UI with Traditional Chinese README
- Bundle Taiwan boundaries, complete TypeScript migration and add responsive regression tests
- **ui:** Refine interactive election atlas with map-first design and accessible party filters
- **ui:** Redesign election atlas with warm graphite and interactive charts
- **ui:** Redesign the election atlas for mobile exploration
- **relay:** [**breaking**] Allowlist county mayor result fragments
- **live:** Parse CEC county mayor results in a services layer
- **ui:** Status popover and silent store refresh
- **ui:** Refreshed values swap in place without animation
- **domain:** Add majority-party helper and shared lens state
- **map:** Lens-aware county card and touch bottom sheet
- **overview:** Add 總覽 page with lens, map colouring and phone tab bar
- **make:** Add phone development target
- Redesign Election Atlas with editorial charts and responsive data typography
- Polish mobile navigation, county lookup and interactive chart inspection
- Searchable county combobox and official CEC district results disclosures
- **map:** Show three-party seat share in county hover card
- **ui:** Persist data motion preference and animate shared data counters
- **ui:** Animate progress geometry and candidate results with shared motion toggle
- Unify chart motion, restore overview totals on pointer exit and extend map indicators
- **seo:** Add Open Graph and Twitter card preview image
- **mayor:** Consistently show runner-up with secondary hierarchy
- **ui:** Show app version in the footer
- **ui:** Display compact app version in shared responsive footer
- **ui:** Replay county statistics and improve responsive status and source typography

### 🐛 Bug Fixes

- Pin supported browser test runner and add configurable live data relay
- **live:** Explain 403 block, hint 1-min refresh
- **ui:** Show final values on tab switch without count-up or route transition
- **ui:** Review short landscape, readable rank bars and cross-browser layouts
- **ui:** Unify semantic cursors for interactive and disabled controls
- **live:** Parse cec rows with new 註記 column
- **map:** Anchor county details in stable non-overlapping frames
- **types:** Preserve literal map metric option keys
- **map:** Keep pinned county card still across lens tabs
- **ui:** Stop combobox pre-filling search with value

### 💼 Other

- **vite:** Import relay upstreams with .ts extension
- **make:** Let a second make dev start on a free port
- Permit explicit TypeScript imports for node-tested domain modules

### 🚜 Refactor

- **ui:** Scaffold components and domain modules
- **ui:** Layered Vue app with router, Tailwind and map float card
- **i18n:** Move UI strings into vue-i18n keys

### 📚 Documentation

- **design:** Silent refresh rule and status popover
- **qa:** Record verified UI integration and prepare physical device acceptance
- **readme:** Show desktop and mobile screenshots at the top
- Add usage demonstration section

### 🧪 Testing

- **e2e:** Status popover and silent background refresh
- Cover editorial chart keyboard interaction and responsive numbers
- Guard fixed mobile navigation, county selection and timeline inspection
- Assert actual seat counts instead of mismatched DOM whitespace
- Cover short landscape, rank label readability and every dashboard route
- **ui:** Verify pointer, disabled and text cursor semantics
- Cover official council marks, source allowlist and district disclosures
- County select supports in-menu search and spelling aliases
- County popup frame stays stable and clear of selected geography
- Cover shared national chart motion and quantitative map metrics
- Reset overview party preview after pointer leaves clicked series
- **ui:** Scope rank-row cursor locator to ranks region
- **ui:** Scope rank-row cursor locator to ranks region
- Show lower-emphasis runner-up in mayor preview and detail
- **e2e:** Wait for sheet slide-in before lens baseline
- **e2e:** Wait for CountUp to settle in pending check
- Verify compact package version on all routes and device layouts
- Cover every county selection and shared motion toggle; fix JSON test loading
- Verify structured responsive monitor note
- Verify readable source sections and link touch targets

### ⚙️ Miscellaneous Tasks

- **release:** Add Makefile and gated GitHub release flow
- Keep only the latest run per branch
- Verify feature branches without deploying
## [0.1.0] - 2026-11-28

### 📚 Documentation

- Introduce Election Atlas and update standalone live dashboard

### ⚙️ Miscellaneous Tasks

- Initial commit
