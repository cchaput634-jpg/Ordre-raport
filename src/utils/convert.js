import jsPDF from 'jspdf'

export const EXPORT_FORMATS = [
  { id: 'pdf', label: 'PDF', ext: 'pdf', mime: 'application/pdf' },
  { id: 'jpeg', label: 'JPEG', ext: 'jpg', mime: 'image/jpeg' },
  { id: 'png', label: 'PNG', ext: 'png', mime: 'image/png' },
]

export function formatMeta(formatId) {
  return EXPORT_FORMATS.find((f) => f.id === formatId) || EXPORT_FORMATS[0]
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error(`Impossible de générer le fichier (${mime})`))
      },
      mime,
      quality,
    )
  })
}

function flattenOnWhite(sourceCanvas) {
  const out = document.createElement('canvas')
  out.width = sourceCanvas.width
  out.height = sourceCanvas.height
  const ctx = out.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.drawImage(sourceCanvas, 0, 0)
  return out
}

export async function canvasToExport(canvas, formatId = 'pdf', orientation = 'portrait') {
  const meta = formatMeta(formatId)
  if (meta.id === 'pdf') {
    const flat = flattenOnWhite(canvas)
    const img = flat.toDataURL('image/jpeg', 0.92)
    const pdf = new jsPDF({
      orientation: orientation === 'landscape' ? 'landscape' : 'portrait',
      unit: 'pt',
      format: 'a4',
    })
    const pageWpt = pdf.internal.pageSize.getWidth()
    const pageHpt = pdf.internal.pageSize.getHeight()
    pdf.addImage(img, 'JPEG', 0, 0, pageWpt, pageHpt)
    const blob = pdf.output('blob')
    return { blob, mime: meta.mime, ext: meta.ext }
  }

  if (meta.id === 'jpeg') {
    const flat = flattenOnWhite(canvas)
    const blob = await canvasToBlob(flat, meta.mime, 0.92)
    return { blob, mime: meta.mime, ext: meta.ext }
  }

  const blob = await canvasToBlob(canvas, meta.mime)
  return { blob, mime: meta.mime, ext: meta.ext }
}
