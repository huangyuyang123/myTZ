import {test,expect} from '@playwright/test'

const origin='http://127.0.0.1:5173'
const routes=['ct','cu','cm','bd','node_1','node_2','node_3','node_4']
const names=['Tokyo · Edge 01','Frankfurt · Core 02','London · Storage 06','Singapore · API 03','Virginia · Cache 04','Hong Kong · Gateway 05']
const regions=['jp','de','gb','sg','us','hk']

async function fixture(page,{count=6,theme='light',multi=false,fail=''}={}) {
  const state={calls:[],sockets:[],fail}
  const now=Date.now()
  const config={site_title:'myTZ',is_public:true,default_language:'zh',preferred_theme:theme,
    custom_ct_name:'电信',custom_cu_name:'联通',custom_cm_name:'移动',custom_bd_name:'教育网',
    node_1_name:'东京',node_2_name:'新加坡',node_3_name:'法兰克福',node_4_name:'伦敦'}
  state.config=config
  const servers=Array.from({length:count},(_,i)=>({
    id:String(i+1),name:names[i]||('Edge '+(i+1)),region:regions[i%6],last_updated:now-(i===2?730000:0),
    server_group:['Edge network','Production','Archive'][i%3],arch:'x86_64',cpu_cores:i%2?8:4,
    os:i%2?'Debian 12':'Ubuntu 22.04',cpu:[71,92,57,22,48,15][i%6],ram_total:8192,ram_used:[3000,2304,5104,2330,1030,2230][i%6],
    disk_total:102400,disk_used:[33000,59901,82409,16660,21800,52390][i%6],swap_total:2048,swap_used:0,
    net_in_speed:[1,2.5,7,.25,.75,1.5][i%6]*1048576,net_out_speed:[.5,1,.75,.5,.25,.75][i%6]*1048576,
    net_rx:547201983,net_tx:248923456,tcp_conn:32,udp_conn:4,processes:122,ip_v4:'1',ip_v6:'0',
    net_rx_monthly:987654321,net_tx_monthly:123456789,
    ping:Array.from({length:12},(_,j)=>({ts:now-(12-j)*30000,ct:15+Math.round(j/2)+i,cu:22+j+i,cm:false})),
    loss:Array.from({length:12},(_,j)=>({ts:now-(12-j)*30000,ct:0,cu:j===3 ? 0.4 : 0.1,cm:false})),
    ...Object.fromEntries(routes.flatMap((key,j)=>[['ping_'+key,j===2?null:20+10*j],['loss_'+key,j===2?false:0]]))
  }))
  state.servers=servers
  if(multi) await page.route(origin+'/',async r=>{
    const response=await r.fetch()
    const extra=' https://one.example https://two.example'
    const body=(await response.text()).replace('name="apiBase" content=""','name="apiBase" content="https://one.example,https://two.example"')
      .replace(/connect-src ([^;]*)/,'connect-src $1'+extra+' wss://one.example wss://two.example')
      .replace(/img-src ([^;]*)/,'img-src $1'+extra)
    await r.fulfill({response,body})
  })
  await page.route('**/api/**',async route=>{
    const request=route.request(),url=new URL(request.url())
    const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Credentials':'true'}
    if(request.method()==='OPTIONS')return route.fulfill({status:204,headers})
    const path=url.pathname
    state.calls.push(url.hostname+path)
    if(url.hostname==='two.example' && state.fail===path)
      return route.fulfill({status:503,headers,json:{error:'fixture-secret-in-error'}})
    const reply=json=>route.fulfill({headers,json})
    if(path==='/api/config')return reply({...config,site_title:multi?url.hostname:config.site_title})
    if(path==='/api/servers')return reply({servers,stats:{
      total:count,online:count-(count>2?1:0),offline:count>2?1:0,globalSpeedIn:6291456,globalSpeedOut:3145728
    },sysConfig:{show_tf:true,show_three_net_details:true}})
    const server=servers.find(s=>s.id===url.searchParams.get('id'))
    if(path==='/api/server')return reply(server)
    if(path==='/api/history/all')return reply(Array.from({length:16},(_,i)=>({
      ...server,timestamp:now-(16-i)*30000,cpu:i===1?null:Math.round(60+12*Math.sin(i/2)),
      ram_used:2800+i*20,net_in_speed:500000+Math.round(250000*Math.sin(i/1.5)),
      net_out_speed:200000+i*8034,
      ...Object.fromEntries(routes.map((key,j)=>['ping_'+key,j===2 && i===8?null:Math.round(20+10*j+3*Math.sin(i/2+j))]))
    })))
    return route.abort()
  })
  await page.route('**/os-icons/*',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="#888" stroke-width="4" fill="none"/></svg>'}))
  await page.routeWebSocket('**/api/ws?*',socket=>{state.sockets.push(socket);socket.onMessage(()=>{})})
  return state
}

test('cast stays with each node and offline stale readings never become live speeds',async({page})=>{
  const state=await fixture(page)
  await page.goto('/#/')
  const cards=page.locator('.server-card'),names=page.locator('.character-strip span')
  await expect(cards).toHaveCount(6)
  const cast=await names.allTextContents()
  expect(new Set(cast).size).toBe(6)
  const offline=page.locator('.server-card.offline')
  await expect(offline.locator('.last-report')).toContainText('上次上报')
  await expect(offline.locator('.network-row b')).toHaveText(['—','—'])
  await expect(offline.locator('.card-charts')).toHaveCount(0)
  await expect(offline.locator('.offline-note')).toContainText('等待节点上报')
  await expect(cards.nth(1).locator('.metric.hot')).toContainText('高负载')
  await page.getByRole('combobox').selectOption('cpu')
  await expect(names.first()).toHaveText(cast[1])
  await page.getByRole('searchbox').fill('London')
  await expect(names).toHaveText([cast[2]])
  expect(state.calls).toHaveLength(2)
  await offline.locator('a').click()
  await expect(page.locator('.detail-portrait span')).toHaveText(cast[2])
  await expect(page.locator('.detail-speeds strong')).toHaveText(['—','—'])
  await expect(page.locator('.history-card svg').first()).toBeVisible()
  await page.reload()
  await expect(page.locator('.detail-portrait span')).toHaveText(cast[2])
})

test('eight route styles and their legend controls stay local and keyboard accessible',async({page})=>{
  const state=await fixture(page)
  await page.goto('/#/server/1')
  const chart=page.locator('.history-card').filter({has:page.getByRole('heading',{name:'延迟',exact:true})})
  const buttons=chart.locator('.chart-legend button')
  await expect(buttons).toHaveCount(8)
  const before=state.calls.length
  const styles=await chart.locator('svg g[data-line]').evaluateAll(nodes=>nodes.map(n=>n.dataset.line))
  expect(styles).toEqual(['0','1','2','3','4','5','6','7'])
  expect(await page.locator('.detail-probes .line-key').evaluateAll(nodes=>nodes.map(n=>n.dataset.line))).toEqual(styles)
  await expect(page.locator('.history-card').first().locator('.timeout-marker')).toHaveCount(0)
  await expect(chart.locator('.timeout-marker')).toHaveCount(1)
  await buttons.first().focus()
  await page.keyboard.press('Space')
  await expect(buttons.first()).toHaveAttribute('aria-pressed','false')
  await expect(chart.locator('svg g[data-line="0"]')).toHaveCount(0)
  await chart.locator('svg').focus()
  await page.keyboard.press('End')
  await expect(chart.getByRole('tooltip').locator('dt')).toHaveCount(7)
  for(let i=1;i<7;i++)await buttons.nth(i).click()
  await buttons.last().focus()
  await page.keyboard.press('Space')
  await expect(buttons.last()).toHaveAttribute('aria-disabled','true')
  await expect(chart.locator('svg g[data-line]')).toHaveCount(1)
  await buttons.first().click()
  await expect(chart.locator('svg g[data-line]')).toHaveCount(2)
  expect(state.calls).toHaveLength(before)
})

for (const fail of ['/api/config','/api/servers'])test('isolates and explicitly retries '+fail+' on just the failed origin',async({page})=>{
  const state=await fixture(page,{multi:true,count:1,fail})
  await page.goto('/#/')
  const cards=page.locator('.server-card')
  await expect(cards).toHaveCount(1)
  await expect(page.locator('.partial-note')).toContainText('1 / 2')
  await expect(page.locator('.summary-total strong')).toHaveText('1台')
  await expect(page.getByRole('alert')).toContainText('two.example')
  await expect(page.locator('body')).not.toContainText('fixture-secret-in-error')
  const before=state.calls.length
  state.fail=''
  await page.getByRole('button',{name:/重试|Retry/}).click()
  await expect(cards).toHaveCount(2)
  await expect(page.locator('.summary-total strong')).toHaveText('2台')
  await expect(page.locator('.partial-note')).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(state.calls.slice(before)).toEqual(fail.endsWith('config')?['two.example/api/config','two.example/api/servers']:['two.example/api/servers'])
  await expect.poll(()=>state.sockets.length).toBe(2)
})

test('art failures are nonfatal, long names and missing measurements preserve controls',async({page})=>{
  const state=await fixture(page,{count:1})
  Object.assign(state.servers[0],{name:'东京'+('LONG'.repeat(50)),ram_used:false,disk_used:null,net_in_speed:.5,net_out_speed:false})
  await page.route('**/manga/*.webp',r=>r.abort())
  await page.setViewportSize({width:320,height:844})
  await page.goto('/#/')
  await expect(page.locator('.makima-art')).toBeHidden()
  await expect(page.locator('.character-strip img')).toBeHidden()
  await expect(page.locator('.fatal-error')).toHaveCount(0)
  await expect(page.locator('.metric-line b')).toHaveText(['71.0%','—','—'])
  await expect(page.locator('.network-row b')).toHaveText(['0.5 B/s','—'])
  await page.locator('.server-name').click()
  await expect(page.locator('.detail-stats .metric-line b')).toHaveText(['71.0%','—','0.0%','—'])
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
})

test('breakpoints, first mobile readings, and dashboard budgets through 100 nodes',async({page})=>{
  test.setTimeout(60000)
  const state=await fixture(page,{count:100})
  await page.goto('/#/')
  await expect(page.locator('.server-card')).toHaveCount(100)
  const before=state.calls.length
  for(const width of [320,360,390,700,701,768,960,961,1120,1121,1280,1440,1920]){
    await page.setViewportSize({width,height:844})
    const size=await page.evaluate(()=>{
      const cols=selector=>getComputedStyle(document.querySelector(selector)).gridTemplateColumns.split(' ').length
      return {overflow:document.documentElement.scrollWidth>innerWidth,summary:cols('.summary-grid'),fleet:cols('.server-grid'),
        first:document.querySelector('.card-metrics').getBoundingClientRect().bottom}
    })
    expect(size.overflow,'width '+width).toBe(false)
    expect(size.summary).toBe(width>960?4:2)
    expect(size.fleet).toBe(width>1120?3:width>700?2:1)
    if(width===390) expect(size.first).toBeLessThanOrEqual(844)
  }
  await page.getByRole('searchbox').fill('Edge 1')
  await page.getByRole('combobox').selectOption('cpu')
  expect(state.calls).toHaveLength(before)
  expect(state.calls).toHaveLength(2)
})

test('twenty nodes reuse exactly six portrait assets and update locally',async({page})=>{
  const state=await fixture(page,{count:20})
  await page.goto('/#/')
  await expect(page.locator('.server-card')).toHaveCount(20)
  const portraits=await page.locator('.character-strip img').evaluateAll(images=>images.map(i=>i.src))
  expect(new Set(portraits).size).toBe(6)
  await expect(page.locator('.character-strip img[loading=lazy]')).toHaveCount(17)
  await page.locator('.chart.small .chart-legend button').first().click()
  await expect(page.locator('.chart.small svg').first().locator('g[data-line]')).toHaveCount(1)
  await page.getByRole('button',{name:'离线',exact:true}).click()
  await expect(page.locator('.server-card')).toHaveCount(1)
  expect(state.calls).toHaveLength(2)
})

for(const theme of ['light','dark'])test('manga preview '+theme+' at dashboard and detail widths',async({page},info)=>{
  await fixture(page,{theme})
  await page.setViewportSize({width:1440,height:1100})
  await page.goto('/#/')
  await expect(page.locator('.server-card')).toHaveCount(6)
  const shoot=async(name,fullPage=false)=>{
    await page.mouse.move(0,0)
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all([...document.images].filter(img=>img.getBoundingClientRect().top<innerHeight).map(img=>img.decode()))
    })
    await page.screenshot({path:info.outputPath('mytz-'+theme+'-'+name+'.png'),fullPage})
  }
  const card=await page.locator('.server-card').first().boundingBox()
  await page.setViewportSize({width:1440,height:Math.ceil(card.y+card.height+10)})
  await shoot('desktop')
  await shoot('fleet',true)
  await page.setViewportSize({width:390,height:844})
  await shoot('mobile')
  await page.locator('.server-name').first().click()
  await expect(page.locator('.detail-stats')).toBeVisible()
  await shoot('detail-mobile')
  await page.setViewportSize({width:1440,height:1040})
  await shoot('detail',true)
})

