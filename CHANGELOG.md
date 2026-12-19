## [0.12.1] - 2026-12-19

### 🚀 Features

- Cite the Hualien mayoral recount

### 🐛 Bug Fixes

- **csv:** Format Taipei timestamps consistently

### 📚 Documentation

- **readme:** Complete the README header per readme-header
- **license:** Add MIT license and clarify third-party rights

### 🧪 Testing

- Verify snapshot coverage and live motion without mixing representations
- **e2e:** Synchronize county panel and inset checks
- **e2e:** Await route and scheduled refresh
## [0.12.0] - 2026-12-12

### 🚀 Features

- Add bilingual disclosures and source transparency
- Strengthen provenance and election transparency release checks

### 🐛 Bug Fixes

- **data:** Retain snapshot on stale CEC rounds
- Protect election publication and data provenance
- Preserve compact maps and guard dormant traffic writes

### 📚 Documentation

- Add election compliance and transparency backlog
- Record branch evidence and release review blockers
- Record bilingual and cross-browser acceptance evidence
- Disclose personal noncommercial operation in both locales
- Add the approved public editorial byline
- Link certified election results and correct collection cadence
- Audit certified council winners by district
- Defer unverified release prerequisites in TODO
- Keep the public backlog focused on release prerequisites
- Verify all CEC council candidate result marks
- **release:** Recommend merging develop first

### 🧪 Testing

- Verify public release artifacts and document remaining sign-offs
- Align bilingual map startup assertions with geometry worker deadline
- Verify updated snapshot collection cadence copy
- Stabilize map provenance and visibility refresh regressions
## [0.11.1] - 2026-12-06

### 🐛 Bug Fixes

- **data:** Apply the December 4 CEC correction to Taipei mayor vote totals.
- **ui:** Replace enclosing focus rings with shared internal keyboard focus cues.
- **ui:** Preserve touch selection and horizontal scroll-edge feedback in WebKit.

### 🧪 Tests

- Anchor snapshot fixtures to the latest official observation.
- Wait for portrait navigation indicator transitions to settle.
- Cover shared focus cues and WebKit touch/scroll behavior.

## [0.11.0] - 2026-12-02

### 🚀 Features

- Bundle lightweight geographic loading outlines
- Replace unloaded map grid with responsive geographic shimmer
- Centralize loading state and presentation strategies
- Persist one app-wide loading presentation mode
- Apply loading strategy at the root including portals
- Let users select shimmer static or no skeleton in settings
- Make shared skeleton size itself from inline content or layout
- Apply shared loading mode and visibility to map skeleton
- Use actual responsive candidate directory rows for cold loading
- Reuse candidate rows for pending council preview
- Cover missing county district leaders in shared desktop and touch details
- Show local loading only for missing party candidate details
- Provide bounded initial official council results placeholder
- Expose source-aware initial loading state without clearing valid observations
- Let numeric placeholders inherit exact final typography and suppress count animations
- Share the final mayor comparison row when its source is genuinely pending
- Apply candidate loading in mobile sheets and desktop floating cards
- Keep mayor data visible independent of geometry and pass loading policy
- Let county comparison inherit the shared pending state
- Wire county comparison source state
- Preserve known races and shimmer only genuinely missing comparisons
- Register shared conditional loading reveal directive
- Share real donut geometry with its neutral loading ring
- Keep real party labels and pending totals while unknown values load
- Preserve known seat totals and load only missing national results
- Propagate initial council source state to all charts and ranking surfaces
- Retain actual column track dimensions without fabricating party shares
- Preserve county names and totals while loading rank bars and table cells
- Use the real trend chart aspect ratio during initial history loading
- Keep known national totals and update only unavailable values
- Support pending option lists through the existing adaptive select trigger
- Keep async district selector aligned with normal control dimensions
- Track the active route with one adaptive navigation indicator

### 🐛 Bug Fixes

- **data:** Restore the last valid CEC snapshot after a retreated collection
- **collector:** Keep the last valid observation when upstream retreats from a completed count
- Hide unloaded geometry status from map footer
- Normalize persisted loading modes at a single boundary
- Keep table candidate names within shared placeholder geometry
- Do not override flex grid or block geometry of real chart surfaces
- Isolate directive cleanup ownership per registration
- Keep valid select options usable during background requests
- Keep the no-skeleton loading message inside the existing row frame
- Avoid tracking refresh state for ready mayor rows
- Use a centered active pill for top header navigation

