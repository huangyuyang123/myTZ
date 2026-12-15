<script setup>
import {computed,ref,watch,onMounted,onBeforeUnmount,useId} from 'vue'
import {lineStyles} from '../utils/series.js'
import LineKey from './LineKey.vue'
import {probe} from '../utils/metrics.js'
import {t} from '../composables/useTheme.js'
const props = defineProps({rows:{type:Array,default:()=>[]},series:{type:Array,default:()=>[]},small:Boolean,area:Boolean,detailed:Boolean,unit:{type:String,default:''},resetKey:{type:[String,Number],default:''}})
const hidden = ref([])
const available = computed(()=>props.series.map((series,i)=>({
  ...series, ...lineStyles[series.index ?? i],
  timeout:series.probe && props.rows.some(row=>row[series.key]===null)
})).filter(series=>series.timeout || props.rows.some(row=>Number.isFinite(row[series.key]))))
const hasSamples = computed(()=>available.value.length>0)
const visibleSeries = computed(()=>available.value.filter(s=>!hidden.value.includes(s.key)))
watch(available,lines=>{
  if (!lines.some(s=>!hidden.value.includes(s.key))) hidden.value=[]
})
function toggle(key) {
  if (hidden.value.includes(key)) hidden.value=hidden.value.filter(k=>k!==key)
  else if (visibleSeries.value.length>1) hidden.value.push(key)
}
const rawMax=computed(()=>{
  let peak=1
  for (const row of props.rows) for (const line of visibleSeries.value) {
    const value=row[line.key]
    if (Number.isFinite(value)) peak=Math.max(peak,value)
  }
  return peak
})
const displayScale=computed(()=>{
 if(!props.detailed)return {factor:1,unit:props.unit}
 const source=props.unit.trim()
 if(source==='MB' || source==='B/s'){
  const bytesPerUnit=source==='MB'?1048576:1
  const peak=rawMax.value*bytesPerUnit
  const index=Math.min(4,Math.max(0,Math.floor(Math.log(peak)/Math.log(1024))))
  return {factor:bytesPerUnit/1024**index,unit:['B','KB','MB','GB','TB'][index]+(source==='B/s'?'/s':'')}
 }
 return {factor:1,unit:source}
})
const max=computed(()=>{
 if(!props.detailed)return rawMax.value
 if(props.unit==='%')return Math.max(100,Math.ceil(rawMax.value/25)*25)
 const peak=rawMax.value*displayScale.value.factor
 const magnitude=10**Math.floor(Math.log10(peak))
 const nice=[1,2,2.5,4,5,8,10].find(n=>n*magnitude>=peak) || 10
 return nice*magnitude/displayScale.value.factor
})
const ticks=computed(()=>(props.small?[1,.5,0]:[1,.75,.5,.25,0]).map(f=>max.value*f))
const tickLabel=value=>Number((value*displayScale.value.factor).toPrecision(3)).toLocaleString()
function lastValue(series) {
  const value=props.rows.at(-1)?.[series.key]
  if (props.small) return probe(value,props.unit,t('超时','Timeout')) ?? '—'
  if (value===null && series.probe) return t('超时','Timeout')
  return Number.isFinite(value) ? tickLabel(value)+' '+displayScale.value.unit : '—'
}
const timeLabel=value=>new Date(value).toLocaleString(t('zh-CN','en-GB'),{...(maxTs.value-minTs.value>=86400000?{month:'2-digit',day:'2-digit'}:{}),hour:'2-digit',minute:'2-digit',...(maxTs.value-minTs.value<60000?{second:'2-digit'}:{}),hour12:false})

const minTs = computed(()=>Number(props.rows[0]?.timestamp ?? props.rows[0]?.ts) || 0)
const maxTs = computed(()=>Number(props.rows.at(-1)?.timestamp ?? props.rows.at(-1)?.ts) || 0)
function x(row, i) { const ts=Number(row.timestamp ?? row.ts); return maxTs.value > minTs.value && Number.isFinite(ts) ? 4+(ts-minTs.value)/(maxTs.value-minTs.value)*392 : 4+i/Math.max(1,props.rows.length-1)*392 }
const y = v => 94-Number(v)/max.value*82
// Build each series once per data change. Hovering only moves the selection.
const plots=computed(()=>visibleSeries.value.map(series=>{
  const segments=[], dots=[], timeouts=[]
  let points=[]
  function finishSegment(){
    if(!points.length)return
    segments.push(points.map(point=>point.x+','+point.y).join(' '))
    const stride=Math.max(1, Math.ceil(points.length/(props.small?5:16)))
    dots.push(...points.filter((_,i)=>i%stride===0 || i===points.length-1))
    points=[]
  }
  props.rows.forEach((row,i)=>{
    const value=row[series.key]
    if(Number.isFinite(value)){
      points.push({x:x(row,i),y:y(value)})
    }else{
      finishSegment()
      if(series.probe && value===null) timeouts.push(x(row,i))
    }
  })
  finishSegment()
  return {...series,segments,dots,timeouts}
}))
function areaPoints(points){const samples=points.split(' ');return `${samples[0].split(',')[0]},94 ${points} ${samples.at(-1).split(',')[0]},94`}

