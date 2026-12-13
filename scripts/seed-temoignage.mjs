// Seed script: builds the "Recueil de témoignage" preset for l'Ordre
// (1-page layout with automatic overflow pagination for long testimonies
// and dual signature block: witness + Ordre agent) and upserts it into
// Cloudflare D1 (ordre-rapport-db).
// Run with: node scripts/seed-temoignage.mjs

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
const id = (prefix) => `${prefix}-tem-${(seq++).toString(36)}`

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

function sep({ y, w = 440 }) {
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

  const elements = [
    image({
      src: ORDRE_SEAL,
      x: 353,
      y: 20,
      w: 88,
      h: 96,
      opacity: 0.98,
    }),
    text({
      text: "L'ORDRE",
      x: M,
      y: 36,
      w: 245,
      h: 32,
      font: 'cinzel',
      fontSize: 21,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    text({
      text: 'Recueil des Auditions',
      x: M,
      y: 68,
      w: 245,
      h: 26,
      font: 'cinzel',
      fontSize: 14,
      bold: true,
      color: INK_SOFT,
      align: 'center',
    }),
    zone({
      label: 'N° de dossier / Référence (optionnel)',
      x: 474,
      y: 56,
      w: 246,
      h: 34,
      font: 'cormorant',
      fontSize: 16,
      color: INK_SOFT,
      align: 'right',
    }),

    text({
      text: 'RECUEIL DE TÉMOIGNAGE',
      x: M,
      y: 126,
      w: INNER_W,
      h: 40,
      font: 'cinzel',
      fontSize: 26,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    zone({
      label: 'Affaire concernée',
      x: M + 20,
      y: 166,
      w: INNER_W - 40,
      h: 34,
      font: 'cinzel',
      fontSize: 17,
      align: 'center',
    }),
    sep({ y: 202, w: 440 }),

    // Ligne 1 : Témoin + Agent recueillant le témoignage
    text({
      text: 'Nom et qualité du témoin :',
      x: M,
      y: 244,
      w: COL_W,
      h: 24,
      font: 'eb-garamond',
      fontSize: 16,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Nom et qualité du témoin',
      x: M,
      y: 268,
      w: COL_W,
      h: 40,
      font: 'eb-garamond',
      fontSize: 15.5,
    }),

    text({
      text: "Recueilli par (agent de l'Ordre) :",
      x: M + COL_W + COL_GAP,
      y: 244,
      w: COL_W,
      h: 24,
      font: 'eb-garamond',
      fontSize: 16,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: "Agent de l'Ordre (nom, grade)",
      x: M + COL_W + COL_GAP,
      y: 268,
      w: COL_W,
      h: 40,
      font: 'eb-garamond',
      fontSize: 15.5,
    }),

    // Ligne 2 : Lien avec les parties + Lieu & date des faits
    text({
      text: 'Lien avec les personnes impliquées :',
      x: M,
      y: 318,
      w: COL_W,
      h: 24,
      font: 'eb-garamond',
      fontSize: 16,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Lien avec les parties (aucun, collègue, proche…)',
      x: M,
      y: 342,
      w: COL_W,
      h: 38,
      font: 'eb-garamond',
      fontSize: 15.5,
    }),

    text({
      text: 'Lieu et date des faits observés :',
      x: M + COL_W + COL_GAP,
      y: 318,
      w: COL_W,
      h: 24,
      font: 'eb-garamond',
      fontSize: 16,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Lieu et date des faits observés',
      x: M + COL_W + COL_GAP,
      y: 342,
      w: COL_W,
      h: 38,
      font: 'eb-garamond',
      fontSize: 15.5,
    }),

    // Corps du témoignage (h = 380 >= 350 -> auto-pagination + déplacement footer)
    text({
      text: 'Déclaration du témoin :',
      x: M,
      y: 392,
      w: INNER_W,
      h: 24,
      font: 'eb-garamond',
      fontSize: 17,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Déclaration du témoin',
      x: M,
      y: 418,
      w: INNER_W,
      h: 380,
      font: 'eb-garamond',
      fontSize: 16,
    }),

    // Footer (déplacé automatiquement en bas de la dernière page si le récit déborde)
    text({
      text: "Je certifie sur l'honneur que la présente déclaration est sincère et conforme aux faits dont j'ai été personnellement témoin, sachant qu'elle pourra être transmise aux autorités compétentes.",
      x: M,
      y: 808,
      w: INNER_W,
      h: 52,
      font: 'eb-garamond',
      fontSize: 14.5,
      italic: true,
      color: INK_SOFT,
    }),

    text({
      text: 'Fait à (lieu et date du document) :',
      x: M,
      y: 868,
      w: 250,
      h: 26,
      font: 'eb-garamond',
      fontSize: 15.5,
      bold: true,
      color: INK_ROYAL,
    }),
    zone({
      label: 'Lieu et date du document',
      x: M + 252,
      y: 864,
      w: INNER_W - 252,
      h: 32,
      font: 'cormorant',
      fontSize: 16.5,
      color: INK_SOFT,
    }),

    // Double signature : Témoin (gauche) + Agent de l'Ordre (droite)
    text({
      text: 'Signature du témoin',
      x: M,
      y: 910,
      w: 296,
      h: 22,
      font: 'cinzel',
      fontSize: 12.5,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    zone({
      label: 'Signature du témoin (manuscrite)',
      x: M,
      y: 934,
      w: 296,
      h: 60,
      font: 'belle-aurore',
      fontSize: 34,
      color: INK,
      align: 'center',
    }),
    text({
      text: '──────────────────────',
      x: M,
      y: 994,
      w: 296,
      h: 16,
      fontSize: 14,
      align: 'center',
      color: INK_SOFT,
    }),
    zone({
      label: 'Nom imprimé du témoin',
      x: M,
      y: 1010,
      w: 296,
      h: 38,
      font: 'cinzel',
      fontSize: 11,
      bold: true,
      align: 'center',
    }),

    text({
      text: "Signature de l'agent de l'Ordre",
      x: 424,
      y: 910,
      w: 296,
      h: 22,
      font: 'cinzel',
      fontSize: 12.5,
      bold: true,
      color: INK_ROYAL,
      align: 'center',
    }),
    zone({
      label: "Signature de l'agent (manuscrite)",
      x: 424,
      y: 934,
      w: 296,
      h: 60,
      font: 'allura',
      fontSize: 34,
      color: INK,
      align: 'center',
    }),
    text({
      text: '──────────────────────',
      x: 424,
      y: 994,
      w: 296,
      h: 16,
      fontSize: 14,
      align: 'center',
      color: INK_SOFT,
    }),
    zone({
      label: "Nom imprimé et grade de l'agent",
      x: 424,
      y: 1010,
      w: 296,
      h: 38,
      font: 'cinzel',
      fontSize: 11,
      bold: true,
      align: 'center',
    }),
  ]

  return {
    orientation: 'portrait',
    background: DEFAULT_BG,
    elements,
    pages: [{ id: 'p-temoignage', background: DEFAULT_BG, elements }],
  }
}

const presetId = 'preset-recueil-temoignage-ordre'
const presetName = 'Recueil de témoignage'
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

const tmpFile = join(process.cwd(), '.tmp-seed-temoignage.sql')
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
