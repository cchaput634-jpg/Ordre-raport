import { dbDelete, dbGet, dbGetAll, dbPut } from './db.js'

export function uid() {
  return Math.random().toString(36).slice(2, 10)
}

export function normalizePages(doc, defaultBg = '/bg-parchemin.jpg') {
  if (Array.isArray(doc?.pages) && doc.pages.length > 0) {
    return doc.pages.map((p, idx) => ({
      ...p,
      id: p.id || `p-${idx}`,
      background: p.background !== undefined ? p.background : (doc.background ?? defaultBg),
      elements: Array.isArray(p.elements) ? p.elements : [],
    }))
  }
  return [
    {
      id: 'p-0',
      background: doc?.background !== undefined ? doc.background : defaultBg,
      elements: Array.isArray(doc?.elements) ? doc.elements : [],
    },
  ]
}

export function clonePageWithFreshIds(page) {
  return {
    id: `p-${uid()}`,
    background: page.background,
    elements: (page.elements || []).map((el) => ({
      ...structuredClone(el),
      id: `${el.kind?.slice(0, 1) || 'e'}-${uid()}`,
    })),
  }
}

export function valueText(v) {
  if (v == null) return ''
  if (typeof v === 'string') return v
  return v.text || ''
}

export function valueFont(v) {
  if (v && typeof v === 'object') return v.font || null
  return null
}

export function isImageValue(v) {
  return Boolean(v && typeof v === 'object' && v.kind === 'image')
}

export function valueImage(v) {
  return isImageValue(v) ? v.src || '' : ''
}

export const SIGNATURE_FONTS = ['belle-aurore', 'allura']
export const EXTRA_SIGNATURE_FONTS = [
  'great-vibes',
  'pinyon-script',
  'herr-muellerhoff',
  'mrs-delafield',
  'dr-sugiyama',
  'alex-brush',
  'sacramento',
  'dancing-script',
  'caveat',
  'homemade-apple',
]
export const ALL_SIGNATURE_FONTS = [...SIGNATURE_FONTS, ...EXTRA_SIGNATURE_FONTS]

function normalizePresetRecord(r) {
  if (!r) return null
  const pages = normalizePages(r)
  return {
    ...r,
    pages,
    background: pages[0]?.background ?? r.background ?? null,
    elements: pages[0]?.elements || [],
    createdAt: r.createdAt || Date.now(),
    updatedAt: r.updatedAt || Date.now(),
  }
}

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

export async function listPresets() {
  try {
    const rows = await apiJson('/api/presets')
    return rows.map(normalizePresetRecord)
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('listPresets', e)
    try {
      const rows = await dbGetAll('presets')
      return rows
        .map(normalizePresetRecord)
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    } catch {
      return []
    }
  }
}

export async function getPreset(id) {
  try {
    const row = await apiJson(`/api/presets/${encodeURIComponent(id)}`)
    return normalizePresetRecord(row)
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('getPreset', e)
    try {
      const row = await dbGet('presets', id)
      return normalizePresetRecord(row)
    } catch {
      return null
    }
  }
}

export async function savePreset(preset) {
  const pages = normalizePages(preset)
  const record = {
    ...preset,
    pages,
    background: pages[0]?.background ?? null,
    elements: pages[0]?.elements || [],
    createdAt: preset.createdAt || Date.now(),
    updatedAt: Date.now(),
  }
  try {
    return await apiJson('/api/presets', {
      method: 'POST',
      body: JSON.stringify(record),
    })
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('savePreset', e)
    await dbPut('presets', record)
    return record
  }
}

export async function deletePreset(id) {
  try {
    await apiJson(`/api/presets/${encodeURIComponent(id)}`, { method: 'DELETE' })
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('deletePreset', e)
    await dbDelete('presets', id)
  }
}

export async function listInstances() {
  try {
    return await apiJson('/api/instances')
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('listInstances', e)
    try {
      const rows = await dbGetAll('instances')
      return rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    } catch {
      return []
    }
  }
}

export async function saveInstance(instance) {
  const record = {
    ...instance,
    values: instance.values || {},
    updatedAt: Date.now(),
  }
  try {
    return await apiJson('/api/instances', {
      method: 'POST',
      body: JSON.stringify(record),
    })
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('saveInstance', e)
    await dbPut('instances', record)
    return record
  }
}

export async function deleteInstance(id) {
  try {
    await apiJson(`/api/instances/${encodeURIComponent(id)}`, { method: 'DELETE' })
  } catch (e) {
    if (e.message !== 'API_UNAVAILABLE') console.error('deleteInstance', e)
    await dbDelete('instances', id)
  }
}

export function exportJSON(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
