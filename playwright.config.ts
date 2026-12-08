import {defineConfig,devices} from '@playwright/test'
export default defineConfig({
 testDir:'./e2e', fullyParallel:true, workers:2, retries:0,
 use:{baseURL:'http://127.0.0.1:4173',trace:'retain-on-failure',reducedMotion:'reduce',locale:'zh-TW'},
 projects:[
 {name:'desktop',use:{...devices['Desktop Chrome'],viewport:{width:1440,height:900}}},
 {name:'phone portrait',use:{...devices['iPhone 13'],defaultBrowserType:'chromium'}},
 {name:'phone landscape',use:{...devices['iPhone 13 landscape'],defaultBrowserType:'chromium'}},
 {name:'tablet',use:{...devices['iPad Mini'],defaultBrowserType:'chromium'}},
 // Extra device/browser smoke coverage for every route and the visual review regressions.
 {name:'compact phone',testMatch:/(transparency|election-csv|visual-review|snapshot-startup|performance|performance-profile|app-brand|i18n|live-motion)\.spec\.ts/,use:{...devices['Pixel 5'],viewport:{width:320,height:740},defaultBrowserType:'chromium'}},
 {name:'Android',testMatch:/(transparency|election-csv|visual-review|snapshot-startup|performance|performance-profile|app-brand|i18n|live-motion)\.spec\.ts/,use:{...devices['Pixel 7'],defaultBrowserType:'chromium'}},
 {name:'iPhone WebKit',testMatch:/(transparency|election-csv|visual-review|snapshot-startup|performance|performance-profile|app-brand|i18n|live-motion)\.spec\.ts/,use:{...devices['iPhone 13'],browserName:'webkit'}},
 {name:'iPhone landscape WebKit',testMatch:/(transparency|election-csv|visual-review|i18n|app-brand|live-motion)\.spec\.ts/,grep:/transparency:|downloads localized provenance|all five pages|loaded UI|native touch opens|first actual tap|directory can jump|advanced disclosure|column scale|donut arc hover|English UI|install branding|all route tabs|live motion:/,use:{...devices['iPhone 13 landscape'],browserName:'webkit'}},
 {name:'Android landscape',testMatch:/(transparency|election-csv|visual-review|i18n|app-brand|live-motion)\.spec\.ts/,grep:/transparency:|downloads localized provenance|all five pages|loaded UI|native touch opens|first actual tap|directory can jump|advanced disclosure|column scale|donut arc hover|English UI|install branding|all route tabs|live motion:/,use:{...devices['Pixel 7'],viewport:{width:915,height:412},defaultBrowserType:'chromium'}},
 {name:'iPad WebKit',testMatch:/(transparency|election-csv|visual-review|snapshot-startup|performance|performance-profile|app-brand|i18n|live-motion)\.spec\.ts/,use:{...devices['iPad Mini'],browserName:'webkit'}},
 {name:'Firefox desktop',testMatch:/(transparency|election-csv|visual-review|snapshot-startup|performance|performance-profile|app-brand|i18n|live-motion)\.spec\.ts/,use:{...devices['Desktop Firefox'],viewport:{width:1440,height:900},
  // Headless Linux Firefox reports no pointer (hover/pointer media all false); declare the mouse a desktop user has (Fine|Hover = 2|4).
  launchOptions:{firefoxUserPrefs:{'ui.primaryPointerCapabilities':6,'ui.allPointerCapabilities':6}}}},
 {name:'wide desktop',testMatch:/(transparency|election-csv|visual-review|snapshot-startup|performance|performance-profile|app-brand|i18n|live-motion)\.spec\.ts/,use:{...devices['Desktop Chrome'],viewport:{width:1920,height:1080}}}
 ],
 webServer:{command:'npm run preview -- --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI}
})
