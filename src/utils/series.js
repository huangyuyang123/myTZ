// Keep the assigned route index even if a neighboring route has no samples.
const markers = [
  'M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  'M-2.8-2.8h5.6v5.6h-5.6Z',
  'M0-3.8 3.8 0 0 3.8-3.8 0Z',
  'M0-3.6 3.6 3H-3.6Z'
]
const dashes = ['', '9 4', '3 3', '9 3 2 3', '14 3', '6 3 6 6', '2 4', '10 3 2 3 2 3']
export const lineStyles = dashes.map((dash,index)=>{
  const marker = markers[index%4]
  const open = index>=4
  // CSS mask keeps the legend in the current ink color in both themes.
  const sample = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 10" stroke="black">
    <path d="M0 5H13M23 5H36" stroke-width="1.8" stroke-dasharray="${dash || 'none'}"/>
    <path d="${marker}" transform="translate(18 5)" stroke-width="1.5" fill="${open?'none':'black'}"/>
  </svg>`
  return {index,marker,dash:dash || 'none',open,mask:'url("data:image/svg+xml,'+encodeURIComponent(sample)+'")'}
})