test('a failed refresh excludes old nodes and stale stats, then recovers one site',async({page})=>{
  await page.addInitScript(()=>{
    window.mockHidden=false
    Object.defineProperty(document,'hidden',{get:()=>window.mockHidden})
  })
  const state=await fixture(page,{multi:true,count:1})
  await page.goto('/#/')
  await expect(page.locator('.server-card')).toHaveCount(2)
  state.fail='/api/servers'
  await page.evaluate(()=>{
    window.mockHidden=true
    document.dispatchEvent(new Event('visibilitychange'))
    window.mockHidden=false
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByRole('alert')).toContainText('two.example')
  await expect(page.locator('.server-card')).toHaveCount(1)
  await expect(page.locator('.summary-total strong')).toHaveText('1台')
  await expect(page.locator('.summary-network .speed')).toContainText('6.0')
  state.fail=''
  await page.getByRole('button',{name:'重试'}).click()
  await expect(page.locator('.server-card')).toHaveCount(2)
  await expect(page.locator('.summary-network .speed')).toContainText('12.0')
  expect(state.calls.filter(c=>c.startsWith('one.example'))).toHaveLength(3)
  expect(state.calls.filter(c=>c.startsWith('two.example'))).toHaveLength(4)
})

test('reconnecting and paused subscriptions keep their last report without polling',async({page})=>{
  await page.clock.install()
  const state=await fixture(page,{count:1})
  state.config.frontend_ws_timeout_minutes=1
  await page.goto('/#/')
  const card=page.locator('.server-card')
  await expect(card.locator('.network-row b').first()).toContainText('1.0 MB/s')
  await expect.poll(()=>state.sockets.length).toBe(1)
  await page.clock.pauseAt(new Date(Date.now()+2000))
  await state.sockets[0].close({code:1000})
  await expect(page.getByRole('status')).toContainText('正在重连')
  await expect(card.locator('.status-chip')).toHaveText('在线')
  await expect(card.locator('.last-report')).toBeVisible()
  await expect(card.locator('.network-row b')).toHaveText(['—','—'])
  await page.clock.runFor(1500)
  await expect.poll(()=>state.sockets.length).toBe(2)
  await expect(card.locator('.network-row b').first()).toContainText('1.0 MB/s')
  await page.clock.fastForward(62000)
  await expect(page.getByRole('status')).toContainText('实时订阅已暂停')
  await expect(card.locator('.network-row b')).toHaveText(['—','—'])
  expect(state.calls).toHaveLength(2)
  await page.getByRole('button',{name:'继续实时更新'}).click()
  await expect(page.locator('.pause-banner')).toHaveCount(0)
  await expect(card.locator('.network-row b').first()).toContainText('1.0 MB/s')
  await expect.poll(()=>state.sockets.length).toBe(3)
  expect(state.calls).toHaveLength(3)
})

test('filtered counts reflect loaded nodes, preserve the snapshot and reset locally',async({page},info)=>{
  const state=await fixture(page)
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#/')
  const count=page.locator('.fleet-toolbar .count')
  const search=page.getByRole('searchbox')
  await expect(count).toHaveText('6')
  await search.fill('   ')
  await expect(count).toHaveText('6')
  await page.getByRole('button',{name:'离线',exact:true}).click()
  await expect(count).toHaveText('1 / 6')
  await expect(page.locator('.server-card')).toHaveCount(1)
  await expect(page.locator('.offline .cord-broken')).toBeVisible()
  await expect(page.locator('.summary-total strong')).toHaveText('6台')
  await page.locator('.offline-note img').evaluate(img=>img.decode())
  await page.mouse.move(0,0)
  await page.screenshot({path:info.outputPath('mytz-light-offline.png'),fullPage:true})
  await search.fill(' Tokyo ')
  await expect(count).toHaveText('0 / 6')
  await expect(page.locator('.server-card')).toHaveCount(0)
  await page.getByRole('button',{name:'清除筛选'}).click()
  await expect(search).toBeFocused()
  await expect(count).toHaveText('6')
  await expect(page.locator('.server-card')).toHaveCount(6)
  expect(state.calls).toHaveLength(2)
})

test('the door and six portrait focal points stay inside their frames',async({page})=>{
  await fixture(page)
  await page.goto('/#/')
  await expect(page.locator('.character-strip')).toHaveCount(6)
  await page.locator('.character-strip').last().scrollIntoViewIfNeeded()
  await page.evaluate(()=>Promise.all([...document.querySelectorAll('.character-strip img,.overview-hero img')].map(img=>img.decode())))
  for(const width of [320,390,700,701,960,1121,1440,1920]){
    await page.setViewportSize({width,height:844})
    const errors=await page.evaluate(()=>{
      const errors=[]
      const focal={denji:[.46,.12],power:[.61,.27],aki:[.51,.43],makima:[.51,.29],reze:[.42,.23],himeno:[.82,.28]}
      function projected(img,[x,y]){
        const r=img.getBoundingClientRect()
        const scale=Math.max(r.width/img.naturalWidth,r.height/img.naturalHeight)
        const [px,py]=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100)
        return [r.left+r.width*px+(x-px)*img.naturalWidth*scale,r.top+r.height*py+(y-py)*img.naturalHeight*scale]
      }
      const mobile=innerWidth<=700
      for(const strip of document.querySelectorAll('.character-strip')){
        const name=strip.dataset.character,r=strip.getBoundingClientRect()
        const [x,y]=projected(strip.querySelector('img'),focal[name])
        if(r.height<(mobile?68:96)||r.height>(mobile?88:136)||x<r.left||x>r.right||y<r.top+3||y>r.bottom-3)errors.push(name)
      }
      const hero=document.querySelector('.overview-hero').getBoundingClientRect()
      const face=document.querySelector('.makima-art')
      const scene=mobile?face:document.querySelector('.rooftop-skyline')
      const title=document.querySelector('.poster-title').getBoundingClientRect()
      for(const [x,y] of [projected(face,[.224,.468]),projected(scene,[.495,.41]),projected(scene,[.513,.63])]){
        if(x<=hero.left||x>=title.left||y<=hero.top||y>=hero.bottom)errors.push('cover')
      }
      return errors
    })
    expect(errors,'width '+width).toEqual([])
  }
})

