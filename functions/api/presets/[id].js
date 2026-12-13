function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export async function onRequestGet({ params, env }) {
  try {
    const id = String(params.id || '')
    const row = await env.DB.prepare(
      'SELECT id, name, doc, created_at, updated_at FROM presets WHERE id = ?1',
    )
      .bind(id)
      .first()
    if (!row) return json({ error: 'Not found' }, 404)
    const parsed = JSON.parse(row.doc || '{}')
    return json({
      ...parsed,
      id: row.id,
      name: row.name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500)
  }
}

export async function onRequestDelete({ params, env }) {
  try {
    const id = String(params.id || '')
    await env.DB.prepare('DELETE FROM presets WHERE id = ?1').bind(id).run()
    return json({ ok: true })
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500)
  }
}
