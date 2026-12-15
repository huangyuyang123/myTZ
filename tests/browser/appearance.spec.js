import {test,expect} from '@playwright/test'
const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:5173'
async function backend(page,{isPublic=true,turnstile=false,jwt=false,multi=false,challengeFailure=false}={}){
 const requests=[],sockets=[],subscriptions=[]
 await page.addInitScript(({jwt,challengeFailure})=>{if(jwt)localStorage.setItem('jwt_token','test-jwt');window.mockHidden=false;Object.defineProperty(document,'hidden',{get:()=>window.mockHidden});window.challengeAttempts=0;window.turnstile={render(el,opts){el.textContent='Mock challenge';const attempt=()=>{window.challengeAttempts++;if(challengeFailure){opts['error-callback']('110200');if(opts.retry!=='never')setTimeout(attempt,100)}else opts.callback('challenge-token')};setTimeout(attempt,5);return 1},remove(){}}},{jwt,challengeFailure})
 const metrics={cpu:24.5,ram_total:8192,ram_used:2460,swap_total:2048,swap_used:0,disk_total:102400,disk_used:33000,net_in_speed:1048576,net_out_speed:524288,net_rx_monthly:987654321,net_tx_monthly:123456789,net_rx:1234567890,net_tx:3456789012,processes:124,tcp_conn:32,udp_conn:4,ping_ct:0,ping_cu:null,ping_cm:false,loss_ct:0,loss_cu:null,loss_cm:false,gpu_info:'[{"id":"0","name":"NVIDIA RTX 3060","info":12.5}]',disk:{read_bps:4096,write_bps:2048},last_updated:Date.now()}
 const servers=['Tokyo · Edge 01','Frankfurt · Core 02','Singapore · API 03','Virginia · Cache 04','Hong Kong · Gateway 05','London · Storage 06'].map((name,i)=>({...metrics,id:String(i+1),name,region:['jp','de','sg','us','hk','gb'][i],os:'Ubuntu 22.04',arch:'x86_64',cpu_cores:4,server_group:i%2?'Production':'Edge network',price:i===0?'0':'12',currency:'$',billing_cycle:'month',ip_v4:'1',ip_v6:'0',is_hidden:'0',auto_renewal:'0',expire_date:'2027-06-01',cpu:12+i*9,ram_used:1600+i*700,last_updated:i===5?Date.now()-600000:Date.now(),ping:Array.from({length:12},(_,j)=>({ts:Date.now()-(12-j)*60000,ct:j===3?null:10+j,cu:j===5?null:20+j,cm:false,bd:0})),loss:[{ts:Date.now()-60000,ct:0,cu:null,cm:false,bd:0}]}))
 const cfg={site_title:'Observatory',version:'2.7.12',is_public:isPublic,authorization:jwt,turnstile_enabled:turnstile,turnstile_site_key:'test-key',preferred_theme:'dark',default_language:'zh',custom_ct_name:'电信',custom_cu_name:'联通',theme_options:{vendor_key:'retain'},frontend_ws_timeout_minutes:0}
 await page.route('**/api/**',async route=>{
  const url=new URL(route.request().url()),headers=route.request().headers();requests.push({path:url.pathname,query:url.search,headers,method:route.request().method(),body:route.request().method()==='POST'?route.request().postDataJSON():null})
  if(url.pathname==='/api/config')return route.fulfill({json:{...cfg,...(headers['x-turnstile-token']?{turnstile_verified:'reusable-credential'}:{})}})
  if(!isPublic&&!headers.authorization)return route.fulfill({status:401,json:{error:'Unauthorized'}})
  if(turnstile&&headers['x-turnstile-verified']!=='reusable-credential')return route.fulfill({status:403,json:{error:'Turnstile verification failed'}})
  if(url.pathname==='/api/servers')return route.fulfill({json:{servers,stats:{total:6,online:5,offline:1,globalSpeedIn:6291456,globalSpeedOut:3145728},sysConfig:{show_price:true,show_expire:true,show_tf:true,show_three_net_details:true}}})
  if(url.pathname==='/api/server')return route.fulfill({json:servers.find(s=>s.id===url.searchParams.get('id'))})
  if(url.pathname==='/api/history/all')return route.fulfill({json:Array.from({length:16},(_,j)=>({...metrics,timestamp:Date.now()-(16-j)*30000,cpu:20+Math.sin(j)*12,ping_ct:j===5?null:j,loss_ct:0}))})
  if(url.pathname==='/api/theme_options')return route.fulfill({json:{success:true,theme_options:route.request().postDataJSON().theme_options}})
  return route.fulfill({status:404,json:{error:'Unexpected endpoint'}})
 })
 await page.route('**/flags/*.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="30" height="20"><path fill="#e0e6ee" d="M0 0h30v20H0z"/><path fill="#e55" d="M0 8h30v4H0z"/></svg>'}))
 await page.route('**/os-icons/*.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle fill="#e98e55" cx="8" cy="8" r="6"/></svg>'}))
 await page.routeWebSocket('**/api/ws?*',ws=>{sockets.push(ws);ws.onMessage(msg=>{const sub=JSON.parse(msg);subscriptions.push(sub);if(sub.type==='subscribe')ws.send(JSON.stringify({type:'batchUpdate',updates:[{serverId:sub.scope==='all'?'1':sub.scope,reportTs:Date.now(),samples:[{ts:Date.now(),data:{cpu:71,ram_used:3000}}]}]}))})})
 return {requests,sockets,servers,cfg,subscriptions}
}