### 💼 Other

- Localize loading strategy preferences
- Localize loading strategy preferences
- Use a quiet centered editorial navigation marker
- Add subtle motion to editorial navigation

### 🚜 Refactor

- Share responsive map transforms without placing skeleton labels
- Render candidate loading rows with the real candidate row layout
- Publish loading strategy capabilities once for all renderers
- Gate all effects by strategy capabilities rather than mode names
- Derive donut placeholder and active arcs from one ring definition
- Derive trend placeholder aspect ratio from the real chart dimensions

### 📚 Documentation

- Define shared responsive loading UI and performance acceptance contract
- Require common loading UI policy for future features
- Track implemented loading work separately from unverified acceptance
- Define the adaptive editorial navigation indicator
- Refresh demo media and screenshots

### ⚡ Performance

- Subscribe loading reveal only while its region is pending
- Do not register loading observers for already available mayor data
- Keep directory loading subscriptions and sweeps limited to actual cold loads
- Reduce cold map outline payload while preserving exact county bounds

### 🎨 Styling

- Animate only the map silhouette using shared motion preference
- Centralize finite accessible skeleton sweep and all-device off mode
- Unify SVG shimmer and bound large table paint work
- Slide and resize a single full-tab editorial underline

### 🧪 Testing

- Require geographic map loading skeleton and stable bounds
- Exercise delayed map loading across device projects
- Specify global loading modes and responsive shared skeleton contracts
- Assert shared row loading markers
- Require capability-based loading policy and bounded async controls
- Verify global strategy capability selectors
- Verify actual mobile and desktop mode switching and directory cold loading
- Ensure valid options stay active and chart skeletons reuse geometry
- Preserve loading dependencies in memo regression checks
- Guard ready mayor rows against refresh subscriptions
- Cover top navigation active state across routes and devices
- Require a centered editorial navigation indicator without pill fill
- Verify editorial tab micro-motion and reduced motion
- Cover sliding full-tab navigation indicator and responsive geometry
- Retain icon motion and synchronize indicator assertions
- Wait for the tab marker fade before reading its opacity

### ⚙️ Miscellaneous Tasks

- Make geographic skeleton reproducible from official map
- Reproduce simplified loading geometry with two-unit tolerance
- Add telegram failure alerts
## [0.10.0] - 2026-12-02

### 🚀 Features

- Animate changed visible values using shared frame queue
- Extend live counters to hover previews, candidate rows and directory
- Extend shared live motion to chart details and coverage metrics
- Animate visible rank changes without measuring layout and extend status counters
- Shared visible refresh cues and district ranking helper
- Display district leaders in live map previews and details
- Synchronize visible chart geometry and map refresh feedback
- Apply finite roster and number refresh cues across all election views
- Smoothly move and reveal bounded live ranking lists without stale candidate rows
- Unify mayor count status badges across hover and detail views
- Readable bilingual map callouts and shared vote margin presentation
- Shared manual refresh feedback and bilingual map and margin strings
- **map:** Restore interactive island insets and centre mainland geography
- **ui:** Shared sliding toggle and discernible candidate row hover
- **ui:** Conditional scroll fade and lens entry replay

### 🐛 Bug Fixes