const chartRoot=ref(null),plot=ref(null),plotSvg=ref(null),plotWidth=ref(0)
const selectedTime=ref(null),tooltipId=`chart-sample-${useId()}`
const rowTime=row=>{
  const value=row?.timestamp ?? row?.ts
  const n=value==null?NaN:Number(value)
  return Number.isFinite(n) && Number.isFinite(new Date(n).getTime())?n:null
}
const samples=computed(()=>props.rows.map((row,index)=>({row,time:rowTime(row),x:x(row,index)})))
// Place labels on real samples. Skip gaps and leave room for the endpoint labels.
const timeTicks=computed(()=>{
  const points=samples.value.filter(p=>p.time!==null)
  if(!points.length)return []
  const first=points[0],last=points.at(-1)
  if(first.time===last.time)return [first]
  const longRange=last.time-first.time>=86400000
  const intervals=plotWidth.value>=(longRange?600:400)?4:plotWidth.value>=(longRange?340:190)?2:1
  const ticks=[first]
  for(let i=1;i<intervals;i++){
    const target=4+392*i/intervals
    const nearest=points.reduce((a,b)=>Math.abs(a.x-target)<=Math.abs(b.x-target)?a:b)
    if(Math.abs(nearest.x-target)<=18 && timeLabel(nearest.time)!==timeLabel(ticks.at(-1).time)
       && timeLabel(nearest.time)!==timeLabel(last.time))ticks.push(nearest)
  }
  return [...ticks,last]
})
const selected=computed(()=>selectedTime.value===null?null:samples.value.find(p=>p.time===selectedTime.value))
const tooltipTime=computed(()=>selected.value?new Date(selected.value.time).toLocaleString(t('zh-CN','en-GB'),{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}):'')
// Keep the selected point visible when there is space on either side.
const tooltipPosition=computed(()=>{
  const width=plotWidth.value, tip=Math.min(224,width)
  const x=(selected.value?.x || 0)/400*width
  if (width-x>=tip+16) return {left:x+16,side:'tip-right'}
  if (x>=tip+16) return {left:x-tip-16,side:'tip-left'}
  return {left:Math.max(0,Math.min(width-tip,x-tip/2)),side:''}
})
const tooltipValue=(value,series)=>{
  if(series.probe && value===null)return t('超时','Timeout')
  if(typeof value!=='number' || !Number.isFinite(value))return '—'
  return `${new Intl.NumberFormat(t('zh-CN','en-GB'),{maximumSignificantDigits:6}).format(value*displayScale.value.factor)} ${displayScale.value.unit}`
}
function markerAt(point, selected=false) {
  const scale=selected?1.55:(props.small ? 0.57 : 0.86)
  return 'translate('+point.x+' '+point.y+') scale('+scale*400/(plotWidth.value || 400)+' '+scale*104/(props.small?48:160)+')'
}
function clearSelection(){selectedTime.value=null}
function selectAt(clientX){
  const rect=plotSvg.value?.getBoundingClientRect()
  if(!props.detailed || !rect?.width || !hasSamples.value)return
  plotWidth.value=rect.width
  const target=Math.max(4,Math.min(396,(clientX-rect.left)/rect.width*400))
  let nearest=null,distance=Infinity
  for(const sample of samples.value){
    if(sample.time===null)continue
    const delta=Math.abs(sample.x-target)
    if(delta<distance){nearest=sample;distance=delta}
  }
  selectedTime.value=nearest?.time ?? null
}
let gesture=null,resizeObserver
function pointerDown(event){if(event.pointerType==='touch')gesture={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false}}
function pointerMove(event){
  if(event.pointerType==='touch'){
    if(gesture && Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>8)gesture.moved=true
  }else selectAt(event.clientX)
}
function pointerUp(event){
  if(event.pointerType!=='touch')return
  if(gesture?.id===event.pointerId && !gesture.moved && Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<=8)selectAt(event.clientX)
  gesture=null
}
function keyDown(event){
  if(!['ArrowLeft','ArrowRight','Home','End','Escape'].includes(event.key))return
  event.preventDefault()
  if(event.key==='Escape'){clearSelection();return}
  const selectable=samples.value.filter(p=>p.time!==null)
  if(!selectable.length)return
  const index=selectable.findIndex(p=>p.time===selectedTime.value)
  const next=event.key==='Home'?0:event.key==='End'?selectable.length-1:index<0?selectable.length-1:Math.max(0,Math.min(selectable.length-1,index+(event.key==='ArrowLeft'?-1:1)))
  selectedTime.value=selectable[next].time
}
function focusPlot(event){if(event.target.matches(':focus-visible'))keyDown({key:'End',preventDefault(){}})}
function outsidePointer(event){if(selectedTime.value!==null && !chartRoot.value?.contains(event.target))clearSelection()}
watch(()=>props.resetKey,clearSelection)
watch(selected,value=>{if(!value)clearSelection()})
watch(plot,element=>{
  resizeObserver?.disconnect()
  if(!element)return
  plotWidth.value=element.getBoundingClientRect().width
  resizeObserver=new ResizeObserver(()=>{plotWidth.value=element.getBoundingClientRect().width})
  resizeObserver.observe(element)
},{flush:'post'})
const interactions = props.detailed ? {
  pointerdown:pointerDown,pointermove:pointerMove,pointerup:pointerUp,
  pointercancel:()=>{gesture=null},pointerleave:event=>{if(event.pointerType!=='touch')clearSelection()}
} : {}
onMounted(()=>{if(props.detailed)document.addEventListener('pointerdown',outsidePointer,true)})
onBeforeUnmount(()=>{resizeObserver?.disconnect();document.removeEventListener('pointerdown',outsidePointer,true)})
</script>
<template>
  <div ref="chartRoot" class="chart" :class="{small,'detail-chart':detailed}">
    <div v-if="detailed" class="detail-chart-unit muted">{{displayScale.unit}}</div>
    <div v-if="hasSamples" :class="detailed?'detail-plot':'mini-plot'">
      <div class="detail-axis muted" aria-hidden="true">
        <span v-for="value in ticks" :key="value">{{tickLabel(value)}}{{small ? unit : ''}}</span>
      </div>
      <div ref="plot" :class="{'detail-plot-stage':detailed}" v-on="interactions">
        <svg ref="plotSvg" viewBox="0 0 400 104" preserveAspectRatio="none" role="img"
          :tabindex="detailed ? 0 : undefined"
          :aria-label="visibleSeries.map(s=>s.label).join(', ')+' ('+displayScale.unit+') '+(detailed?t('使用左右方向键查看历史样本','Use the left and right arrow keys to inspect history'):'')"
          :aria-describedby="selected?tooltipId:undefined" @keydown="keyDown" @focus="focusPlot" @blur="clearSelection">
          <path class="grid-line" vector-effect="non-scaling-stroke" d="M4 12H396M4 32.5H396M4 53H396M4 73.5H396M4 94H396"/>
          <g v-for="s in plots" :key="s.key" :data-line="s.index">
            <template v-if="area || series.length===1">
              <polygon v-for="(points,i) in s.segments" :key="'area'+i" :points="areaPoints(points)" fill="currentColor" class="chart-area"/>
            </template>
            <polyline v-for="(points,i) in s.segments" :key="i" :points="points" fill="none" stroke="currentColor"
              :stroke-width="small?1.5:2" :stroke-dasharray="s.dash" vector-effect="non-scaling-stroke"/>
            <path v-for="(point,i) in s.dots" :key="'dot'+i" :d="s.marker" :transform="markerAt(point)"
              stroke="currentColor" :fill="s.open?'var(--panel)':'currentColor'" stroke-width="1.4"/>
            <path v-for="(position,i) in s.timeouts" :key="'timeout'+i" class="timeout-marker"
              :transform="markerAt({x:position,y:94})" d="M-5 3L0-7 5 3Z" stroke="currentColor" stroke-width="2" fill="var(--panel)">
              <title>{{s.label}} · {{t('超时','Timeout')}}</title>
            </path>
          </g>
          <g v-if="selected" class="chart-selection" aria-hidden="true">
            <path :d="'M'+selected.x+' 12V94'" class="chart-crosshair" vector-effect="non-scaling-stroke"/>
            <template v-for="s in visibleSeries" :key="s.key">
              <path v-if="Number.isFinite(selected.row[s.key])" :d="s.marker" class="chart-selected-point"
                :transform="markerAt({x:selected.x,y:y(selected.row[s.key])},true)" vector-effect="non-scaling-stroke"/>
            </template>
          </g>
        </svg>
        <div v-if="selected" :id="tooltipId" role="tooltip" class="chart-tooltip" :class="tooltipPosition.side" :style="{left:tooltipPosition.left+'px'}">
          <time :datetime="new Date(selected.time).toISOString()" :data-timestamp="selected.time">{{tooltipTime}}</time>
          <dl>
            <div v-for="s in visibleSeries" :key="s.key">
              <dt><LineKey :index="s.index"/>{{s.label}}</dt>
              <dd>{{tooltipValue(selected.row[s.key],s)}}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
    <div v-else class="detail-chart-empty muted">{{t('暂无历史样本','No history samples')}}</div>
    <div v-if="detailed && hasSamples" class="chart-time muted">
      <time v-for="point in timeTicks" :key="point.time" :datetime="new Date(point.time).toISOString()"
        :style="{left:point.x/4+'%'}">{{timeLabel(point.time)}}</time>
    </div>
    <div v-if="hasSamples" class="chart-legend">
      <button v-for="s in available" :key="s.key" type="button" :aria-pressed="!hidden.includes(s.key)"
        :aria-disabled="visibleSeries.length===1 && !hidden.includes(s.key)" @click="toggle(s.key)">
        <LineKey :index="s.index"/><span>{{s.label}}</span>
        <b>{{lastValue(s)}}</b>
        <em v-if="s.timeout && rows.at(-1)?.[s.key]!==null" :title="t('有超时记录','Timeout recorded')">△<span class="sr-only">{{t('超时','Timeout')}}</span></em>
      </button>
    </div>
  </div>
</template>