import {fileURLToPath} from 'node:url'
const shot=name=>fileURLToPath(new URL('../../../refined-'+name+'.png',import.meta.url))
test('refined appearance: themes, details, mobile, sparse data and text contrast',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 const state=await backend(page)
 await page.setViewportSize({width:1440,height:1000})
 for(const theme of ['dark','light']){
  state.cfg.preferred_theme=theme
  await page.goto('/#/');await page.reload()
  await expect(page.locator('.server-card')).toHaveCount(6)
  await page.mouse.move(0,0)
  await expect(page.locator('.overview-hero h1')).toHaveText('CHAINSAW MAN')
  await expect(page.locator('.live-indicator')).toHaveCount(0)
  await expect(page.locator('.server-card .status-chip').last()).toHaveText('离线')
  await expect(page.locator('.summary-online .ring-text')).toHaveText('83%')
  await expect(page.locator('.server-card').first().locator('.gauge-value').first()).toHaveAttribute('stroke-dasharray','71 100')
  await page.locator('.makima-art').evaluate(img=>img.decode())
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  const contrast=await page.evaluate(()=>{
   const lum=rgb=>{const values=rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>rgb.startsWith('color(srgb')?v:v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*values[0]+.7152*values[1]+.0722*values[2]}
   const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
   return ['.card-subtitle','.status-chip.online','.summary-foot','.metric-line b','.card-bottom','.segmented button'].map(selector=>{
    const el=document.querySelector(selector),style=getComputedStyle(el)
    let bg=style.backgroundColor,node=el
    while(bg==='rgba(0, 0, 0, 0)' && node.parentElement){node=node.parentElement;bg=getComputedStyle(node).backgroundColor}
    // Body uses the root background color.
    if(bg==='rgba(0, 0, 0, 0)')bg=getComputedStyle(document.body).backgroundColor
    return {selector,ratio:ratio(lum(style.color),lum(bg))}
   })
  })
  console.log('CONTRAST',theme,JSON.stringify(contrast));for(const c of contrast)expect(c.ratio,c.selector).toBeGreaterThanOrEqual(4.5)
  await page.screenshot({path:shot(theme),fullPage:true})
  if(theme==='light'){
   const first=await page.locator('.server-card').first().boundingBox()
   await page.setViewportSize({width:1440,height:Math.ceil(first.y+first.height+24)})
   await page.screenshot({path:shot('overview'),fullPage:false})
   await page.setViewportSize({width:1440,height:1000})
  }
 }
 const requestsBeforeFilter=state.requests.length
 await page.getByRole('button',{name:'离线',exact:true}).click()
 await expect(page.locator('.server-card')).toHaveCount(1)
 await expect(page.locator('.server-name')).toContainText('London')
 await page.getByRole('button',{name:'全部',exact:true}).click()
 const search=page.getByRole('searchbox',{name:'搜索服务器'})
 await search.fill('Tokyo');await expect(page.locator('.server-card')).toHaveCount(1)
 await search.fill('no-such-node');await expect(page.getByText('没有匹配的服务器',{exact:true})).toBeVisible()
 await search.fill('');await expect(page.locator('.server-card')).toHaveCount(6)
 expect(state.requests.length).toBe(requestsBeforeFilter)
 await page.locator('.server-name').first().click();await expect(page.locator('.detail-stats')).toBeVisible()
 for(const width of [320,390,768]){
  await page.setViewportSize({width,height:844});await page.goto('/#/')
  await expect(page.locator('.server-card')).toHaveCount(6)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  expect(await page.locator('.chart.small svg').first().evaluate(el=>el.getBoundingClientRect().height)).toBe(48)
  await page.mouse.move(0,0)
  await page.screenshot({path:shot(width===768?'tablet-768':'mobile-'+width),fullPage:true})
 }
 state.servers[0].ping=[{ts:Date.now(),ct:false,cu:false,cm:false,bd:false}]
 state.servers[0].loss=[{ts:Date.now(),ct:false,cu:false,cm:false,bd:false}]
 await page.reload();await expect(page.locator('.server-card').first().locator('.card-charts')).toHaveCount(0)
 state.servers[0].name='阿里云抢占式超长名称节点-ABCDEFGHIJKLMNOPQRSTUVWXYZ'
 state.servers[0].cpu=0
 state.servers[0].ram_used=undefined;state.servers[0].net_in_speed=undefined
 await page.routeWebSocket('**/api/ws?*',()=>{})
 state.cfg.default_language='en';state.cfg.theme_options={density:'compact',showCharts:false,accent:'#f26b38'}
 await page.setViewportSize({width:320,height:844});await page.reload()
 await expect(page.locator('html')).toHaveAttribute('data-density','compact')
 await expect(page.locator('.card-charts')).toHaveCount(0)
 await expect(page.locator('.server-card').first().locator('.metric-line b').first()).toHaveText('0.0%')
 await expect(page.locator('.server-card').first().locator('.metric-line b').nth(1)).toHaveText('—')
 const gauges=page.locator('.server-card').first().locator('.metric')
 await expect(gauges.nth(0).locator('.gauge-value')).toHaveCount(0)
 await expect(gauges.nth(1).locator('.gauge-value')).toHaveCount(0)
 await expect(gauges.nth(2).locator('.gauge-value')).toHaveAttribute('stroke-dasharray','32.2265625 100')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await page.screenshot({path:shot('compact-en'),fullPage:false})
 await page.locator('.server-name').first().click();await expect(page.locator('.detail-stats')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 expect(errors).toEqual([])
})
test('navigation keeps theme toggle and accessible gear on one row with long titles',async({page})=>{
 const state=await backend(page)
 state.cfg.site_title='超长站点名称-ABCDEFGHIJKLMNOPQRSTUVWXYZ-ABCDEFGHIJKLMNOPQRSTUVWXYZ'
 for(const width of [1440,390,320]){
  await page.setViewportSize({width,height:844});await page.goto('/#/');await page.reload()
  const header=page.locator('.topbar'),gear=header.getByRole('link',{name:'管理',exact:true})
  const toggle=header.getByRole('button',{name:'切换为浅色主题',exact:true})
  await expect(toggle).toBeVisible();await expect(toggle).toHaveText('');await expect(toggle.locator('svg')).toBeVisible()
  await expect(gear).toBeVisible();await expect(gear).toHaveAttribute('href',base+'/admin#/admin')
  await expect(header.getByRole('link',{name:'概览',exact:true})).toHaveCount(0)
  await expect(header.getByRole('button',{name:'主题选项'})).toHaveCount(0)
  await expect(gear).toHaveText('');await expect(gear.locator('svg')).toBeVisible()
  const brandBox=await header.locator('.brand').boundingBox(),toggleBox=await toggle.boundingBox(),gearBox=await gear.boundingBox()
  expect(toggleBox.width).toBeGreaterThanOrEqual(44);expect(toggleBox.height).toBeGreaterThanOrEqual(44)
  expect(gearBox.width).toBeGreaterThanOrEqual(44);expect(gearBox.height).toBeGreaterThanOrEqual(44)
  expect(brandBox.x+brandBox.width).toBeLessThanOrEqual(toggleBox.x+1)
  expect(toggleBox.x+toggleBox.width).toBeLessThanOrEqual(gearBox.x+1)
  expect(Math.abs(brandBox.y+brandBox.height/2-toggleBox.y-toggleBox.height/2)).toBeLessThan(2)
  expect(Math.abs(brandBox.y+brandBox.height/2-gearBox.y-gearBox.height/2)).toBeLessThan(2)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 await page.locator('.brand').focus();await page.keyboard.press('Tab')
 await expect(page.getByRole('button',{name:'切换为浅色主题',exact:true})).toBeFocused()
 await page.keyboard.press('Tab')
 await expect(page.getByRole('link',{name:'管理',exact:true})).toBeFocused()
 expect(state.requests.filter(r=>r.method==='POST')).toHaveLength(0)
})

test('detail redesign: responsive themes, sparse metrics and readable chart units',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 const state=await backend(page)
 for(const theme of ['light','dark']){
  state.cfg.preferred_theme=theme
  for(const width of [1440,768,390,320]){
   await page.setViewportSize({width,height:1000})
   await page.goto('/#/server/1');await page.reload()
   await expect(page.locator('.detail-stats')).toBeVisible()
   await expect(page.locator('.detail-probes')).toContainText('0.0%')
   await expect(page.locator('.detail-probes')).toContainText('超时')
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
   await expect(page.locator('.detail-stats .metric').nth(2).locator('.bar span')).toHaveCSS('width','0px')
   await expect(page.locator('.history-card').nth(1).locator('.detail-chart-unit')).toHaveText('GB')
   await expect(page.locator('.history-card').nth(2).locator('.detail-chart-unit')).toHaveText('MB/s')
   await page.screenshot({path:shot(`detail-${theme}-${width}`),fullPage:true})
  }
 }
 // Stop the fixture's live updates so absent metrics remain absent.
 for(const ws of state.sockets)ws.close()
 await page.routeWebSocket('**/api/ws?*',()=>{})
 state.servers[0].name='超长节点名称-ABCDEFGHIJKLMNOPQRSTUVWXYZ-ABCDEFGHIJKLMNOPQRSTUVWXYZ'
 state.servers[0].ram_used=undefined
 state.servers[0].last_updated=Date.now()-600000
 state.servers[0].gpu_info=[]
 for(const key of ['ct','cu','cm','bd']){state.servers[0]['ping_'+key]=false;state.servers[0]['loss_'+key]=false}
 state.cfg.default_language='en'
 state.cfg.theme_options.accent='#ffffff'
 await page.route('**/api/history/all*',route=>route.fulfill({json:[]}))
 await page.reload();await expect(page.locator('.detail-stats')).toBeVisible()
 await expect(page.locator('.detail-hero .status-chip')).toHaveText('Offline')
 await expect(page.locator('.detail-stats .metric').nth(1).locator('.metric-line b')).toHaveText('—')
 await expect(page.locator('.detail-probes')).toContainText('No network probe data')
 await expect(page.locator('.history-card')).toHaveCount(5)
 await expect(page.locator('.detail-chart-empty').first()).toHaveText('No history samples')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await page.screenshot({path:shot('detail-sparse-en-320'),fullPage:true})
 expect(errors).toEqual([])
})

