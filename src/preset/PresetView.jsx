import { useEffect, useMemo, useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import Canvas from './components/Canvas.jsx'
import DesignSidebar from './components/DesignSidebar.jsx'
import FillSidebar from './components/FillSidebar.jsx'
import Library from './components/Library.jsx'
import { pageSize, DEFAULT_BG } from './lib/constants.js'
import { reflowOverflowIfNeeded } from './lib/overflowSplit.js'
import { canvasToExport, triggerBlobDownload } from '../utils/convert.js'
import './preset.css'
import {
  clonePageWithFreshIds,
  deleteInstance,
  deletePreset,
  exportJSON,
  getPreset,
  listInstances,
  listPresets,
  normalizePages,
  saveInstance,
  savePreset,
  uid,
} from './lib/presets.js'
import { useUi } from '../components/ToastContext.jsx'

function emptyPage(background = DEFAULT_BG) {
  return {
    id: `p-${uid()}`,
    background,
    elements: [],
  }
}

function emptyDoc() {
  const first = emptyPage(DEFAULT_BG)
  return {
    id: uid(),
    name: 'Nouveau preset',
    background: first.background,
    elements: first.elements,
    pages: [first],
    createdAt: Date.now(),
  }
}

const DEFAULT_ZOOM = 0.65
const MIN_ZOOM = 0.4
const MAX_ZOOM = 2
const ZOOM_STEP = 0.15

function clampZoom(z) {
  return Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z)) * 100) / 100
}

