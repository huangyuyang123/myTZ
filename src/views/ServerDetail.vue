<script setup>
import {shallowReactive,computed,onMounted,onBeforeUnmount} from 'vue'
import {useRoute} from 'vue-router'
import {sites,pageState,enterDetail,changeRange,leavePage,problem,reportOnly} from '../composables/useMonitor.js'
import {t} from '../composables/useTheme.js'
import {HOURS,bytes,percent,reading,capacity,isOnline,probeLines,probe,gpu} from '../utils/metrics.js'
import SparkChart from '../components/SparkChart.vue'
import ThemeIcon from '../components/ThemeIcon.vue'
import CharacterStrip from '../components/CharacterStrip.vue'
import LastReport from '../components/LastReport.vue'
import SiteNotice from '../components/SiteNotice.vue'
import LineKey from '../components/LineKey.vue'
import backdrop from '../../assets/manga/rooftop.webp'
import lost from '../../assets/manga/lost.webp'
import MetricBar from '../components/MetricBar.vue'
const route=useRoute(),siteIndex=Number(route.query.site||0)
const detail=shallowReactive({server:{},history:[],hours:0.167,historyLoading:false})
const site=computed(()=>sites.value[siteIndex])
const s=computed(()=>detail.server)
const probes=computed(()=>probeLines(site.value?.config||{}))
const charts=computed(()=>[
 {title:'CPU',unit:'%',series:[{key:'cpu',label:'CPU'}]},
 {title:t('内存 / Swap','Memory / Swap'),unit:' MB',series:[{key:'ram_used',label:t('内存','Memory')},{key:'swap_used',label:'Swap'}]},
 {title:t('网络速率','Network speed'),unit:' B/s',series:[{key:'net_in_speed',label:t('下载','Download')},{key:'net_out_speed',label:t('上传','Upload')}]},
 {title:t('延迟','Latency'),unit:' ms',series:probes.value.map(p=>({...p,key:'ping_'+p.key}))},
 {title:t('丢包率','Packet loss'),unit:'%',series:probes.value.map(p=>({...p,key:'loss_'+p.key}))},
 ...(detail.history.some(r=>r.disk && typeof r.disk==='object')?[{title:t('磁盘 IO','Disk IO'),unit:' B/s',series:[{key:'read_bps',label:t('读取','Read')},{key:'write_bps',label:t('写入','Write')}],disk:true}]:[]),
 ...Array.from(new Map(detail.history.flatMap(r=>gpu(r.gpu_info).map(g=>[String(g.id),g])))).map(([id,g])=>({title:g.name || `GPU ${id}`,unit:'%',series:[{key:'gpu_value',label:g.name || `GPU ${id}`}],gpuId:id}))
])
function rowsFor(chart){return chart.disk?detail.history.map(r=>({timestamp:r.timestamp,...r.disk})):chart.gpuId!==undefined?detail.history.map(r=>({timestamp:r.timestamp,gpu_value:gpu(r.gpu_info).find(g=>String(g.id)===chart.gpuId)?.info})):detail.history}
const online=computed(()=>isOnline(s.value,pageState.now))
const live=computed(()=>online.value && !reportOnly(site.value))
const visibleProbes=computed(()=>probes.value.filter(p=>probe(s.value['ping_'+p.key])!==null || probe(s.value['loss_'+p.key])!==null))
const ipState=value=>value==='1'||value===1?t('支持','Supported'):value==='0'||value===0?t('未启用','Disabled'):'—'
const currentGpu=id=>gpu(s.value.gpu_info).find(g=>String(g.id)===id)
const gpuValue=g=>typeof g?.info==='number'?g.info.toFixed(1)+'%':g?.info==null?'—':JSON.stringify(g.info)
const rangeName=h=>h===0.167?t('10 分钟','10 min'):h===0.5?t('30 分钟','30 min'):h<24?`${h} ${t('小时','h')}`:`${h/24} ${t('天','d')}`
onMounted(()=>enterDetail(siteIndex,route.params.id,detail).catch(e=>pageState.error=problem(e)));onBeforeUnmount(leavePage)
</script>
<template>
  <div class="server-detail">
    <RouterLink to="/" class="back-link">← {{t('全部服务器','All servers')}}</RouterLink>
    <SiteNotice v-if="site && s.id!=null" :site="site"/>
    <header class="detail-hero">
      <img data-optional class="door-road" :src="backdrop" width="1620" height="540" decoding="async" alt="">
      <CharacterStrip v-if="site" :id="route.params.id" :base="site.base" detail/>
      <div class="detail-heading">
        <span class="chapter" aria-hidden="true">CH. 02</span>
        <div class="detail-title-row">
          <span v-if="s.region && /^[a-z]{2}$/i.test(s.region)" class="region">{{s.region.toUpperCase()}}</span>
          <h1>{{s.name || route.params.id}}</h1>
          <span v-if="s.id!=null" class="status-chip" :class="{online}"><i></i>{{online?t('在线','Online'):t('离线','Offline')}}</span>
        </div>
        <div class="detail-meta"><span v-if="s.server_group || s.region">{{s.server_group || s.region}}</span><span v-if="s.os">{{s.os}}</span><span v-if="s.cpu_cores">{{s.cpu_cores}} {{t('核','cores')}}</span><span v-if="s.arch">{{s.arch}}</span></div>
        <p v-if="s.cpu_info" class="detail-cpu">{{s.cpu_info}}</p>
        <LastReport v-if="s.id!=null && !live" :value="s.last_updated"/>
      </div>
    </header>
    <div v-if="pageState.loading && s.id==null" class="empty panel loading" role="status"><img data-optional class="sticker" :src="lost" width="158" height="144" alt="">{{t('正在载入节点…','Loading node…')}}</div>
    <template v-else-if="s.id!=null">
      <section class="detail-stats panel" :aria-label="t('资源概览','Resource overview')">
        <MetricBar label="CPU" :value="reading(s.cpu)"/>
        <MetricBar :label="t('内存','Memory')" :value="percent(s.ram_used,s.ram_total)" :caption="capacity(s.ram_used,s.ram_total)"/>
        <MetricBar label="Swap" :value="percent(s.swap_used,s.swap_total)" :caption="capacity(s.swap_used,s.swap_total)"/>
        <MetricBar :label="t('磁盘空间','Storage')" :value="percent(s.disk_used,s.disk_total)" :caption="capacity(s.disk_used,s.disk_total)"/>
      </section>
      <div class="detail-network-grid">
        <section class="panel detail-network">
          <h2><ThemeIcon name="network"/>{{live?t('实时网络','Live network'):t('网络 · 上次上报','Network · Last report')}}</h2>
          <div class="detail-speeds"><div><span><ThemeIcon name="download"/>{{t('下载','Download')}}</span><strong>{{live ? bytes(s.net_in_speed,'/s') : '—'}}</strong></div><div><span><ThemeIcon name="upload"/>{{t('上传','Upload')}}</span><strong>{{live ? bytes(s.net_out_speed,'/s') : '—'}}</strong></div></div>
          <dl class="detail-facts">
            <div><dt>{{t('进程','Processes')}}</dt><dd>{{reading(s.processes) ?? '—'}}</dd></div>
            <div><dt>TCP / UDP</dt><dd>{{reading(s.tcp_conn) ?? '—'}} / {{reading(s.udp_conn) ?? '—'}}</dd></div>
            <div><dt>{{t('累计下载','Total download')}}</dt><dd>{{bytes(s.net_rx)}}</dd></div>
            <div><dt>{{t('累计上传','Total upload')}}</dt><dd>{{bytes(s.net_tx)}}</dd></div>
          </dl>
          <div class="detail-ip muted"><span>IPv4 <b>{{ipState(s.ip_v4)}}</b></span><span>IPv6 <b>{{ipState(s.ip_v6)}}</b></span></div>
        </section>
        <section class="panel probe-panel detail-probes">
          <h2><ThemeIcon name="pulse"/>{{live?t('当前网络质量','Current network quality'):t('网络质量 · 上次上报','Quality · Last report')}}</h2>
          <table v-if="visibleProbes.length"><thead><tr><th>{{t('线路','Route')}}</th><th>{{t('延迟','Latency')}}</th><th>{{t('丢包','Loss')}}</th></tr></thead><tbody><tr v-for="p in visibleProbes" :key="p.key"><th scope="row"><LineKey :index="p.index"/>{{p.label}}</th><td :class="{timeout:s['ping_'+p.key]===null}">{{probe(s['ping_'+p.key],' ms',t('超时','Timeout')) ?? '—'}}</td><td :class="{timeout:s['loss_'+p.key]===null}">{{probe(s['loss_'+p.key],'%',t('超时','Timeout')) ?? '—'}}</td></tr></tbody></table>
          <p v-else class="detail-no-data muted">{{t('暂无网络探测数据','No network probe data')}}</p>
        </section>
      </div>
      <section class="detail-history">
        <div class="detail-history-heading"><h2>{{t('运行轨迹','Performance history')}}</h2><div class="detail-range"><ThemeIcon name="history"/><span v-if="detail.historyLoading" role="status" class="muted">{{t('加载中…','Loading…')}}</span><select :value="detail.hours" :disabled="detail.historyLoading" @change="changeRange(Number($event.target.value))" :aria-label="t('历史范围','History range')"><option v-for="h in HOURS" :key="h" :value="h">{{rangeName(h)}}</option></select></div></div>
        <div class="chart-grid" :aria-busy="detail.historyLoading">
          <article v-for="chart in charts" :key="chart.gpuId ?? chart.title" class="panel history-card">
            <div class="section-heading"><h3>{{chart.title}}</h3><span v-if="chart.gpuId!==undefined" class="muted">{{live?t('当前','Current'):t('上次上报','Last report')}} {{gpuValue(currentGpu(chart.gpuId))}}</span></div>
            <SparkChart detailed :rows="rowsFor(chart)" :series="chart.series" :unit="chart.unit" :reset-key="`${detail.hours}:${detail.historyLoading}`"/>
          </article>
        </div>
      </section>
      <section v-if="gpu(s.gpu_info).some(g=>!charts.some(c=>c.gpuId===String(g.id)))" class="panel probe-panel"><h2>GPU</h2><div class="probe-values"><div v-for="g in gpu(s.gpu_info).filter(g=>!charts.some(c=>c.gpuId===String(g.id)))" :key="g.id"><span>{{g.name}}</span><b>{{gpuValue(g)}}</b></div></div></section>
    </template>
    <div v-else class="empty panel"><img data-optional class="sticker" :src="lost" width="120" height="102" alt="">{{t('暂无节点数据，请返回服务器列表查看其他节点。','No node data. Return to the server list to view other nodes.')}}</div>
  </div>
</template>