test('fleet sorting, search and recovery stay local across navigation',async({page})=>{
 const state=await backend(page)
 state.servers[1].net_in_speed=10*1048576
 state.servers[2].ram_used=null
 await page.setViewportSize({width:390,height:844})
 await page.goto('/#/')
 const names=page.locator('.server-name')
 await expect(names).toHaveCount(6)
 await expect(page.locator('.card-metrics').first()).toBeInViewport()
 const initialRequests=state.requests.length
 const sort=page.getByRole('combobox',{name:'服务器排序'})
 const search=page.getByRole('searchbox')
 await sort.selectOption('name')
 await expect(names.first()).toContainText('Frankfurt')
 await sort.selectOption('download')
 await expect(names.first()).toContainText('Frankfurt')
 await sort.selectOption('memory')
 await expect(names.first()).toContainText('London')
 await expect(names.last()).toContainText('Singapore')
 await sort.selectOption('cpu')
 await expect(names.first()).toContainText('Tokyo')
 await page.getByRole('button',{name:'在线',exact:true}).click()
 await search.fill(' London ')
 await page.getByRole('button',{name:'清除筛选'}).click()
 await expect(names).toHaveCount(6)
 await expect(search).toBeFocused()
 await search.fill('  production  ')
 await expect(names).toHaveCount(3)
 await expect(names.first()).toContainText('London')
 expect(state.requests.length).toBe(initialRequests)
 await names.first().click()
 await expect(page.locator('.detail-stats')).toBeVisible()
 await page.locator('.back-link').click()
 await expect(names).toHaveCount(3)
 await expect(sort).toHaveValue('cpu')
 await expect(search).toHaveValue('  production  ')
 expect(state.requests.filter(r=>r.path==='/api/servers')).toHaveLength(1)
})

test('unknown routes offer a working way back to the fleet',async({page})=>{
 await backend(page)
 await page.goto('/#/unknown')
 await expect(page.getByRole('alert')).toHaveText('找不到此页面')
 await page.locator('.back-link').click()
 await expect(page.locator('.server-card')).toHaveCount(6)
})
