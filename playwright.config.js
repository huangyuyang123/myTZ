import {defineConfig} from '@playwright/test'
import {existsSync} from 'node:fs'

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium'
].find(path => existsSync(path))

export default defineConfig({
  testDir:'./tests/browser',
  workers:1,
  use:{baseURL:'http://127.0.0.1:5173',launchOptions:{executablePath,args:['--headless=new']}},
  webServer:{command:'npm run dev',url:'http://127.0.0.1:5173',reuseExistingServer:true},
  reporter:'list'
})
