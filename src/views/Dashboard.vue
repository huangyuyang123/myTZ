<script>
// Keep the last view when returning from a node, only for this tab's current session.
import {reactive} from 'vue'
const controls = reactive({search:'', filter:'all', sort:'default'})
</script>
<script setup>
import {computed, onMounted, onBeforeUnmount, ref} from 'vue'
import {sites,pageState,enterDashboard,leavePage,problem,reportOnly} from '../composables/useMonitor.js'
import {t} from '../composables/useTheme.js'
import {bytes,isOnline,percent,reading,snapshotTotals} from '../utils/metrics.js'
import ServerCard from '../components/ServerCard.vue'
import SummaryArt from '../components/SummaryArt.vue'
import PosterTitle from '../components/PosterTitle.vue'
import ThemeIcon from '../components/ThemeIcon.vue'
import makimaBackground from '../../assets/manga/rooftop.webp'
import waiting from '../../assets/manga/lost.webp'
import looking from '../../assets/manga/search.webp'
import SiteNotice from '../components/SiteNotice.vue'

const searchInput = ref(null)
const ready = computed(()=>sites.value.filter(site=>site.listLoaded))
const totals = computed(()=>snapshotTotals(ready.value))
const onlineRate = computed(() => totals.value.online == null ? null : percent(totals.value.online, totals.value.total))
const download = computed(() => bytes(totals.value.globalSpeedIn,'/s').split(' '))
const nodes = computed(() => ready.value.flatMap(site => site.servers.map(server => ({site,server}))))
const downloadSpeeds = computed(() => nodes.value.map(({server,site}) => ({name:server.name||server.id,value:isOnline(server,pageState.now) && !reportOnly(site)?reading(server.net_in_speed):null})))
const hasStats = computed(() => totals.value.total != null)
const filters = computed(() => ({
  all:t('全部','All'), online:t('在线','Online'), offline:t('离线','Offline')
}))
const sortLabels = computed(() => ({
  default:t('默认排序','Default'), name:t('名称升序','Name A–Z'),
  cpu:t('CPU 降序','CPU ↓'), memory:t('内存降序','Memory ↓'), download:t('下载降序','Download ↓')
}))
function sortValue({server,site}) {
  if (controls.sort === 'memory') {
    return percent(server.ram_used,server.ram_total) ?? -1
  }
  if (controls.sort==='download' && (!isOnline(server,pageState.now) || reportOnly(site))) return -1
  const value = controls.sort === 'cpu' ? server.cpu : server.net_in_speed
  return reading(value) ?? -1
}
const query = computed(()=>controls.search.trim().toLowerCase())
const filtered = computed(()=>controls.filter !== 'all' || Boolean(query.value))
const visible = computed(() => {
  const matches = nodes.value.filter(({server}) => {
    if (controls.filter !== 'all' && isOnline(server,pageState.now) !== (controls.filter === 'online')) return false
    return !query.value || [server.name,server.id,server.server_group,server.tags,server.region]
      .some(field => String(field ?? '').toLowerCase().includes(query.value))
  })
  if (controls.sort === 'name') {
    const collator = new Intl.Collator(t('zh','en'),{numeric:true})
    matches.sort(({server:a},{server:b}) => collator.compare(a.name || a.id,b.name || b.id))
  } else if (controls.sort !== 'default') {
    matches.sort((a,b) => sortValue(b)-sortValue(a))
  }
  return matches
})
function clearFilters(){
  controls.search=''
  controls.filter='all'
  searchInput.value?.focus()
}
onMounted(()=>enterDashboard().catch(e=>pageState.error=problem(e)))
onBeforeUnmount(leavePage)
</script>

