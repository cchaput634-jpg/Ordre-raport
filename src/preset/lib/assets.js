import { dbDelete, dbGetAll, dbPut } from './db.js'

const BUILT_IN = [
  {
    id: 'builtin-sceau-ordre',
    name: "Sceau de l'Ordre",
    category: 'sceau',
    src: '/asset-sceau-ordre.svg',
    builtin: true,
  },
]

async function apiJson(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'content-type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  const ct = res.headers.get('content-type') || ''
  if (!ct.includes('application/json')) {
    throw new Error('API_UNAVAILABLE')
  }
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data?.error || `HTTP ${res.status}`)
  }
  return data
}

export async function listAssets() {
  try {
    const rows = await apiJson('/api/assets')
    return [...BUILT_IN, ...rows]
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('listAssets', e)
    try {
      const rows = await dbGetAll('assets')
      const sorted = rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      return [...BUILT_IN, ...sorted]
    } catch {
      return [...BUILT_IN]
    }
  }
}

export async function addUserAsset({ name, src, category = 'autre' }) {
  const record = {
    id: `user-${Math.random().toString(36).slice(2, 10)}`,
    name,
    category,
    src,
    builtin: false,
    createdAt: Date.now(),
  }
  try {
    return await apiJson('/api/assets', {
      method: 'POST',
      body: JSON.stringify(record),
    })
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('addUserAsset', e)
    await dbPut('assets', record)
    return record
  }
}

export async function deleteUserAsset(id) {
  try {
    await apiJson(`/api/assets/${encodeURIComponent(id)}`, { method: 'DELETE' })
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('deleteUserAsset', e)
    await dbDelete('assets', id)
  }
}
