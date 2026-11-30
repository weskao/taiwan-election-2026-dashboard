## [0.9.0] - 2026-11-30

### 🐛 Bug Fixes

- **ui:** Make lens selection obvious and reveal the relevant summary safely
- **ui:** Fit segmented lens labels to actual card width
- **pwa:** Add png install icons, static manifest
- **ui:** Eliminate old inspector selection flash on hover-to-click
- Preserve compact lens labels and ignore noninteractive donut arcs
- Use actual mouse pointer events for donut hover across browsers
- **test:** Derive live snapshot merge fixture time from bundled snapshot

### 💼 Other

- Retain develop PWA compatibility and lens layout fixes
- Integrate develop version and PWA acceptance updates
- Integrate develop demo media into main

### 🚜 Refactor

- **ui:** Share container-aware tab and filter primitives

### 📚 Documentation

- Record integrated brand CI and separate physical PWA acceptance
- **media:** Record motion-on demo videos, drop gifs

### 🧪 Testing

- Specify immediate lens feedback and unobscured scroll targets
- Cover selected county scroll alignment and English touch layout
- Reproduce English lens padding in narrow county cards
- Enforce shared responsive segmented filters and bilingual bounds
- Prevent inspector selection flash between pointer down and click
- Match grouped pointer-leave expression including parentheses

### ⚙️ Miscellaneous Tasks

- **data:** Refresh official CEC snapshot
- **media:** Regenerate screenshots and og image
## [0.8.0] - 2026-11-29

### 🚀 Features

- Unify Election Watch branding and system-localized app names
- Complete English locale and system/manual UI language preference
- Add multi-platform brand icon workflow
- **branding:** Prepare shared WebP icon integration and minimal generator
- Prefer WebP for maskable and Android launcher icons

### 🐛 Bug Fixes

- Localize official data presentation and wrap long English controls
- Localize map and county labels without changing election identifiers
- Keep translated errors reactive and escape title separator
- Refresh chart translations and constrain English layout
- **branding:** Publish generated WebP and platform icons
- **ui:** Remove rectangular SVG donut focus and tap outlines
- Sync brand regression checks with WebP manifest and latest develop
- **test:** Verify shared WebP favicon and ICO fallback instead of removed SVG

### 💼 Other

- Capture branded screenshots, OG and demos from the production website
- Integrate develop canonical icon assets with localized manifests

### 📚 Documentation

- Refresh Election Watch screenshots and demos from website
- Require bilingual responsive UI and refresh Election Watch README
- **README:** Revise links and update section headings in README
- Reconcile TODO acceptance with verified release and README media
- Record generated icon verification and remaining device checks
- Refresh Election Watch screenshots and demos from website
- Center Election Watch branding in README header

### 🧪 Testing

- Define localized Election Watch branding and install identity
- Cover localized install names, native resources and route titles
- Require complete English UI, locale persistence and responsive navigation
- Specify shared icon and minimal cross-platform asset contract
- Require WebP maskable and Android launcher assets
- Decode both localized PWA icon sets and Apple touch icon in browsers

### ⚙️ Miscellaneous Tasks

- Stage uploaded artwork and isolated asset renderer
- Refresh integrated develop media without deploying or overwriting newer commits
- Verify red and green icon contracts before publishing assets
- **branding:** Generate optimized WebP launcher assets
- Integrate README branding and record verified WebP assets
## [0.7.0] - 2026-11-29

### 🚀 Features

- **directory:** Official status filters, responsive view and validated direct pagination
- **editorial:** Refine copy, candidate hierarchy, directory and national progress
- **ui:** Simplify refresh controls and add chart view preferences
- **ui:** Unify stacked reveals, empty state, footer and motion-aware navigation
- **charts:** Align vertical ticks and enable native trend dragging
- **ui:** Unify district and preview disclosure transitions

### 🐛 Bug Fixes

