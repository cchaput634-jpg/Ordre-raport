// Seed script: builds the multi-page "Déposition de plainte" preset for l'Ordre
// and inserts/updates it in Cloudflare D1 (ordre-rapport-db).
// Run with: node scripts/seed-depot-plainte.mjs

import { execSync } from 'node:child_process'
import { writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

const INK = '#0e1b33'
const INK_ROYAL = '#163770'
const INK_SOFT = '#2c3d59'

const ORDRE_SEAL = '/asset-sceau-ordre.svg'
const SEPARATOR_SVG = '/asset-separateur-ordre.svg'
const DEFAULT_BG = '/bg-parchemin.jpg'

let seq = 0
const id = (prefix) => `${prefix}-plainte-${(seq++).toString(36)}`

function text(opts) {
  return {
    id: id('t'),
    kind: 'text',
    font: 'eb-garamond',
    fontSize: 16,
    color: INK,
    align: 'left',
    bold: false,
    italic: false,
    ...opts,
  }
}

function zone(opts) {
  return {
    id: id('z'),
    kind: 'zone',
    font: 'eb-garamond',
    fontSize: 16,
    color: INK,
    align: 'left',
    ...opts,
  }
}

function image(opts) {
  return {
    id: id('i'),
    kind: 'image',
    opacity: 1,
    fit: 'contain',
    ...opts,
  }
}

function sep({ y, w = 420 }) {
  const h = Math.round(w / 12.5)
  return image({
    src: SEPARATOR_SVG,
    x: Math.round((794 - w) / 2),
    y,
    w,
    h,
    opacity: 0.92,
  })
}

function buildDoc() {
  seq = 0
  const M = 74
  const INNER_W = 794 - 2 * M

  // Page 1 : En-tête, identités, lieu/date des faits, lieu/date du document & signature
  const page1Elements = [
    image({
      src: ORDRE_SEAL,
      x: 350,
      y: 26,
      w: 94,
      h: 103,
      opacity: 0.98,
    }),
    text({
      text: "L'ORDRE",
      x: M,
      y: 44,
      w: 245,
      h: 34,
      font: 'cinzel',
      fontSize: 22,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    text({
      text: 'Registre des Plaintes',
      x: M,
      y: 78,
      w: 245,
      h: 28,
      font: 'cinzel',
      fontSize: 15,
      bold: true,
      color: INK_SOFT,
      align: 'center',
    }),
    zone({
      label: 'N° de plainte / Référence (optionnel)',
      x: 474,
      y: 66,
      w: 246,
      h: 34,
      font: 'cormorant',
      fontSize: 16,
      color: INK_SOFT,
      align: 'right',
    }),

    text({
      text: 'DÉPOSITION DE PLAINTE',
      x: M,
      y: 146,
      w: INNER_W,
      h: 44,
      font: 'cinzel',
      fontSize: 28,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    zone({
      label: 'Objet de la plainte',
      x: M + 20,
      y: 192,
      w: INNER_W - 40,
      h: 40,
      font: 'cinzel',
      fontSize: 18,
      align: 'center',
    }),
    sep({ y: 238, w: 460 }),

    text({
      text: 'Nom du déposant :',
      x: M,
      y: 286,
      w: INNER_W,
      h: 28,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Nom du déposant',
      x: M,
      y: 314,
      w: INNER_W,
      h: 42,
      font: 'eb-garamond',
      fontSize: 17,
    }),

    text({
      text: "Agissant au nom et pour le compte d'une institution (si applicable) :",
      x: M,
      y: 370,
      w: INNER_W,
      h: 28,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Institution représentée (optionnel)',
      x: M,
      y: 398,
      w: INNER_W,
      h: 42,
      font: 'eb-garamond',
      fontSize: 17,
    }),

    text({
      text: 'Plainte déposée contre (personne ou institution) :',
      x: M,
      y: 454,
      w: INNER_W,
      h: 28,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Personne ou institution mise en cause',
      x: M,
      y: 482,
      w: INNER_W,
      h: 66,
      font: 'eb-garamond',
      fontSize: 17,
    }),

    text({
      text: 'Lieu et date des faits :',
      x: M,
      y: 562,
      w: INNER_W,
      h: 28,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Lieu et date des faits',
      x: M,
      y: 590,
      w: INNER_W,
      h: 52,
      font: 'eb-garamond',
      fontSize: 17,
    }),

    text({
      text: "Je soussigné(e) déclare déposer plainte pour les faits détaillés dans les fiches d'incident ci-après. Je certifie l'exactitude des éléments portés à la connaissance de l'Ordre et me tiens à la disposition des autorités compétentes afin qu'il soit donné suite à la présente plainte.",
      x: M,
      y: 660,
      w: INNER_W,
      h: 88,
      font: 'eb-garamond',
      fontSize: 15.5,
      italic: true,
      color: INK_SOFT,
    }),

    sep({ y: 760, w: 380 }),

    // Bloc Lieu & date du document (gauche)
    text({
      text: 'Fait à (lieu et date du document) :',
      x: M,
      y: 816,
      w: 310,
      h: 26,
      font: 'eb-garamond',
      fontSize: 16,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Lieu et date du document',
      x: M,
      y: 846,
      w: 310,
      h: 66,
      font: 'cormorant',
      fontSize: 17,
      color: INK_SOFT,
    }),
    image({
      src: ORDRE_SEAL,
      x: M,
      y: 944,
      w: 66,
      h: 72,
      opacity: 0.85,
    }),

    // Bloc Signature manuscrite (droite — identique à la gestion signature du Code pénal)
    text({
      text: 'Signature du déposant',
      x: 424,
      y: 816,
      w: 296,
      h: 24,
      font: 'cinzel',
      fontSize: 13,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    zone({
      label: 'Signature du déposant (manuscrite)',
      x: 424,
      y: 846,
      w: 296,
      h: 66,
      font: 'belle-aurore',
      fontSize: 36,
      color: INK,
      align: 'center',
    }),
    text({
      text: '────────────────────────',
      x: 424,
      y: 912,
      w: 296,
      h: 16,
      fontSize: 14,
      align: 'center',
      color: INK_SOFT,
    }),
    zone({
      label: 'Nom imprimé et qualité du déposant',
      x: 424,
      y: 930,
      w: 296,
      h: 48,
      font: 'cinzel',
      fontSize: 11.5,
      bold: true,
      align: 'center',
    }),
  ]

  // Page 2 : Modèle de fiche d'incident (duplicable via "+ Nouvel incident",
  // avec débordement automatique sur pages de suite + lois enfreintes en bas)
  const page2Elements = [
    image({
      src: ORDRE_SEAL,
      x: 356,
      y: 24,
      w: 82,
      h: 90,
      opacity: 0.98,
    }),
    zone({
      label: "Numéro d'incident (ex. Incident n°1)",
      x: M + 70,
      y: 120,
      w: INNER_W - 140,
      h: 38,
      font: 'cinzel',
      fontSize: 22,
      color: INK_ROYAL,
      align: 'center',
    }),
    zone({
      label: "Titre de l'incident",
      x: M + 20,
      y: 160,
      w: INNER_W - 40,
      h: 36,
      font: 'eb-garamond',
      fontSize: 18,
      align: 'center',
    }),
    sep({ y: 202, w: 380 }),

    text({
      text: "Description de l'incident :",
      x: M,
      y: 244,
      w: INNER_W,
      h: 26,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    // h = 416 (>= 350) -> déclenche l'auto-pagination (reflowOverflowIfNeeded)
    // et déplace le bloc "Lois enfreintes" en bas de la dernière page de l'incident.
    zone({
      label: "Description de l'incident",
      x: M,
      y: 274,
      w: INNER_W,
      h: 416,
      font: 'eb-garamond',
      fontSize: 16,
    }),

    sep({ y: 704, w: 320 }),

    text({
      text: 'Lois enfreintes :',
      x: M,
      y: 742,
      w: INNER_W,
      h: 28,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Lois enfreintes',
      x: M,
      y: 774,
      w: INNER_W,
      h: 276,
      font: 'eb-garamond',
      fontSize: 15,
    }),
  ]

  const pages = [
    { id: 'p-cover', background: DEFAULT_BG, elements: page1Elements },
    { id: 'p-incident-1', background: DEFAULT_BG, elements: page2Elements },
  ]

  return {
    orientation: 'portrait',
    background: DEFAULT_BG,
    elements: page1Elements,
    pages,
  }
}

const presetId = 'preset-deposition-plainte-ordre'
const presetName = 'Déposition de plainte'
const doc = buildDoc()
const now = Date.now()
const docJson = JSON.stringify(doc).replace(/'/g, "''")
const safeName = presetName.replace(/'/g, "''")

const sql = `INSERT INTO presets (id, name, doc, created_at, updated_at)
VALUES ('${presetId}', '${safeName}', '${docJson}', ${now}, ${now})
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  doc = excluded.doc,
  updated_at = excluded.updated_at;
`

const tmpFile = join(process.cwd(), '.tmp-seed-plainte.sql')
writeFileSync(tmpFile, sql, 'utf8')
try {
  execSync(`npx --yes wrangler d1 execute ordre-rapport-db --remote --file="${tmpFile}"`, {
    stdio: 'inherit',
  })
  console.log(`Seeded "${presetName}" (${presetId}) into D1 ordre-rapport-db.`)
} finally {
  try {
    unlinkSync(tmpFile)
  } catch {
    /* ignore */
  }
}
