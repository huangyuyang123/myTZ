<script setup>
import {computed} from 'vue'
import CharacterStrip from './CharacterStrip.vue'
import LastReport from './LastReport.vue'
import sleep from '../../assets/manga/sleep.webp'
import ThemeIcon from './ThemeIcon.vue'
import MetricBar from './MetricBar.vue'
import SparkChart from './SparkChart.vue'
import {bytes,percent,capacity,reading,isOnline,price,probeLines} from '../utils/metrics.js'
import {t,options} from '../composables/useTheme.js'
import {pageState,reportOnly} from '../composables/useMonitor.js'
const props=defineProps({server:Object,site:Object,priority:Boolean})
const online=computed(()=>isOnline(props.server,pageState.now))
const live=computed(()=>online.value && !reportOnly(props.site))
const chartsEnabled=computed(()=>props.site.sysConfig.show_three_net_details===true && options.value.showCharts)
const cardPrice=computed(()=>price(props.server))
const lineSeries=computed(()=>probeLines(props.site.config).slice(0,4))
const hasSamples=rows=>Array.isArray(rows) && rows.some(row=>lineSeries.value.some(line=>row[line.key]===null || (typeof row[line.key]==='number' && Number.isFinite(row[line.key]))))
const hasPing=computed(()=>hasSamples(props.server.ping)),hasLoss=computed(()=>hasSamples(props.server.loss))
const osFile=computed(()=>{const os=String(props.server.os||'').toLowerCase(); const known=['ubuntu','debian','alpine','windows','centos','fedora','arch','macos','openwrt','rocky','redhat','oracle','gentoo','mint','nix','alma'].find(s=>os.includes(s));return known==='alpine'?'os-alpine.webp':`os-${known || 'unknown'}.svg`})
</script>
<template>
  <article class="server-card panel" :class="{offline:!online}">
    <div class="card-heading">
      <div class="server-identity">
        <span v-if="server.region && /^[a-z]{2}$/i.test(server.region)" class="region">{{server.region.toUpperCase()}}</span>
        <div>
          <RouterLink :to="{path:'/server/'+encodeURIComponent(server.id),query:site.index ? {site:site.index} : {}}" class="server-name" :title="server.name || server.id">{{server.name || server.id}}<span>&nbsp;↗</span></RouterLink>
        </div>
      </div>
      <span class="status-chip" :class="{online}"><i></i>{{online?t('在线','Online'):t('离线','Offline')}}</span>
    </div>
    <CharacterStrip :id="server.id" :base="site.base" :priority="priority"/>
    <div class="report-row">
      <p class="muted card-subtitle">{{server.server_group || server.region || '—'}} <span v-if="server.cpu_cores">· {{server.cpu_cores}} {{t('核','cores')}}</span></p>
      <LastReport v-if="!live" :value="server.last_updated"/>
    </div>
    <div class="card-metrics">
      <MetricBar gauge label="CPU" :value="reading(server.cpu)"/>
      <MetricBar gauge :label="t('内存','Memory')" :value="percent(server.ram_used,server.ram_total)" :caption="capacity(server.ram_used,server.ram_total)"/>
      <MetricBar gauge :label="t('磁盘','Storage')" :value="percent(server.disk_used,server.disk_total)" :caption="capacity(server.disk_used,server.disk_total)"/>
    </div>
    <div class="network-row">
      <div><small><ThemeIcon name="download"/>{{t('下载','Download')}}</small><b>{{live ? bytes(server.net_in_speed,'/s') : '—'}}</b></div>
      <div><small><ThemeIcon name="upload"/>{{t('上传','Upload')}}</small><b>{{live ? bytes(server.net_out_speed,'/s') : '—'}}</b></div>
    </div>
    <div v-if="site.sysConfig.show_tf===true" class="traffic-row muted"><span>{{t('月流量','Monthly')}}</span><b>↓ {{bytes(server.net_rx_monthly)}} · ↑ {{bytes(server.net_tx_monthly)}}</b></div>
    <div v-if="!online && chartsEnabled" class="offline-note">
      <img data-optional class="sticker" :src="sleep" width="112" height="71" alt="" loading="lazy">
      <strong>{{t('等待节点上报','Waiting for a report')}}</strong>
    </div>
    <div v-else-if="chartsEnabled && (hasPing || hasLoss)" class="card-charts">
      <div v-if="hasPing" class="card-mini-chart"><h4 class="mini-chart-heading">{{t('延迟','Latency')}}</h4><SparkChart small area :rows="server.ping" :series="lineSeries" unit=" ms"/></div>
      <div v-if="hasLoss" class="card-mini-chart"><h4 class="mini-chart-heading">{{t('丢包率','Packet loss')}}</h4><SparkChart small :rows="server.loss" :series="lineSeries" unit="%"/></div>
    </div>
    <div class="card-bottom"><span class="os-label"><img data-optional width="16" height="16" loading="lazy" :src="`${site.base}/os-icons/${osFile}`" alt="">{{server.os || '—'}}</span><span v-if="site.sysConfig.show_price===true && cardPrice">{{cardPrice==='free'?t('免费','Free'):cardPrice}}</span><span v-else>{{server.arch || '—'}}</span></div>
    <p v-if="site.sysConfig.show_expire===true && server.expire_date" class="expiry muted">{{t('到期','Expires')}} {{server.expire_date}} · {{server.auto_renewal==='1'?t('自动续费','Auto-renew'):t('手动续费','Manual renew')}}</p>
  </article>
</template>
