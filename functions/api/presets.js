function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare(
      'SELECT id, name, doc, created_at, updated_at FROM presets ORDER BY updated_at DESC',
    ).all()
    const items = (results || []).map((r) => {
      const parsed = JSON.parse(r.doc || '{}')
      return {
        ...parsed,
        id: r.id,
        name: r.name,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }
    })
    return json(items)
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500)
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json()
    const id = String(body.id || '').trim()
    if (!id) return json({ error: 'Missing id' }, 400)
    const name = String(body.name || 'Sans nom')
    const now = Date.now()
    const createdAt = Number(body.createdAt) || now
    const updatedAt = now
    const { id: _i, name: _n, createdAt: _c, updatedAt: _u, ...rest } = body
    const doc = JSON.stringify(rest)

    await env.DB.prepare(
      `INSERT INTO presets (id, name, doc, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         doc = excluded.doc,
         updated_at = excluded.updated_at`,
    )
      .bind(id, name, doc, createdAt, updatedAt)
      .run()

    return json({ ...rest, id, name, createdAt, updatedAt })
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500)
  }
}
