function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare(
      'SELECT id, name, category, src, created_at FROM assets ORDER BY created_at DESC',
    ).all()
    const items = (results || []).map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category || 'autre',
      src: r.src,
      builtin: false,
      createdAt: r.created_at,
    }))
    return json(items)
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500)
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json()
    const id = String(body.id || `user-${Math.random().toString(36).slice(2, 10)}`)
    const name = String(body.name || 'Asset')
    const category = String(body.category || 'autre')
    const src = String(body.src || '')
    const createdAt = Date.now()
    if (!src) return json({ error: 'Missing src' }, 400)

    await env.DB.prepare(
      `INSERT INTO assets (id, name, category, src, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         category = excluded.category,
         src = excluded.src`,
    )
      .bind(id, name, category, src, createdAt)
      .run()

    return json({ id, name, category, src, builtin: false, createdAt })
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500)
  }
}
