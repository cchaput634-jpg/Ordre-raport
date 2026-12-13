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

export async function listAssets() {
  try {
    const rows = await dbGetAll('assets')
    const sorted = rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    return [...BUILT_IN, ...sorted]
  } catch (e) {
    console.error('listAssets', e)
    return [...BUILT_IN]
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
  await dbPut('assets', record)
  return record
}

export async function deleteUserAsset(id) {
  await dbDelete('assets', id)
}
