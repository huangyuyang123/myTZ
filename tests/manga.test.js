import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync, statSync} from 'node:fs'
import {bytes,capacity,percent,reading,probe,probeLines,snapshotTotals} from '../src/utils/metrics.js'
import {characterFor} from '../src/utils/characters.js'
import {lineStyles} from '../src/utils/series.js'

test('capacity, speed and percent preserve missing measurements, fractions and zero',()=>{
  for (const missing of [null, undefined, false, true, ' ', 'oops', NaN, Infinity, -1]) {
    assert.equal(reading(missing),null)
    assert.equal(bytes(missing,'/s'),'—')
    assert.equal(capacity(missing,8192),'— / 8.0 GB')
    assert.equal(percent(missing,8192),null)
    assert.equal(percent(10,missing),null)
  }
  assert.equal(bytes(0,'/s'),'0 B/s')
  assert.equal(bytes(0.5,'/s'),'0.5 B/s')
  assert.equal(bytes('0.05','/s'),'0.05 B/s')
  assert.equal(capacity(0,0),'0 B / 0 B')
  assert.equal(percent(0,8192),0)
  assert.equal(percent(1,0),null)
  assert.equal(percent('1','2'),50)
  assert.equal(probe(0,'%'),'0.0%')
  assert.equal(probe(false,'%'),null)
  assert.equal(probe(null,'%'),'Timeout')
})

test('a snapshot never silently adds an unknown measurement as zero',()=>{
  assert.equal(snapshotTotals([]).total,null)
  const sites=[{stats:{total:2,online:1,globalSpeedIn:512}},{stats:{total:3,online:0,globalSpeedIn:false,offline:3}}]
  assert.deepEqual(snapshotTotals(sites),{total:5,online:1,offline:null,globalSpeedIn:null,globalSpeedOut:null})
})

test('normalized site identity and sequential server IDs have a stable cast cycle',()=>{
  const base='https://one.example'
  for (const id of ['东京',1,'node-99','12345678901234567890123456789']) {
    assert.equal(characterFor(base,id),characterFor('https://ONE.example:443/',String(id)))
  }
  assert.notEqual(characterFor(base,'1'),characterFor('https://two.example','1'))
  const sequence=Array.from({length:12},(_,i)=>characterFor(base,'node-'+(i+1)))
  assert.equal(new Set(sequence).size,6)
  assert.deepEqual(sequence.slice(0,6),sequence.slice(6))
})

test('eight probes have unique dash and symbol combinations in a fixed order',()=>{
  const lines=probeLines({custom_ct_name:'A',node_4_name:'H'})
  assert.deepEqual(lines.map(s=>s.index),[0,1,2,3,4,5,6,7])
  assert.equal(lines[0].label,'A')
  assert.equal(lines[7].label,'H')
  assert.equal(new Set(lineStyles.map(s=>s.mask)).size,8)
  assert.equal(new Set(lineStyles.map(s=>s.marker)).size,4)
  assert.equal(lineStyles.filter(s=>s.open).length,4)
})

test('all manga illustrations fit the total and per-file image budgets',()=>{
  const dir='assets/manga/'
  const groups=[
    [220000,['rooftop']],
    [270000,['denji','power','aki','makima','reze','himeno']],
    [80000,['servers','plug','lost','sleep','search','run']]
  ]
  assert.deepEqual(readdirSync(dir).sort(),groups.flatMap(([,names])=>names.map(name=>name+'.webp')).sort())
  let sum=0
  for (const [budget,names] of groups){
    let size=0
    for (const name of names){
      const bytes=statSync(dir+name+'.webp').size
      assert(bytes>0 && (name==='rooftop'||bytes<=80000),name+' missing or too large')
      size+=bytes
    }
    assert(size<=budget,names.join(', ')+' exceed their combined budget')
    sum+=size
  }
  assert(sum<=600000)
})