export default function PresetView() {
  const { toast, confirm: askConfirm } = useUi()
  // 'library' | 'design' | 'fill'
  const [view, setView] = useState('library')
  const [doc, setDoc] = useState(() => emptyDoc())
  const [pageIndex, setPageIndex] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [values, setValues] = useState({})
  const [dirty, setDirty] = useState(false)
  const [presets, setPresets] = useState([])
  const [instances, setInstances] = useState([])
  const [instanceName, setInstanceName] = useState('')
  const [currentInstanceId, setCurrentInstanceId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const canvasRefs = useRef([])
  const pageWrapRefs = useRef([])
  const stageRef = useRef(null)

  const refreshLists = async () => {
    const [p, i] = await Promise.all([listPresets(), listInstances()])
    setPresets(p)
    setInstances(i)
  }

  useEffect(() => {
    if (view === 'library') refreshLists()
  }, [view])

  useEffect(() => {
    if (view !== 'fill') return
    const stage = stageRef.current
    if (!stage) return
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const delta = e.deltaY < 0 ? 0.1 : -0.1
      setZoom((z) => clampZoom(z + delta))
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [view])

  const pages = useMemo(() => normalizePages(doc, DEFAULT_BG), [doc])
  const safePageIndex = Math.min(pageIndex, Math.max(0, pages.length - 1))
  const currentPage = pages[safePageIndex] || pages[0]

  const currentPageDoc = useMemo(
    () => ({
      ...doc,
      background: currentPage.background,
      elements: currentPage.elements,
    }),
    [doc, currentPage],
  )

  const setCurrentPageDoc = (nextPageDoc) => {
    const nextPages = pages.map((p, idx) =>
      idx === safePageIndex
        ? {
            ...p,
            background: nextPageDoc.background,
            elements: nextPageDoc.elements,
          }
        : p,
    )
    setDoc({
      ...nextPageDoc,
      pages: nextPages,
      background: nextPages[0]?.background ?? null,
      elements: nextPages[0]?.elements || [],
    })
    setDirty(true)
  }

  const patchElementOnPage = (targetPageIdx, id, patch) => {
    const nextPages = pages.map((p, idx) =>
      idx === targetPageIdx
        ? {
            ...p,
            elements: p.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)),
          }
        : p,
    )
    setDoc({
      ...doc,
      pages: nextPages,
      background: nextPages[0]?.background ?? null,
      elements: nextPages[0]?.elements || [],
    })
    setDirty(true)
  }

  const addElementOnPage = (targetPageIdx, partial) => {
    const el = { id: uid(), ...partial }
    const nextPages = pages.map((p, idx) =>
      idx === targetPageIdx ? { ...p, elements: [...p.elements, el] } : p,
    )
    setDoc({
      ...doc,
      pages: nextPages,
      background: nextPages[0]?.background ?? null,
      elements: nextPages[0]?.elements || [],
    })
    setPageIndex(targetPageIdx)
    setSelectedId(el.id)
    setDirty(true)
  }

  const jumpToPage = (idx) => {
    setPageIndex(idx)
    setSelectedId(null)
    pageWrapRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleFillValue = (elId, newVal) => {
    setDirty(true)
    const reflow = reflowOverflowIfNeeded(pages, values, elId, newVal)
    if (reflow) {
      setDoc({
        ...doc,
        pages: reflow.pages,
        background: reflow.pages[0]?.background ?? null,
        elements: reflow.pages[0]?.elements || [],
      })
      setValues(reflow.values)
      setPageIndex(reflow.lastPageIndex)
      return
    }
    setValues({ ...values, [elId]: newVal })
  }

  const hasIncidentTemplate = useMemo(() => {
    if (pages.length < 2) return false
    const p2 = pages.find((p, i) => i >= 1 && !p.continuationOf)
    if (!p2) return false
    return (p2.elements || []).some(
      (el) => el.kind === 'zone' && /incident/i.test(el.label || ''),
    )
  }, [pages])

  const handleAddPage = () => {
    // In Fill mode on an incident-based preset, "+ Nouvel incident" clones
    // the incident template (Page 2) with fresh IDs and auto-numbers it.
    if (view === 'fill' && hasIncidentTemplate) {
      const templatePage =
        pages.find((p, i) => i >= 1 && !p.continuationOf) || pages[pages.length - 1]
      const cloned = clonePageWithFreshIds(templatePage)
      delete cloned.continuationOf
      delete cloned.contZoneId
      cloned.elements = cloned.elements.map((el) => {
        const { _origH: _h, _movedFromPage: _m, ...clean } = el
        return clean
      })

      const existingIncidents = pages.filter((p, i) => i >= 1 && !p.continuationOf).length
      const nextNum = existingIncidents + 1
      const numZone = cloned.elements.find(
        (el) =>
          el.kind === 'zone' &&
          /num[ée]ro\s+d['’]incident/i.test(el.label || ''),
      )

      const nextPages = [...pages, cloned]
      const nextIdx = nextPages.length - 1
      setDoc({ ...doc, pages: nextPages })
      if (numZone) {
        setValues((cur) => ({ ...cur, [numZone.id]: `Incident n°${nextNum}` }))
      }
      setPageIndex(nextIdx)
      setSelectedId(null)
      setDirty(true)
      setTimeout(() => {
        pageWrapRefs.current[nextIdx]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 50)
      return
    }

    const np = emptyPage(currentPage.background ?? DEFAULT_BG)
    const nextPages = [...pages, np]
    const nextIdx = nextPages.length - 1
    setDoc({ ...doc, pages: nextPages })
    setPageIndex(nextIdx)
    setSelectedId(null)
    setDirty(true)
    setTimeout(() => {
      pageWrapRefs.current[nextIdx]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 50)
  }

  const handleDuplicatePageAt = (targetIdx) => {
    const source = pages[targetIdx]
    if (!source) return
    const cloned = clonePageWithFreshIds(source)
    delete cloned.continuationOf
    delete cloned.contZoneId
    const nextIdx = targetIdx + 1
    const nextPages = [
      ...pages.slice(0, nextIdx),
      cloned,
      ...pages.slice(nextIdx),
    ]
    setDoc({ ...doc, pages: nextPages })
    setPageIndex(nextIdx)
    setSelectedId(null)
    setDirty(true)
    setTimeout(() => {
      pageWrapRefs.current[nextIdx]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 50)
  }

  const handleDeletePageAt = async (targetIdx) => {
    if (pages.length <= 1) return
    const ok = await askConfirm({
      title: 'Supprimer la page',
      message: `Supprimer la page ${targetIdx + 1} ?`,
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (!ok) return
    const nextPages = pages.filter((_, idx) => idx !== targetIdx)
    setDoc({
      ...doc,
      pages: nextPages,
      background: nextPages[0]?.background ?? null,
      elements: nextPages[0]?.elements || [],
    })
    setPageIndex((cur) => {
      if (cur > targetIdx) return cur - 1
      return Math.min(cur, nextPages.length - 1)
    })
    setSelectedId(null)
    setDirty(true)
  }

  const leaveEditorTo = async (targetView) => {
    if ((view === 'design' || view === 'fill') && dirty) {
      const ok = await askConfirm({
        title: 'Modifications non enregistrées',
        message: 'Vous avez des modifications non enregistrées. Quitter sans enregistrer ?',
        confirmLabel: 'Quitter',
        danger: true,
      })
      if (!ok) return
    }
    setDirty(false)
    setView(targetView)
  }

  const openNewPreset = () => {
    setDoc(emptyDoc())
    setPageIndex(0)
    setSelectedId(null)
    setDirty(false)
    setView('design')
  }

  const openPresetForEdit = async (id) => {
    setBusy(true)
    const p = await getPreset(id)
    setBusy(false)
    if (!p) return
    const cloned = structuredClone(p)
    cloned.pages = normalizePages(cloned, DEFAULT_BG)
    setDoc(cloned)
    setPageIndex(0)
    setSelectedId(null)
    setDirty(false)
    setView('design')
  }

  const openPresetForFill = async (id) => {
    setBusy(true)
    const p = await getPreset(id)
    setBusy(false)
    if (!p) return
    const cloned = structuredClone(p)
    cloned.pages = normalizePages(cloned, DEFAULT_BG)
    setDoc(cloned)
    setPageIndex(0)
    const initialValues = {}
    if (cloned.pages.length >= 2) {
      const p2 = cloned.pages[1]
      const firstIncidentNum = (p2.elements || []).find(
        (el) =>
          el.kind === 'zone' &&
          /num[ée]ro\s+d['’]incident/i.test(el.label || ''),
      )
      if (firstIncidentNum) {
        initialValues[firstIncidentNum.id] = 'Incident n°1'
      }
    }
    setValues(initialValues)
    setInstanceName('')
    setCurrentInstanceId(null)
    setZoom(DEFAULT_ZOOM)
    setDirty(false)
    setView('fill')
  }

  const openInstance = async (id) => {
    const inst = instances.find((i) => i.id === id)
    if (!inst) return
    setBusy(true)
    const p = await getPreset(inst.presetId)
    setBusy(false)
    if (!p) {
      toast.error('Preset parent introuvable.')
      return
    }
    const rawValues = { ...(inst.values || {}) }
    const savedPages = Array.isArray(rawValues.__pages__) ? rawValues.__pages__ : null
    delete rawValues.__pages__

    const cloned = structuredClone(p)
    cloned.pages =
      savedPages && savedPages.length > 0
        ? normalizePages({ pages: savedPages, background: cloned.background }, DEFAULT_BG)
        : normalizePages(cloned, DEFAULT_BG)

    setDoc(cloned)
    setPageIndex(0)
    setValues(rawValues)
    setInstanceName(inst.name || '')
    setCurrentInstanceId(inst.id)
    setZoom(DEFAULT_ZOOM)
    setDirty(false)
    setView('fill')
  }

  const handleSavePreset = async () => {
    setBusy(true)
    await savePreset({ ...doc, updatedAt: Date.now() })
    await refreshLists()
    setBusy(false)
    setDirty(false)
    toast.success(`Preset « ${doc.name} » enregistré.`)
  }

  const handleExportPreset = () => {
    exportJSON(doc, `${(doc.name || 'preset').replace(/\s+/g, '-')}.json`)
    toast.info('Preset exporté en JSON.')
  }

  const handleSaveInstance = async () => {
    const name = instanceName.trim() || `${doc.name} — ${new Date().toLocaleString('fr-FR')}`
    setBusy(true)
    const payloadValues =
      pages.length > 1 ? { ...values, __pages__: pages } : { ...values }
    const inst = await saveInstance({
      id: currentInstanceId || uid(),
      presetId: doc.id,
      presetName: doc.name,
      name,
      values: payloadValues,
      updatedAt: Date.now(),
    })
    setCurrentInstanceId(inst.id)
    await refreshLists()
    setBusy(false)
    setDirty(false)
    toast.success(`Instance « ${name} » enregistrée.`)
  }

  useEffect(() => {
    if (view !== 'design' && view !== 'fill') return
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (view === 'design') handleSavePreset()
        else handleSaveInstance()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const waitForPaint = () =>
    new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

  const buildExportFiles = async (formatId = 'pdf') => {
    if (document.fonts?.ready) {
      await document.fonts.ready
    }
    setExporting(true)
    await waitForPaint()
    try {
      const [pageW, pageH] = pageSize(doc.orientation)
      const canvases = []

      for (let i = 0; i < pages.length; i++) {
        const node = canvasRefs.current[i]
        if (!node) continue
        const prevTransform = node.style.transform
        node.style.transform = 'scale(1)'
        try {
          const canvas = await html2canvas(node, {
            backgroundColor: null,
            scale: 2,
            useCORS: true,
            width: pageW,
            height: pageH,
            windowWidth: pageW,
            windowHeight: pageH,
          })
          canvases.push(canvas)
        } finally {
          node.style.transform = prevTransform
        }
      }

      const base = (instanceName || doc.name || 'document').replace(/\s+/g, '-')

      if (formatId === 'pdf') {
        const pdf = new jsPDF({
          orientation: doc.orientation === 'landscape' ? 'landscape' : 'portrait',
          unit: 'pt',
          format: 'a4',
        })
        const pageWpt = pdf.internal.pageSize.getWidth()
        const pageHpt = pdf.internal.pageSize.getHeight()
        canvases.forEach((canvas, idx) => {
          if (idx > 0) pdf.addPage()
          const flat = document.createElement('canvas')
          flat.width = canvas.width
          flat.height = canvas.height
          const ctx = flat.getContext('2d')
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, flat.width, flat.height)
          ctx.drawImage(canvas, 0, 0)
          pdf.addImage(
            flat.toDataURL('image/jpeg', 0.92),
            'JPEG',
            0,
            0,
            pageWpt,
            pageHpt,
          )
        })
        const blob = pdf.output('blob')
        return [{ blob, name: `${base}.pdf`, mime: 'application/pdf', size: blob.size }]
      }

      const files = []
      for (let i = 0; i < canvases.length; i++) {
        const { blob, mime, ext } = await canvasToExport(
          canvases[i],
          formatId,
          doc.orientation,
        )
        const name =
          canvases.length > 1 ? `${base}-p${i + 1}.${ext}` : `${base}.${ext}`
        files.push({ blob, name, mime, size: blob.size })
      }
      return files
    } finally {
      setExporting(false)
    }
  }

  const handleDownload = async (formatId = 'pdf') => {
    if (!canvasRefs.current[0]) return
    setBusy(true)
    try {
      const files = await buildExportFiles(formatId)
      for (let i = 0; i < files.length; i++) {
        triggerBlobDownload(files[i].blob, files[i].name)
        if (i < files.length - 1) {
          await new Promise((r) => setTimeout(r, 250))
        }
      }
      toast.success(
        files.length > 1
          ? `${files.length} fichiers téléchargés.`
          : `Téléchargé : ${files[0]?.name || 'document'}`,
      )
    } catch (e) {
      console.error('handleDownload', e)
      toast.error('Impossible de générer le téléchargement.')
    } finally {
      setBusy(false)
    }
  }

  const handleDeletePreset = async (id) => {
    const ok = await askConfirm({
      title: 'Supprimer le preset',
      message: 'Supprimer définitivement ce preset ?',
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    await deletePreset(id)
    await refreshLists()
    setBusy(false)
    toast.info('Preset supprimé.')
  }

  const handleDeleteInstance = async (id) => {
    const ok = await askConfirm({
      title: "Supprimer l'instance",
      message: 'Supprimer cette instance enregistrée ?',
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    await deleteInstance(id)
    await refreshLists()
    setBusy(false)
    toast.info('Instance supprimée.')
  }

  const isEditingOrFilling = view === 'design' || view === 'fill'

  return (
    <div
      className="preset-root"
      style={{ '--p-page-h': `${pageSize(doc.orientation)[1]}px` }}
    >
      <div className="preset-subnav">
        {isEditingOrFilling ? (
          <button
            type="button"
            className="sub-tab"
            onClick={() => leaveEditorTo('library')}
          >
            ← Retour
          </button>
        ) : null}
        <button
          type="button"
          className={`sub-tab ${view === 'library' ? 'active' : ''}`}
          onClick={() => leaveEditorTo('library')}
        >
          Bibliothèque
        </button>
        {isEditingOrFilling ? (
          <span className="sub-crumb">
            {view === 'design' ? 'Édition' : 'Remplissage'} · {doc.name}
          </span>
        ) : null}
        {isEditingOrFilling && dirty ? (
          <span className="dirty-badge" title="Appuyez sur Ctrl+S pour enregistrer">
            • Non enregistré
          </span>
        ) : null}
        {busy ? <span className="busy">Traitement…</span> : null}
        {view === 'fill' ? (
          <div className="zoom-controls" title="Zoom (Ctrl + molette sur le document)">
            <button
              type="button"
              className="zoom-btn"
              onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Dézoomer"
            >
              −
            </button>
            <input
              type="range"
              className="zoom-slider"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(clampZoom(Number(e.target.value)))}
              aria-label="Niveau de zoom"
            />
            <button
              type="button"
              className="zoom-btn"
              onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoomer"
            >
              +
            </button>
            <button
              type="button"
              className="zoom-reset"
              onClick={() => setZoom(DEFAULT_ZOOM)}
              title={`Réinitialiser le zoom (${Math.round(DEFAULT_ZOOM * 100)}%)`}
            >
              {Math.round(zoom * 100)}%
            </button>
          </div>
        ) : null}
      </div>

      {view === 'library' ? (
        <Library
          title="Modèles de l'Ordre"
          newLabel="+ Nouveau preset"
          presets={presets}
          instances={instances}
          onNew={openNewPreset}
          onOpenPreset={openPresetForEdit}
          onFillPreset={openPresetForFill}
          onDeletePreset={handleDeletePreset}
          onOpenInstance={openInstance}
          onDeleteInstance={handleDeleteInstance}
        />
      ) : (
        <>
          <div className="page-bar">
            <div className="page-tabs">
              {pages.map((p, idx) => (
                <div
                  key={p.id || idx}
                  className={`page-tab-group ${idx === safePageIndex ? 'active' : ''}`}
                >
                  <button
                    type="button"
                    className={`page-tab ${idx === safePageIndex ? 'active' : ''}`}
                    onClick={() => jumpToPage(idx)}
                  >
                    Page {idx + 1}
                  </button>
                  {pages.length > 1 ? (
                    <button
                      type="button"
                      className="page-tab-del"
                      title={`Supprimer la page ${idx + 1}`}
                      aria-label={`Supprimer la page ${idx + 1}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeletePageAt(idx)
                      }}
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="page-actions">
              <button type="button" className="page-btn primary" onClick={handleAddPage}>
                {view === 'fill' && hasIncidentTemplate
                  ? '+ Nouvel incident'
                  : '+ Page vierge'}
              </button>
            </div>
          </div>

          <div className="editor">
            <div className="stage-area" ref={stageRef}>
              <div className="pages-stack">
                {pages.map((p, idx) => {
                  const pageDoc = {
                    ...doc,
                    background: p.background,
                    elements: p.elements,
                  }
                  const isActive = idx === safePageIndex
                  return (
                    <div
                      key={p.id || idx}
                      ref={(el) => {
                        pageWrapRefs.current[idx] = el
                      }}
                      className={`page-slot ${isActive ? 'is-active' : ''}`}
                      onMouseDown={() => {
                        if (pageIndex !== idx) {
                          setPageIndex(idx)
                          setSelectedId(null)
                        }
                      }}
                    >
                      <div className="page-slot-head">
                        <span className="page-slot-label">
                          Page {idx + 1} / {pages.length}
                          {p.continuationOf ? ' (suite)' : ''}
                        </span>
                        <div className="page-slot-actions">
                          <button
                            type="button"
                            className="page-mini-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDuplicatePageAt(idx)
                            }}
                            title="Dupliquer cette page"
                          >
                            Dupliquer
                          </button>
                          {pages.length > 1 ? (
                            <button
                              type="button"
                              className="page-mini-btn danger"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeletePageAt(idx)
                              }}
                              title="Supprimer cette page"
                            >
                              Supprimer
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <Canvas
                        doc={pageDoc}
                        mode={exporting ? 'export' : view === 'design' ? 'design' : 'fill'}
                        values={values}
                        selectedId={isActive ? selectedId : null}
                        onSelect={(elId) => {
                          setPageIndex(idx)
                          setSelectedId(elId)
                        }}
                        onChange={(elId, patch) => patchElementOnPage(idx, elId, patch)}
                        onFillChange={handleFillValue}
                        onAddElement={(partial) => addElementOnPage(idx, partial)}
                        canvasRef={(el) => {
                          canvasRefs.current[idx] = el
                        }}
                        scale={exporting ? 1 : view === 'fill' ? zoom : DEFAULT_ZOOM}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
            {view === 'design' ? (
              <DesignSidebar
                doc={currentPageDoc}
                setDoc={setCurrentPageDoc}
                selectedId={selectedId}
                setSelectedId={setSelectedId}
                onSavePreset={handleSavePreset}
                onExportPreset={handleExportPreset}
              />
            ) : (
              <FillSidebar
                doc={currentPageDoc}
                pageIndex={safePageIndex}
                pageCount={pages.length}
                values={values}
                onFill={handleFillValue}
                onSaveInstance={handleSaveInstance}
                onDownload={handleDownload}
                instanceName={instanceName}
                setInstanceName={setInstanceName}
              />
            )}
          </div>
        </>
      )}
    </div>
  )
}
