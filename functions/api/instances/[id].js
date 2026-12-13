function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export async function onRequestDelete({ params, env }) {
  try {
    const id = String(params.id || '')
    await env.DB.prepare('DELETE FROM instances WHERE id = ?1').bind(id).run()
    return json({ ok: true })
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500)
  }
}
