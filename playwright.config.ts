import {defineConfig,devices} from '@playwright/test'
export default defineConfig({
 testDir:'./e2e', fullyParallel:true, workers:2, retries:0,
 use:{baseURL:'http://127.0.0.1:4173',trace:'retain-on-failure',reducedMotion:'reduce'},
 projects:[
 {name:'desktop',use:{...devices['Desktop Chrome'],viewport:{width:1440,height:900}}},
 {name:'phone portrait',use:{...devices['iPhone 13'],defaultBrowserType:'chromium'}},
 {name:'phone landscape',use:{...devices['iPhone 13 landscape'],defaultBrowserType:'chromium'}},
 {name:'tablet',use:{...devices['iPad Mini'],defaultBrowserType:'chromium'}}
 ],
 webServer:{command:'npm run preview -- --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI}
})
