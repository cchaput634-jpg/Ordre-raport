import { useMemo, useState } from 'react'
import { FONTS } from '../lib/constants.js'
import { SECTIONS } from '../../data/articles.js'
import { expandQuery } from '../../data/synonyms.js'
import { normalize } from '../../utils/normalize.js'
import {
  SIGNATURE_FONTS,
  EXTRA_SIGNATURE_FONTS,
  ALL_SIGNATURE_FONTS,
  valueText,
  valueFont,
  isImageValue,
  valueImage,
} from '../lib/presets.js'
import { EXPORT_FORMATS, formatMeta } from '../../utils/convert.js'

const ALL_ARTICLES = SECTIONS.flatMap((sec) =>
  sec.articles.map((a) => ({
    ...a,
    sectionTitle: sec.title,
    searchKey: normalize(`${a.code} ${a.titre} ${a.description || ''} ${sec.title}`),
  })),
)

function ChargesPicker({ text, onToggle }) {
  const [open, setOpen] = useState(true)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const trimmed = query.trim()
    if (!trimmed) return ALL_ARTICLES
    const terms = expandQuery(trimmed)
    return ALL_ARTICLES.filter((a) => {
      for (const t of terms) {
        if (t && a.searchKey.includes(t)) return true
      }
      return false
    })
  }, [query])

  return (
    <div className="charges-picker-wrap">
      <button
        type="button"
        className="link"
        onClick={() => setOpen((v) => !v)}
      >
        {open
          ? 'Masquer le Code pénal'
          : `+ Piocher dans le Code pénal (${ALL_ARTICLES.length} articles)`}
      </button>
      {open ? (
        <div className="charges-picker-box">
          <input
            type="text"
            className="charges-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher par code (L02, B05…) ou mot-clé / synonyme…"
          />
          <div className="charges-list">
            {filtered.length === 0 ? (
              <div className="charges-empty">Aucun article trouvé.</div>
            ) : (
              filtered.map((a) => {
                const amendeStr =
                  a.amende != null ? ` (${a.amende.toLocaleString('fr-FR')} £)` : ''
                const line = `- ${a.code} : ${a.titre}${amendeStr}`
                const already = new RegExp(`(^|\\n)\\s*-\\s*${a.code}\\b`).test(text)
                return (
                  <button
                    key={a.code}
                    type="button"
                    className={`charges-item ${already ? 'on' : ''}`}
                    onClick={() => onToggle(a.code, line)}
                    title={`${a.sectionTitle} — ${a.description || ''}`}
                  >
                    <strong>{already ? '✓ ' : '+ '}{a.code}</strong> — {a.titre}
                    {a.amende != null ? (
                      <span style={{ opacity: 0.75 }}> · {a.amende.toLocaleString('fr-FR')} £</span>
                    ) : null}
                  </button>
                )
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function SignatureFontPicker({ currentFont, onPick }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <div className="font-switch">
        {SIGNATURE_FONTS.map((f) => {
          const entry = FONTS.find((x) => x.id === f)
          if (!entry) return null
          return (
            <button
              key={f}
              type="button"
              className={`font-chip ${currentFont === f ? 'on' : ''}`}
              onClick={() => onPick(f)}
              style={{ fontFamily: entry.stack }}
            >
              {entry.label}
            </button>
          )
        })}
        <button
          type="button"
          className={`font-chip font-more ${expanded ? 'on' : ''}`}
          onClick={() => setExpanded((v) => !v)}
          title="Autres polices manuscrites"
        >
          {expanded ? '×' : '+'}
        </button>
      </div>
      {expanded ? (
        <div className="font-switch font-extras">
          {EXTRA_SIGNATURE_FONTS.map((f) => {
            const entry = FONTS.find((x) => x.id === f)
            if (!entry) return null
            return (
              <button
                key={f}
                type="button"
                className={`font-chip ${currentFont === f ? 'on' : ''}`}
                onClick={() => onPick(f)}
                style={{ fontFamily: entry.stack }}
              >
                {entry.label}
              </button>
            )
          })}
        </div>
      ) : null}
    </>
  )
}

export default function FillSidebar({
  doc,
  pageIndex = 0,
  pageCount = 1,
  values,
  onFill,
  onSaveInstance,
  onDownload,
  instanceName,
  setInstanceName,
}) {
  const [exportFormat, setExportFormat] = useState('pdf')
  const zones = doc.elements.filter((e) => e.kind === 'zone' || e.kind === 'image-zone')
  const currentFormat = formatMeta(exportFormat)

  return (
    <aside className="sidebar">
      <section className="side-block">
        <h3>Preset</h3>
        <p className="subtle">
          {doc.name || '(sans nom)'}
          {pageCount > 1 ? ` · Page ${pageIndex + 1}/${pageCount}` : ''}
        </p>
      </section>

      <section className="side-block">
        <h3>Champs{pageCount > 1 ? ` (Page ${pageIndex + 1})` : ''}</h3>
        {zones.length === 0 ? (
          <p className="subtle">Ce preset ne contient aucune zone à remplir.</p>
        ) : (
          zones.map((z) => {
            if (z.kind === 'image-zone') {
              return (
                <div key={z.id} className="field">
                  <span>{z.label || 'Image'}</span>
                  <div className="col">
                    <label className="file-btn">
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (!f) return
                          const reader = new FileReader()
                          reader.onload = () => onFill(z.id, String(reader.result))
                          reader.readAsDataURL(f)
                          e.target.value = ''
                        }}
                      />
                      <span>
                        {values[z.id] ? "Changer l'image" : 'Importer une image'}
                      </span>
                    </label>
                  </div>
                  {values[z.id] ? (
                    <button
                      type="button"
                      className="link danger"
                      onClick={() => onFill(z.id, '')}
                    >
                      Retirer
                    </button>
                  ) : null}
                </div>
              )
            }

            const current = values[z.id]
            const asImage = isImageValue(current)
            const imgSrc = valueImage(current)
            const text = valueText(current)
            const currentFont = valueFont(current) || z.font
            const isSignature = ALL_SIGNATURE_FONTS.includes(z.font)
            const normLabel = normalize(z.label || '')
            const isChargesZone =
              normLabel.includes('accusation') ||
              normLabel.includes('chef') ||
              normLabel.includes('infraction') ||
              normLabel.includes('loi')

            const setText = (newText) => {
              const font = valueFont(current)
              onFill(z.id, font ? { text: newText, font } : newText)
            }

            const toggleChargeLine = (code, line) => {
              const lines = text ? text.split('\n') : []
              const idx = lines.findIndex((l) =>
                new RegExp(`^\\s*-\\s*${code}\\b`).test(l),
              )
              if (idx >= 0) {
                lines.splice(idx, 1)
                setText(lines.join('\n').trim())
              } else {
                const trimmed = text.trimEnd()
                setText(trimmed ? `${trimmed}\n${line}` : line)
              }
            }

            const setFont = (newFont) => {
              if (newFont === z.font) onFill(z.id, text)
              else onFill(z.id, { text, font: newFont })
            }

            const toggleMode = () => {
              if (asImage) {
                const font = valueFont(current)
                onFill(z.id, font ? { text, font } : text)
              } else {
                const font = valueFont(current)
                onFill(z.id, { kind: 'image', src: imgSrc, text, ...(font ? { font } : {}) })
              }
            }

            const setImageSrc = (src) => {
              const font = valueFont(current)
              onFill(z.id, { kind: 'image', src, text, ...(font ? { font } : {}) })
            }

            return (
              <div key={z.id} className="field">
                <div className="field-head">
                  <span>{z.label || 'Zone'}</span>
                  <button
                    type="button"
                    className={`mode-switch-btn ${asImage ? 'on' : ''}`}
                    onClick={toggleMode}
                    title={
                      asImage
                        ? 'Basculer cette zone en texte'
                        : 'Basculer cette zone en image importée'
                    }
                  >
                    {asImage ? 'Aa' : '🖼'}
                  </button>
                </div>
                {asImage ? (
                  <>
                    <div className="col">
                      <label className="file-btn">
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (!f) return
                            const reader = new FileReader()
                            reader.onload = () => setImageSrc(String(reader.result))
                            reader.readAsDataURL(f)
                            e.target.value = ''
                          }}
                        />
                        <span>
                          {imgSrc ? "Changer l'image" : 'Importer une image'}
                        </span>
                      </label>
                    </div>
                    {imgSrc ? (
                      <button
                        type="button"
                        className="link danger"
                        onClick={() => setImageSrc('')}
                      >
                        Retirer
                      </button>
                    ) : null}
                  </>
                ) : (
                  <>
                    <textarea
                      rows={isChargesZone ? 4 : 2}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                    />
                    {isChargesZone ? (
                      <ChargesPicker text={text} onToggle={toggleChargeLine} />
                    ) : null}
                    {isSignature ? (
                      <SignatureFontPicker currentFont={currentFont} onPick={setFont} />
                    ) : null}
                  </>
                )}
              </div>
            )
          })
        )}
      </section>

      <section className="side-block">
        <h3>Enregistrer / Télécharger</h3>
        <label className="field">
          <span>Nom du document</span>
          <input
            type="text"
            value={instanceName}
            onChange={(e) => setInstanceName(e.target.value)}
            placeholder="Ex. Rapport d'intervention"
          />
        </label>
        <div className="field">
          <span>Format d&rsquo;export</span>
          <div className="toggles">
            {EXPORT_FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`chip ${exportFormat === f.id ? 'on' : ''}`}
                style={{ flex: 1, width: 'auto', fontSize: 12 }}
                onClick={() => setExportFormat(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="col">
          <button type="button" className="btn primary" onClick={() => onDownload?.(exportFormat)}>
            Télécharger en {currentFormat.label}
            {pageCount > 1 ? ` (${pageCount} pages)` : ''}
          </button>
          <button type="button" className="btn" onClick={onSaveInstance}>
            Enregistrer l&rsquo;instance
          </button>
        </div>
      </section>
    </aside>
  )
}
