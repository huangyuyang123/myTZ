<script>
// Keep the last view when returning from a node, only for this tab's current session.
import {reactive} from 'vue'
const controls = reactive({search:'', filter:'all', sort:'default'})
</script>
<script setup>
import {computed, onMounted, onBeforeUnmount, ref} from 'vue'
import {sites,pageState,enterDashboard,leavePage} from '../composables/useMonitor.js'
import {t} from '../composables/useTheme.js'
import {bytes,isOnline,percent} from '../utils/metrics.js'
import ServerCard from '../components/ServerCard.vue'
import SummaryArt from '../components/SummaryArt.vue'
import PosterTitle from '../components/PosterTitle.vue'
import ThemeIcon from '../components/ThemeIcon.vue'
import makimaBackground from '../../assets/makima-background.png'

const searchInput = ref(null)
const totals = computed(() => sites.value.reduce((sum,site) => {
  for(const key of Object.keys(sum)) {
    const value = site.stats[key]
    if (value != null && value !== false && Number.isFinite(Number(value))) {
      sum[key] = (sum[key] ?? 0) + Number(value)
    }
  }
  return sum
}, {total:null,online:null,offline:null,globalSpeedIn:null,globalSpeedOut:null}))
const onlineRate = computed(() => totals.value.online == null ? null : percent(totals.value.online, totals.value.total))
const download = computed(() => bytes(totals.value.globalSpeedIn,'/s').split(' '))
const nodes = computed(() => sites.value.flatMap(site => site.servers.map(server => ({site,server}))))
const downloadSpeeds = computed(() => nodes.value.map(({server}) => ({name:server.name||server.id,value:server.net_in_speed})))
const hasStats = computed(() => totals.value.total != null)
const filters = computed(() => ({
  all:t('全部','All'), online:t('在线','Online'), offline:t('离线','Offline')
}))
const sortLabels = computed(() => ({
  default:t('默认排序','Default'), name:t('名称升序','Name A–Z'),
  cpu:t('CPU 降序','CPU ↓'), memory:t('内存降序','Memory ↓'), download:t('下载降序','Download ↓')
}))
function sortValue(server) {
  if (controls.sort === 'memory') {
    return Number.isFinite(server.ram_used) ? percent(server.ram_used,server.ram_total) ?? -1 : -1
  }
  const value = controls.sort === 'cpu' ? server.cpu : server.net_in_speed
  return Number.isFinite(value) ? value : -1
}
const visible = computed(() => {
  const query = controls.search.trim().toLowerCase()
  const matches = nodes.value.filter(({server}) => {
    if (controls.filter !== 'all' && isOnline(server,pageState.now) !== (controls.filter === 'online')) return false
    return !query || [server.name,server.id,server.server_group,server.tags,server.region]
      .some(field => String(field ?? '').toLowerCase().includes(query))
  })
  if (controls.sort === 'name') {
    const collator = new Intl.Collator(t('zh','en'),{numeric:true})
    matches.sort(({server:a},{server:b}) => collator.compare(a.name || a.id,b.name || b.id))
  } else if (controls.sort !== 'default') {
    matches.sort((a,b) => sortValue(b.server)-sortValue(a.server))
  }
  return matches
})
function clearFilters(){
  controls.search=''
  controls.filter='all'
  searchInput.value?.focus()
}
onMounted(()=>enterDashboard().catch(e=>pageState.error=e.message))
onBeforeUnmount(leavePage)
</script>

<template>
  <section class="overview-hero">
    <img class="makima-art" :src="makimaBackground" alt="" width="1536" height="1024" fetchpriority="high" decoding="async">
    <PosterTitle/>
  </section>

  <section class="summary-grid" :aria-label="t('站点概览','Site overview')">
    <article class="panel summary summary-total">
      <span class="summary-label"><ThemeIcon name="server"/>{{t('服务器总数','Total servers')}}</span>
      <strong>{{totals.total ?? '—'}}<small>{{t('台','nodes')}}</small></strong>
      <div class="summary-foot">{{sites.length}} {{t('个监控站点',sites.length===1?'monitoring site':'monitoring sites')}}</div>
      <SummaryArt kind="servers"/>
    </article>
    <article class="panel summary summary-online">
      <span class="summary-label"><ThemeIcon name="online"/>{{t('在线节点','Online nodes')}}</span>
      <strong>{{totals.online ?? '—'}}<small v-if="hasStats">/ {{totals.total}}</small></strong>
      <div class="summary-foot"><i class="dot"></i>{{t('当前在线','Currently online')}}</div>
      <SummaryArt kind="online" :rate="onlineRate"/>
    </article>
    <article class="panel summary summary-offline">
      <span class="summary-label"><ThemeIcon name="offline"/>{{t('离线节点','Offline nodes')}}</span>
      <strong>{{totals.offline ?? '—'}}</strong>
      <div class="summary-foot">{{totals.offline===0 && totals.total ? t('全部在线','All online') : t('暂时不可用','Unavailable')}}</div>
      <SummaryArt kind="offline"/>
    </article>
    <article class="panel summary summary-network">
      <span class="summary-label"><ThemeIcon name="network"/>{{t('全站网络速率','Network speed')}}</span>
      <strong class="speed"><span>↓ {{download[0]}}</span><small v-if="download[1]">{{download[1]}}</small></strong>
      <div class="summary-foot">↑ {{bytes(totals.globalSpeedOut,'/s')}}</div>
      <SummaryArt kind="network" :speeds="downloadSpeeds"/>
    </article>
  </section>

  <section class="fleet-toolbar">
    <h2>{{t('服务器','Server fleet')}}<span class="count">{{visible.length}}</span></h2>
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
  <div v-for="site in sites.filter(s=>s.error && s.error!==pageState.error)" :key="site.index" role="alert" class="error-banner">
    <ThemeIcon name="alert"/><span>{{site.config?.site_title || site.base}} · {{site.error}}</span>
  </div>
  <div v-if="pageState.loading && !visible.length && !pageState.error" role="status" class="empty panel loading">{{t('正在载入服务器…','Loading server fleet…')}}</div>
  <div v-else-if="!visible.length && nodes.length" class="empty panel" role="status">
    <ThemeIcon name="search"/>
    <p>{{t('没有匹配的服务器','No matching servers')}}</p>
    <button @click="clearFilters">{{t('清除筛选','Clear filters')}}</button>
  </div>
  <div v-else-if="!nodes.length && !pageState.error && !sites.some(site=>site.error)" class="empty panel">{{t('暂无服务器','No servers yet')}}</div>
  <section v-if="visible.length" class="server-grid">
    <ServerCard v-for="item in visible" :key="item.site.index+':'+item.server.id" :site="item.site" :server="item.server"/>
  </section>
  <p v-if="hasStats" class="snapshot-note muted">{{t('统计来自最近一次快照。','Totals reflect the latest snapshot.')}}</p>
</template>