- **ui:** Remove ordinal candidate labels and simplify mayor comparison layout
- **ux:** Simplify map controls and copy, preserve explicit table test coverage
- **people:** Preserve raw integer page input on desktop and mobile
- **ui:** Address directory fixture and portrait regression failures
- **ui:** Preserve compact chart touch targets and keyboard focus
- **ci:** Sample mounted routes and measure unexpected layout shifts
- **ui:** Address remaining page-jump and disclosure browser regressions
- **ci:** Verify disclosure transition bindings without brittle tag matching

### 💼 Other

- **ui:** Simplify equal seat counts and candidate hierarchy without changing election semantics

### 📚 Documentation

- Showcase desktop and mobile demo videos in README
- Restore native GitHub video embed in README
- Embed desktop and mobile demo videos

### 🧪 Testing

- Remove ordinal labels from mayor comparisons without losing candidate data
- **plan:** Track 24 editorial UX tasks and specify initial regressions
- Specify validated direct directory page entry
- Require concise candidate summaries and hide equivalent council mode controls
- **people:** Cover direct page navigation across input devices
- **ui:** Track cross-device scope and reject non-integer page text
- **editorial:** Reconcile full UI requirements and stage regressions
- **ui:** Cover advanced updates, chart preferences and finite skeletons
- **ui:** Cover final motion, empty state and accessibility contracts
- **charts:** Verify real axis geometry, trend drag and contrast
- **ui:** Cover motion-aware official district disclosures
- **ui:** Expand populated device review and record performance evidence

### ⚙️ Miscellaneous Tasks

- **release:** Bump version to 0.6.0
- Add desktop and mobile demo videos
## [0.6.0] - 2026-11-29

### 🚀 Features

- **ui:** Animated county party elected-candidate disclosures and English interaction rules
- **ui:** Connect rounded seat distribution bars to lightweight party disclosures

### 🐛 Bug Fixes

- Keep offscreen counters truthful until first viewport animation
- **disclosure:** Retain departing party content and verify reduced motion
- **ui:** Preserve exact segment proportions and pending-seat geometry
- Preserve refreshed counts and align browser tests with viewport entry
- Load disclosure fixture and decouple data expansion from animation frames
- **e2e:** Enter mayor counters before asserting settled values

### 📚 Documentation

- Mandate first-viewport entrance motion for all data visualizations
- Illustrate dashboard data processing architecture

### ⚡ Performance

- Validate each snapshot once during merge
- Retain validated snapshot baseline in memory
- Offload map projection to cancellable worker and document guardrails
- Reuse number formatters and derived trend chart series
- Background snapshot parsing and persistence, shared animation frames
- Share viewport observers and index candidate search
- Batch district expansion, defer bar animations and prefetch one route at idle
- Finish shared chart visibility and batch candidate previews
- Reuse trusted snapshots and flush pending cache safely
- Cancel snapshot work and preserve cross-tab updates
- Preserve immutable snapshot identity and consolidate performance rules

### 🧪 Testing

- Add production performance profiles and cross-device lifecycle coverage
- Specify expandable official elected lists for county party rows
- Link county seat bar hover and native tap with elected disclosures
- Compare identical production profiles and cover remaining performance flows
- Attribute long tasks and profile navigation resource lifetimes
- Automate separate layout and retained-heap diagnostics

### ⚙️ Miscellaneous Tasks

- Ignore local .env file
- Add Keychain-based .env example
- **release:** Bump version to 0.6.0
## [0.5.0] - 2026-11-29

### 🚀 Features

- **pwa:** Add apple-touch-icon and web manifest
- **pwa:** Serve android icons as webp with maskable
- **charts:** Interactive national seat columns with first-viewport motion and global animation contract

### 🐛 Bug Fixes

- **release:** Avoid SIGPIPE false negative when verifying the live version
- **touch:** Prevent compatibility hover from consuming first map and chart taps
- **data:** Hydrate published snapshot before rendering any route
- **traffic:** Count only the published dashboard path
- **e2e:** Add json import attribute to startup spec
- **test:** Distinguish empty map detail from county preview
- **test:** Read shared source registry without Playwright JSON import attributes
- **test:** Preserve motion preference and distinguish empty map details