<template>
  <section class="overview-hero">
    <img class="makima-art" :src="makimaBackground" alt="" data-optional width="1620" height="540" fetchpriority="high" decoding="async">
    <img class="rooftop-skyline" :src="makimaBackground" alt="" data-optional width="1620" height="540" decoding="async">
    <PosterTitle/>
    <span class="chapter" aria-hidden="true">CH. 01</span>
  </section>

  <section class="summary-grid" :aria-label="t('站点概览','Site overview')">
    <article class="panel summary ink-corners summary-total">
      <span class="snapshot-label">{{t('统计快照','Snapshot')}}</span>
      <span class="summary-label">{{t('服务器总数','Total servers')}}</span>
      <strong :class="{'wide-count':totals.total>=100}">{{totals.total ?? '—'}}<small>{{t('台','nodes')}}</small></strong>
      <div class="summary-foot">{{ready.length}} / {{sites.length}} {{t('站点已载入','sites loaded')}}</div>
      <SummaryArt kind="servers"/>
    </article>
    <article class="panel summary ink-corners summary-online">
      <span class="summary-label">{{t('在线节点','Online nodes')}}</span>
      <strong :class="{'wide-count':totals.total>=10 || totals.online>=10}">{{totals.online ?? '—'}}<small v-if="hasStats">/ {{totals.total}}</small></strong>
      <div class="sr-only" v-if="onlineRate!=null">{{t('在线率','Online ratio')}} {{Math.round(onlineRate)}}%</div>
      <SummaryArt kind="online" :rate="onlineRate"/>
    </article>
    <article class="panel summary ink-corners summary-offline">
      <span class="summary-label">{{t('离线节点','Offline nodes')}}</span>
      <strong :class="{'wide-count':totals.offline>=100}">{{totals.offline ?? '—'}}</strong>
      <SummaryArt kind="offline"/>
    </article>
    <article class="panel summary ink-corners summary-network">
      <span class="summary-label">{{t('全站网速','Network speed')}}</span>
      <strong class="speed" :class="{'long-speed':download[0].length>4}"><span>↓ {{download[0]}}</span><small v-if="download[1]">{{download[1]}}</small></strong>
      <div class="summary-foot" :class="{'long-speed':bytes(totals.globalSpeedOut).split(' ')[0].length>4}">↑ {{bytes(totals.globalSpeedOut,'/s')}}</div>
      <SummaryArt kind="network" :speeds="downloadSpeeds"/>
    </article>
  </section>

  <section class="fleet-toolbar">
    <h2>{{t('服务器','Server fleet')}}<span class="count" aria-live="polite" aria-atomic="true">{{visible.length}}<template v-if="filtered"> / {{nodes.length}}</template></span></h2>
    <span class="division-stamp" aria-hidden="true">{{t('公安对魔特异4课','SPECIAL DIV. 4')}}</span>
    <div class="filters">
      <div class="segmented" role="group" :aria-label="t('节点状态','Node status')">
        <button v-for="(label,key) in filters" :key="key" :class="{selected:controls.filter===key}" :aria-pressed="controls.filter===key" @click="controls.filter=key">{{label}}</button>
      </div>
      <label class="sort-field">
        <ThemeIcon name="sort"/>
        <select v-model="controls.sort" :aria-label="t('服务器排序','Sort servers')">
          <option v-for="(label,key) in sortLabels" :key="key" :value="key">{{label}}</option>
        </select>
      </label>
      <label class="search-field">
        <ThemeIcon name="search"/>
        <input ref="searchInput" v-model="controls.search" type="search" :placeholder="t('搜索节点、地区、标签…','Search nodes, regions, tags…')" :aria-label="t('搜索服务器','Search servers')">
      </label>
    </div>
  </section>
  <p v-if="sites.length>1 && ready.length<sites.length" class="partial-note" role="status">{{t('统计仅包含已载入站点','Snapshot includes loaded sites only')}} · {{ready.length}} / {{sites.length}}</p>
  <SiteNotice v-for="site in sites" :key="site.index" :site="site" dashboard/>
  <div v-if="pageState.loading && !visible.length && !pageState.error" role="status" class="empty panel loading"><img data-optional class="sticker" :src="waiting" width="158" height="144" alt="">{{t('正在载入服务器…','Loading server fleet…')}}</div>
  <div v-else-if="!visible.length && nodes.length" class="empty panel" role="status">
    <img data-optional class="sticker" :src="looking" width="184" height="169" alt="">
    <p>{{t('没有匹配的服务器','No matching servers')}}</p>
    <button @click="clearFilters">{{t('清除筛选','Clear filters')}}</button>
  </div>
  <div v-else-if="!nodes.length && !pageState.error && !sites.some(site=>site.error)" class="empty panel">{{t('暂无服务器','No servers yet')}}</div>
  <section v-if="visible.length" class="server-grid">
    <ServerCard v-for="(item,i) in visible" :priority="i<3" :key="item.site.index+':'+item.server.id" :site="item.site" :server="item.server"/>
  </section>
  <p v-if="hasStats" class="snapshot-note muted">{{t('统计来自最近一次快照。','Totals reflect the latest snapshot.')}} {{ready.length}} / {{sites.length}} {{t('站点已载入','sites loaded')}}</p>
</template>
