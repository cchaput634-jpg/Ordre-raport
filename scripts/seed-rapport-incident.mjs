// Seed script: builds the 2-page "Rapport d'incident" preset for l'Ordre
// and inserts/updates it in Cloudflare D1 (ordre-rapport-db).
// Run with: node scripts/seed-rapport-incident.mjs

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
const id = (prefix) => `${prefix}-rapinc-${(seq++).toString(36)}`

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
  const COL_GAP = 22
  const COL_W = Math.floor((INNER_W - COL_GAP) / 2)

  // Page 1 : Identification, contexte, personnes impliquées & lois enfreintes
  const page1Elements = [
    image({
      src: ORDRE_SEAL,
      x: 350,
      y: 24,
      w: 94,
      h: 103,
      opacity: 0.98,
    }),
    text({
      text: "L'ORDRE",
      x: M,
      y: 42,
      w: 245,
      h: 34,
      font: 'cinzel',
      fontSize: 22,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    text({
      text: "Service d'Intervention",
      x: M,
      y: 76,
      w: 245,
      h: 28,
      font: 'cinzel',
      fontSize: 14,
      bold: true,
      color: INK_SOFT,
      align: 'center',
    }),
    zone({
      label: 'N° de rapport / Référence (optionnel)',
      x: 474,
      y: 64,
      w: 246,
      h: 34,
      font: 'cormorant',
      fontSize: 16,
      color: INK_SOFT,
      align: 'right',
    }),

    text({
      text: "RAPPORT D'INCIDENT",
      x: M,
      y: 142,
      w: INNER_W,
      h: 44,
      font: 'cinzel',
      fontSize: 28,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    zone({
      label: "Objet / Nature de l'incident",
      x: M + 20,
      y: 186,
      w: INNER_W - 40,
      h: 38,
      font: 'cinzel',
      fontSize: 18,
      align: 'center',
    }),
    sep({ y: 228, w: 460 }),

    text({
      text: 'Agent(s) intervenant(s) (nom, grade) :',
      x: M,
      y: 274,
      w: INNER_W,
      h: 26,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Agent(s) intervenant(s)',
      x: M,
      y: 300,
      w: INNER_W,
      h: 50,
      font: 'eb-garamond',
      fontSize: 16,
    }),

    // Deux colonnes : Date/heure/lieu + Origine
    text({
      text: 'Date, heure et lieu des faits :',
      x: M,
      y: 362,
      w: COL_W,
      h: 26,
      font: 'eb-garamond',
      fontSize: 16.5,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Date, heure et lieu des faits',
      x: M,
      y: 388,
      w: COL_W,
      h: 58,
      font: 'eb-garamond',
      fontSize: 15.5,
    }),

    text({
      text: "Origine de l'intervention :",
      x: M + COL_W + COL_GAP,
      y: 362,
      w: COL_W,
      h: 26,
      font: 'eb-garamond',
      fontSize: 16.5,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: "Origine de l'intervention (patrouille, alerte…)",
      x: M + COL_W + COL_GAP,
      y: 388,
      w: COL_W,
      h: 58,
      font: 'eb-garamond',
      fontSize: 15.5,
    }),

    text({
      text: 'Mis en cause / Suspect(s) (identité, attitude, coopération) :',
      x: M,
      y: 458,
      w: INNER_W,
      h: 26,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Mis en cause / Suspect(s)',
      x: M,
      y: 484,
      w: INNER_W,
      h: 86,
      font: 'eb-garamond',
      fontSize: 16,
    }),

    text({
      text: 'Victime(s) et Témoin(s) présents :',
      x: M,
      y: 584,
      w: INNER_W,
      h: 26,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Victime(s) et Témoin(s)',
      x: M,
      y: 610,
      w: INNER_W,
      h: 86,
      font: 'eb-garamond',
      fontSize: 16,
    }),

    sep({ y: 710, w: 360 }),

    text({
      text: 'Lois enfreintes / Infractions constatées :',
      x: M,
      y: 748,
      w: INNER_W,
      h: 28,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Lois enfreintes / Infractions constatées',
      x: M,
      y: 776,
      w: INNER_W,
      h: 274,
      font: 'eb-garamond',
      fontSize: 15,
    }),
  ]

  // Page 2 : Compte rendu chronologique (auto-paginé si long), mesures & signature
  const page2Elements = [
    image({
      src: ORDRE_SEAL,
      x: 356,
      y: 24,
      w: 82,
      h: 90,
      opacity: 0.98,
    }),
    text({
      text: "COMPTE RENDU D'INTERVENTION",
      x: M,
      y: 124,
      w: INNER_W,
      h: 34,
      font: 'cinzel',
      fontSize: 21,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    sep({ y: 162, w: 380 }),

    text({
      text: 'Déroulement chronologique des faits constatés :',
      x: M,
      y: 204,
      w: INNER_W,
      h: 26,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    // h = 416 (>= 350) -> déclenche l'auto-pagination (reflowOverflowIfNeeded)
    // et déplace les mesures + bloc signature en bas de la dernière page.
    zone({
      label: 'Faits constatés (récit chronologique)',
      x: M,
      y: 234,
      w: INNER_W,
      h: 416,
      font: 'eb-garamond',
      fontSize: 16,
    }),

    text({
      text: 'Mesures prises & suites données (avertissement, amende, arrestation, saisie…) :',
      x: M,
      y: 666,
      w: INNER_W,
      h: 26,
      font: 'eb-garamond',
      fontSize: 16.5,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Mesures prises & suites données',
      x: M,
      y: 694,
      w: INNER_W,
      h: 112,
      font: 'eb-garamond',
      fontSize: 15.5,
    }),

    sep({ y: 816, w: 340 }),

    // Bloc Transmission + Lieu & date (gauche)
    text({
      text: 'Transmis à :',
      x: M,
      y: 856,
      w: 310,
      h: 24,
      font: 'eb-garamond',
      fontSize: 15.5,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Destinataire (hiérarchie / Procureur)',
      x: M,
      y: 880,
      w: 310,
      h: 38,
      font: 'eb-garamond',
      fontSize: 15.5,
    }),
    text({
      text: 'Fait à (lieu et date du document) :',
      x: M,
      y: 930,
      w: 310,
      h: 24,
      font: 'eb-garamond',
      fontSize: 15.5,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Lieu et date du document',
      x: M,
      y: 954,
      w: 310,
      h: 54,
      font: 'cormorant',
      fontSize: 16.5,
      color: INK_SOFT,
    }),

    // Bloc Signature de l'agent rédacteur (droite)
    text({
      text: "Signature de l'agent rédacteur",
      x: 424,
      y: 856,
      w: 296,
      h: 24,
      font: 'cinzel',
      fontSize: 13,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    zone({
      label: "Signature de l'agent (manuscrite)",
      x: 424,
      y: 882,
      w: 296,
      h: 64,
      font: 'belle-aurore',
      fontSize: 36,
      color: INK,
      align: 'center',
    }),
    text({
      text: '────────────────────────',
      x: 424,
      y: 946,
      w: 296,
      h: 16,
      fontSize: 14,
      align: 'center',
      color: INK_SOFT,
    }),
    zone({
      label: 'Nom imprimé et grade',
      x: 424,
      y: 964,
      w: 296,
      h: 48,
      font: 'cinzel',
      fontSize: 11.5,
      bold: true,
      align: 'center',
    }),
  ]

  const pages = [
    { id: 'p-context', background: DEFAULT_BG, elements: page1Elements },
    { id: 'p-report', background: DEFAULT_BG, elements: page2Elements },
  ]

  return {
    orientation: 'portrait',
    background: DEFAULT_BG,
    elements: page1Elements,
    pages,
  }
}

const presetId = 'preset-rapport-incident-ordre'
const presetName = "Rapport d'incident"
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

const tmpFile = join(process.cwd(), '.tmp-seed-rapport-incident.sql')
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