test('English labels, long names and filtered counts leave status and measurements clear',async({page})=>{
  const state=await fixture(page,{count:100})
  state.config.default_language='en'
  state.servers[0].name='Very long server name '.repeat(12)
  state.servers[0].cpu=100
  await page.goto('/#/')
  await page.getByRole('button',{name:'Online',exact:true}).click()
  await expect(page.locator('.count')).toHaveText('99 / 100')
  for(const width of [320,390,701,961,1121,1440]){
    await page.setViewportSize({width,height:844})
    const errors=await page.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      const errors=[]
      if(rect('.server-name').right>rect('.status-chip').left)errors.push('status')
      if(rect('.brand').right>rect('.theme-toggle').left || rect('.theme-toggle').right>rect('.admin-link').left)errors.push('settings')
      for(const el of document.querySelectorAll('.count,.segmented button,.server-card:first-child .metric-line b')){
        if(el.scrollWidth>el.clientWidth+1)errors.push(el.textContent)
      }
      if(document.documentElement.scrollWidth>innerWidth)errors.push('page width')
      return errors
    })
    expect(errors,'width '+width).toEqual([])
  }
})

test('gauges, axis labels and selected chart point use the same real measurements',async({page})=>{
  const state=await fixture(page)
  await page.setViewportSize({width:1440,height:1040})
  await page.goto('/#/')
  await expect(page.locator('.gauge-value').first()).toHaveAttribute('stroke-dasharray','71 100')
  await page.locator('.server-name').first().click()
  const chart=page.locator('.history-card').first()
  await expect(chart.locator('.chart-time time')).toHaveCount(5)
  const start=state.servers[0].last_updated-16*30000
  const timestamps=await chart.locator('.chart-time time').evaluateAll(times=>times.map(t=>Date.parse(t.dateTime)))
  expect(timestamps[0]).toBe(start)
  expect(timestamps.at(-1)).toBe(start+15*30000)
  for(const ts of timestamps)expect((ts-start)%30000).toBe(0)
  const plot=chart.locator('.detail-plot-stage svg')
  await plot.press('Home')
  await expect(chart.getByRole('tooltip').locator('time')).toHaveAttribute('data-timestamp',String(start))
  await expect(chart.getByRole('tooltip').locator('dd')).toHaveText('60 %')
  const point=await chart.locator('.chart-selected-point').evaluate(p=>{
    const m=p.transform.baseVal.getItem(0).matrix
    return [m.e,m.f]
  })
  expect(point[0]).toBeCloseTo(4)
  expect(point[1]).toBeCloseTo(44.8)
  await plot.press('ArrowRight')
  await expect(chart.locator('.chart-selected-point')).toHaveCount(0)
  await expect(chart.getByRole('tooltip').locator('dd')).toHaveText('—')
  expect(state.calls).toHaveLength(4)
})

test('topbar theme toggle switches light/dark locally, persists on reload, and honors auto mode',async({page})=>{
  const state=await fixture(page,{theme:'dark'})
  await page.goto('/#/')
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  const before=state.calls.length
  await page.getByRole('button',{name:'切换为浅色主题',exact:true}).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  expect(await page.evaluate(()=>localStorage.getItem('theme_preference'))).toBe('light')
  expect(state.calls).toHaveLength(before)

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  await page.locator('.server-name').first().click()
  await expect(page.locator('.detail-stats')).toBeVisible()
  await page.getByRole('button',{name:'切换为深色主题',exact:true}).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  expect(await page.evaluate(()=>localStorage.getItem('theme_preference'))).toBe('dark')

  state.config.default_language='en'
  await page.evaluate(()=>localStorage.setItem('theme_preference','auto'))
  await page.emulateMedia({colorScheme:'light'})
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  await expect(page.getByRole('button',{name:'Switch to dark theme',exact:true})).toBeVisible()
  await page.emulateMedia({colorScheme:'dark'})
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  await page.getByRole('button',{name:'Switch to light theme',exact:true}).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  expect(await page.evaluate(()=>localStorage.getItem('theme_preference'))).toBe('light')
})
