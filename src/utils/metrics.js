export const HOURS = [0.167, 0.5, 1, 6, 12, 24, 48, 96, 168]
export const FIELDS = new Set(('cpu ram_total ram_used swap_total swap_used disk_total disk_used disk gpu_info net_in_speed net_out_speed net_rx net_tx net_rx_monthly net_tx_monthly processes tcp_conn udp_conn load_avg boot_time last_updated timestamp sample_timestamp kernel_version ping_ct ping_cu ping_cm ping_bd loss_ct loss_cu loss_cm loss_bd ' + Array.from({length:4}, (_, i) => `ping_node_${i+1} loss_node_${i+1}`).join(' ')).split(/\s+/))
export const timestamp = value => { const n = Number(value); return Number.isFinite(n) ? n : 0 }
export const isOnline = (server, now = Date.now()) => timestamp(server.last_updated) > 0 && now - timestamp(server.last_updated) < 300000
export function gpu(value) {
  if (typeof value === 'string') { try { value = JSON.parse(value) } catch { return [] } }
  return Array.isArray(value) ? value : []
}
export function mergeMetrics(previous, patch) {
  const next = { ...previous }
  for (const [key, value] of Object.entries(patch || {})) {
    if (!FIELDS.has(key) || value === undefined) continue
    next[key] = key === 'gpu_info' ? gpu(value) : key === 'disk' && value && typeof value === 'object' ? { ...previous.disk, ...value } : value
  }
  return next
}
export function batches(message, allowedIds) {
  if (message.type !== 'batchUpdate') return []
  return (message.updates || []).filter(u => allowedIds.has(String(u.serverId))).flatMap(u =>
    (u.samples || []).map(s => ({ id: String(u.serverId), ts: timestamp(s.ts ?? s.timestamp), report: timestamp(u.reportTs ?? message.ts), age: u.reportAgeMs, data: s.data || s.payload || s.metrics })).filter(s => s.data && typeof s.data === 'object')
  ).sort((a, b) => a.ts - b.ts)
}
export function probe(value, unit, timeout = 'Timeout') {
  if (value === false || value === undefined) return null
  if (value === null) return timeout
  return typeof value === 'number' && Number.isFinite(value) ? `${value.toFixed(1)}${unit}` : null
}
// Numeric strings are accepted from older Workers. false, blanks and absence are
// unknown measurements, and must never silently turn into a measured zero.
export function reading(value) {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : null
}
export function bytes(value, suffix = '') {
  const n = reading(value)
  if (n === null) return '—'
  const i = Math.max(0, Math.min(4, Math.floor(Math.log(n) / Math.log(1024))))
  const amount = n > 0 && n < 1 ? Number(n.toPrecision(2)) : (n / 1024 ** i).toFixed(i ? 1 : 0)
  return amount + ' ' + ['B','KB','MB','GB','TB'][i] + suffix
}
export function percent(used, total) {
  const n = reading(used), d = reading(total)
  return n === null || !d ? null : Math.min(100, n / d * 100)
}
function megabytes(value) {
  const n = reading(value)
  return n === null ? '—' : bytes(n * 1048576)
}
export const capacity = (used,total) => megabytes(used) + ' / ' + megabytes(total)

export function snapshotTotals(sites) {
  const result = {}
  for (const key of ['total','online','offline','globalSpeedIn','globalSpeedOut']) {
    const values = sites.map(site => reading(site.stats[key]))
    result[key] = values.length && !values.includes(null) ? values.reduce((a,b)=>a+b,0) : null
  }
  return result
}
export const price = s => ['0','-1'].includes(String(s.price)) ? 'free' : String(s.price ?? '').trim() ? `${s.currency || ''}${s.price} / ${s.billing_cycle || ''}` : ''
export function probeLines(config) {
  return ['ct','cu','cm','bd', ...Array.from({length:4},(_,i)=>`node_${i+1}`)].map((key,i) => ({ key, label: i < 4 ? config[`custom_${key}_name`] || ['CT','CU','CM','BGP'][i] : config[`${key}_name`] || `Node ${i-3}`, index:i, probe:true }))
}