### 💼 Other

- **charts:** Preserve unique page header and isolate reload scroll test

### 📚 Documentation

- **test:** Establish universal cross-device interaction contract and native select tap coverage
- Update website traffic metrics todo

### 🧪 Testing

- Reproduce iOS compatibility hover and first actual map tap before data arrives
- Cover first native tap on party legend and candidate tiles
- Require interactive seat columns and viewport-gated shared motion

### ⚙️ Miscellaneous Tasks

- **functions:** Add lockfile, update traffic TODO
## [0.4.1] - 2026-11-29

### 🚀 Features

- **release:** Back-merge verified main release to develop

### 🐛 Bug Fixes

- **release:** Deploy Pages and verify the live version on every release
- **release:** Match minified version quoting when verifying the live site

### 🧪 Testing

- Require post-deployment develop synchronization and safe git merge behavior
## [0.4.0] - 2026-11-29

### 🚀 Features

- **data:** Use CEC-only council results for all 221 official districts
- **ui:** Expose horizontal table scrolling with responsive shared affordances
- **ui:** Preview official council candidates from every map inspector tile
- **ui:** Distinguish official elected candidates with responsive name badges
- **ui:** Reveal relevant candidate details on explicit selection and expansion
- Collect and publish versioned daily CEC snapshots
- Configure election-date polling and resilient snapshot fallback
- Integrate election-date policy, fallback and concise README
- Coordinate election-day live collection with persistent quota protections
- Activate live snapshots on election day with safe per-record fallback
- Add optional privacy-conscious Firebase traffic metrics

### 🐛 Bug Fixes

- **cec:** Type official directory tuples and retain exact party labels
- **ui:** Align overview panels and unify select highlights in amber
- **ci:** Pause refresh test clock before page reload
- Validate snapshot records and recollect official mayor markers
- **ci:** Pause refresh test clock before page reload
- Enforce live collection resource caps and round deadline
- **test:** Compare candidate row text using consistent DOM semantics

### 💼 Other

- Integrate complete CEC district coverage into daily snapshot pipeline
- Integrate develop layout and select refinements
- Integrate develop clock stabilization
- Integrate responsive tables and candidate previews with shared snapshot
- Integrate official winner badges and explicit detail scrolling
- Integrate latest develop and retain snapshot-based clock tests

### 📚 Documentation

- Retire obsolete election source and redirect old dashboard URL

### ⚡ Performance

- Reuse unchanged district data and defer map loading
- Paginate candidate directory and suspend hidden-tab polling

### 🧪 Testing

- Specify full CEC district registry and official mark aggregation
- Replace obsolete source expectations with CEC coverage and results checks
- Verify matched overview panel height in two-column layouts
- Require consistent highlight colors across ordinary and searchable selects
- **e2e:** Stabilize live refresh clock
- Require discoverable scroll controls and edges for wide responsive tables
- Exercise official candidate previews for every inspector tile
- Distinguish official elected marks and name-adjacent winner badges
- Require newly expanded candidate content to remain in the usable viewport
- Specify centralized CEC snapshot contract
- Migrate browser verification to static snapshots and collect all districts
- Cover redundant district reconciliation and lazy geometry
- Guard large directory render size and background polling
- Reject invalid published snapshot records before applying state
- Enforce Taiwan election-date boundaries and daily collection policy
- Preserve newest valid snapshot during publication failure
- Specify election-only live snapshot quota protections
- Protect partial live snapshots and anonymous traffic metrics
- Guard live quota safety caps against configuration changes

### ⚙️ Miscellaneous Tasks

- **data:** Refresh official CEC snapshot
- **data:** Refresh official CEC snapshot
- **data:** Refresh official CEC snapshot
- **data:** Refresh official CEC snapshot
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
