function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare(
      'SELECT id, preset_id, preset_name, name, payload, updated_at FROM instances ORDER BY updated_at DESC',
    ).all()
    const items = (results || []).map((r) => ({
      id: r.id,
      presetId: r.preset_id,
      presetName: r.preset_name,
      name: r.name,
      values: JSON.parse(r.payload || '{}'),
      updatedAt: r.updated_at,
    }))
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
    const presetId = String(body.presetId || '')
    const presetName = String(body.presetName || '')
    const name = String(body.name || 'Sans nom')
    const payload = JSON.stringify(body.values || {})
    const updatedAt = Date.now()

    await env.DB.prepare(
      `INSERT INTO instances (id, preset_id, preset_name, name, payload, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(id) DO UPDATE SET
         preset_id = excluded.preset_id,
         preset_name = excluded.preset_name,
         name = excluded.name,
         payload = excluded.payload,
         updated_at = excluded.updated_at`,
    )
      .bind(id, presetId, presetName, name, payload, updatedAt)
      .run()

    return json({
      id,
      presetId,
      presetName,
      name,
      values: body.values || {},
      updatedAt,
    })
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500)
  }
}