- Guard nullable previous rank in Vue directive
- Preserve candidate identity in all mayor previews and animate remaining live coverage counts
- Avoid hover handler shadowing live preview prop
- Prevent entrance replay on motion toggle and gently reveal latest trend segment
- Settle disabled and hidden reveals without replaying chart entrance
- Stabilize live chart scale and make refresh profiling accurate
- Await new route before live profiling and cover rank swap/history retention
- Simplify counting status labels across all mayor views
- Keep mobile live refresh charts and candidate layouts intact
- Resolve live roster and motion regression failures across browsers
- Isolate listener ownership and reject stale lifecycle callbacks
- Make map callouts selectable and consolidate refresh and margin contracts
- Preserve explicit rate-gap label and refresh feedback through populated directory
- Align mobile and English map callouts with geography and unify candidate names
- Reclaim map space and enlarge county geometry without coordinate clutter
- Retain readable English font size within map callout rails
- Fit the complete Taiwan map into the first viewport across all routes
- Maximize map geography while keeping all county labels visible
- Render county names at geographic anchors before callouts
- **map:** Improve responsive map labels and sheets
- **map:** Stabilize initial SVG geometry and reflow responsive map header
- **map:** Settle teleported header geometry and exercise native county hit targets
- **map:** Device-aware county details, stationary mobile sheet and centred Hualien label
- **ui:** Center shared toggle labels independently of check icons
- **directory:** Ensure shared hover color wins over alternating table stripes
- **map:** Constrain hover preview below fixed navigation
- **ui:** Compact localized select labels and establish shared responsive control rules
- **ui:** Text-only tabs and responsive overview details below map
- **ui:** Keep lens scroll stationary and hide mobile scrollbars
- **ci:** Align browser regressions with lens and map interaction contracts

### 🚜 Refactor

- Centralize data and interface motion in shared policy and scope
- **map:** Unify dashboard layout and reclaim map viewport space

### 📚 Documentation

- Refresh Election Watch screenshots and demos from website
- Consolidate reusable live motion, refresh and mobile acceptance rules
- **rules:** Generalize geometry-centred map label placement
- **ui:** Codify shared motion, map, scroll and row interaction rules

### ⚡ Performance

- Suspend hidden refresh timers and pace mobile data motion
- Preserve unchanged directory indexes and simplify covered-motion CSS
- Skip unchanged race and directory renders during live updates

### 🧪 Testing

- Specify visible live number transitions before implementation
- Cover live updates and rank motion; assert localized pending count binding
- Specify third-place replacement and visible refresh cues
- Require shared counting badge and live status transitions
- Prevent settled entry reveals from restarting offscreen
- Profile equivalent live refresh workloads on desktop and mobile
- Cover live motion and shared status in every browser project
- Retain readable column scale through small live changes
- Distinguish counting progress from candidate rank in both locales
- Mobile visibility lifecycle and high refresh animation budget
- Assert mobile refresh layout stability and continuous chart geometry
- Verify full snapshot geometry and preserve numeric accessibility
- Require one shared motion policy and comprehensive switch cancellation
- Preserve unchanged directory rows and normalize search at indexing
- Align directory heading assertion with extracted grouping helper
- Exercise actual scheduled refresh under open modal and stabilize frame assertions
- Reproduce stale listener, observer, frame and timer cleanup failures
- Cover readable bilingual mobile maps and manual refresh feedback
- Cover vote-gap identity, missing data and live panel updates
- Verify geographically aligned map callouts and shared candidate typography
- Verify live comparison typography and both readable map orientations
- Require larger geographic map and remove coordinate decorations
- Require complete viewport-fit map and legible labels in both orientations
- Require all county labels on maximized viewport map
- Specify map surface sizing and shared header controls
- **map:** Require lower-left island insets and centred mainland
- **map:** Cover centred Hualien label and responsive county picker details
- **map:** Preserve mobile background scroll and map position while details are open
- **ui:** Cover shared sliding toggle and global motion preference
- **ui:** Cover shared map geometry and conditional county scroll fade
- **motion:** Explicit lens changes replay visible entrance effects
- **directory:** Require consistent candidate row hover feedback
- **ui:** Require centered toggle labels independent of selection
- **directory:** Compare hovered odd and even row colors against their own baselines
- **map:** Prevent county hover card clipping under fixed navigation
- **ui:** Cover compact localized select labels and toolbar heights
- **ui:** Require text-only centered segmented tabs
- **overview:** Require county details beneath map without growing map frame
- **ui:** Require data lens switches to preserve page scroll
- **ui:** Cover hidden mobile scrollbars and scroll-only desktop feedback
- **e2e:** Improve live motion regressions
- **e2e:** Declare a fine hover pointer for headless Firefox

### ⚙️ Miscellaneous Tasks

- **data:** Refresh official CEC snapshot
- **data:** Refresh official CEC snapshot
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
