const cast = ['denji','power','aki','makima','reze','himeno']

// Group sequential IDs into a cast cycle. Hash the normalized origin and
// non-numeric prefix so filtering, renaming or reordering sites cannot reshuffle it.
export function characterFor(base, id) {
  const text = String(id)
  const digits = text.match(/\d+$/)?.[0] || ''
  const key = new URL(base).origin + '#' + text.slice(0, text.length - digits.length)
  let hash = 2166136261
  for (let i=0; i<key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619)
  hash ^= hash >>> 15
  let offset = 0
  for (const digit of digits) offset = (offset * 10 + Number(digit)) % cast.length
  return cast[((hash >>> 0) + offset) % cast.length]
}
