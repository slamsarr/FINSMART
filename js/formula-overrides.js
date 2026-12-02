/*
 * FINSMART – Gestionnaire Central des Surcharges de Formules (Super-Administrateur)
 * 1. Formules du moteur Excel DGID / SEN-ETAFI (engine.json — 63 feuilles)
 * 2. Formules des 100 Indicateurs d'Analyse Financière SYSCOHADA (financial-metrics.js)
 *
 * Sécurité & fiabilité :
 * - Validation syntaxique Excel temps réel via parse() de formula-engine.js
 * - Évaluateur mathématique pur (aucun eval / new Function) pour les 100 indicateurs
 * - Persistance multi-niveaux : API locale (/api/admin/formulas) + Supabase (si table présente) + localStorage
 */

import { parse, colToNum, numToCol, parseAddr } from './formula-engine.js';

export const STORAGE_KEY = 'finsmart_formula_overrides_v1';

let memoryStore = {
  version: 1,
  engine: {},   // key: "SheetName!AddrOrRange" -> { sheet, addr, col, r1, r2, formula, isArray, originalFormula, note, updatedAt, updatedBy }
  metrics: {},  // key: "IND_24" -> { id, label, unit, formula, expr, originalFormula, note, updatedAt, updatedBy }
  updatedAt: null
};

// Charger immédiatement le cache localStorage (synchrone, pour computeFinancialMetrics)
try {
  if (typeof localStorage !== 'undefined') {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        memoryStore = {
          version: 1,
          engine: parsed.engine || {},
          metrics: parsed.metrics || {},
          updatedAt: parsed.updatedAt || null
        };
      }
    }
  }
} catch {
  // Ignore localStorage unavailability (Node / Web Worker)
}

export function getFormulaOverrides() {
  return memoryStore;
}

export function getActiveEngineOverrides() {
  return memoryStore.engine || {};
}

export function getActiveMetricOverrides() {
  return memoryStore.metrics || {};
}

export function setFormulaOverridesInMemory(next) {
  memoryStore = {
    version: 1,
    engine: (next && next.engine && typeof next.engine === 'object') ? next.engine : {},
    metrics: (next && next.metrics && typeof next.metrics === 'object') ? next.metrics : {},
    updatedAt: (next && next.updatedAt) || new Date().toISOString()
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryStore));
    }
  } catch { /* ignore */ }
  return memoryStore;
}

export function countActiveOverrides(store = memoryStore) {
  const eCount = Object.keys(store?.engine || {}).length;
  const mCount = Object.keys(store?.metrics || {}).length;
  return { engine: eCount, metrics: mCount, total: eCount + mCount };
}

// ------------------------------------------------------------------ Persistance Multi-niveaux

export async function loadFormulaOverrides(sb = null) {
  let loaded = null;

  // 1. Tenter le serveur local (/api/admin/formulas)
  if (typeof fetch !== 'undefined' && typeof location !== 'undefined' && location.protocol.startsWith('http')) {
    try {
      const res = await fetch('/api/admin/formulas', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && json.ok && json.data) {
          loaded = json.data;
        }
      }
    } catch { /* pas de serveur Node local, continuer */ }
  }

  // 2. Tenter Supabase (table optionnelle app_formula_overrides)
  if (!loaded && sb) {
    try {
      const { data, error } = await sb
        .from('app_formula_overrides')
        .select('payload, updated_at')
        .eq('id', 'default')
        .maybeSingle();
      if (!error && data?.payload) {
        loaded = { ...data.payload, updatedAt: data.updated_at || data.payload.updatedAt };
      }
    } catch { /* table absente ou non migrée, repli localStorage */ }
  }

  if (loaded) {
    setFormulaOverridesInMemory(loaded);
  }
  return memoryStore;
}

export async function saveFormulaOverrides(nextStore, sb = null, userEmail = '') {
  const payload = setFormulaOverridesInMemory({
    ...nextStore,
    updatedAt: new Date().toISOString()
  });

  const savedTargets = ['localStorage'];

  // 1. Sauvegarde sur serveur local (/api/admin/formulas)
  if (typeof fetch !== 'undefined' && typeof location !== 'undefined' && location.protocol.startsWith('http')) {
    try {
      const res = await fetch('/api/admin/formulas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: payload, updatedBy: userEmail })
      });
      if (res.ok) {
        const j = await res.json();
        if (j?.ok) savedTargets.push('server');
      }
    } catch { /* ignore si déploiement statique */ }
  }

  // 2. Sauvegarde Supabase (si table présente et droits admin)
  if (sb) {
    try {
      const { error } = await sb
        .from('app_formula_overrides')
        .upsert({
          id: 'default',
          payload,
          updated_by: userEmail || null,
          updated_at: payload.updatedAt
        }, { onConflict: 'id' });
      if (!error) savedTargets.push('supabase');
    } catch { /* ignore */ }
  }

  return { ok: true, payload, savedTargets };
}

// ------------------------------------------------------------------ Manipulation des formules Excel (engine.json)

/**
 * Décale les références relatives d'une formule Excel de (dr, dc) lignes/colonnes,
 * en préservant les références absolues ($), les chaînes littérales et les noms de feuilles.
 */
export function shiftFormula(src, dr, dc) {
  if (!src || (dr === 0 && dc === 0)) return src;
  const hasEq = src.startsWith('=');
  const s = hasEq ? src.slice(1) : src;
  let out = hasEq ? '=' : '';
  let i = 0;

  const refRe = /^(\$?)([A-Z]{1,3})(\$?)(\d+)(?::(\$?)([A-Z]{1,3})(\$?)(\d+))?/;
  const colRe = /^(\$?)([A-Z]{1,3}):(\$?)([A-Z]{1,3})(?![A-Za-z0-9(])/;

  while (i < s.length) {
    const ch = s[i];
    // Chaîne de caractères "..."
    if (ch === '"') {
      let j = i + 1;
      while (j < s.length) {
        if (s[j] === '"') {
          if (s[j + 1] === '"') { j += 2; continue; }
          break;
        }
        j++;
      }
      out += s.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    // Préfixe de feuille entre apostrophes 'Nom Feuille'!
    if (ch === "'") {
      let j = i + 1;
      while (j < s.length) {
        if (s[j] === "'") {
          if (s[j + 1] === "'") { j += 2; continue; }
          break;
        }
        j++;
      }
      if (s[j + 1] === '!') {
        out += s.slice(i, j + 2);
        i = j + 2;
        continue;
      }
    }

    const rest = s.slice(i);
    // Préfixe de feuille simple NomFeuille!
    const shM = /^([A-Za-z_][A-Za-z0-9_\.]*)!/.exec(rest);
    if (shM) {
      out += shM[0];
      i += shM[0].length;
      continue;
    }

    // Ne pas confondre avec un milieu d'identifiant (ex: LOG10, A1B)
    const prevChar = i > 0 ? s[i - 1] : '';
    const isWordBoundary = !prevChar || !/[A-Za-z0-9_]/.test(prevChar);

    if (isWordBoundary) {
      // Plage de colonnes entières ex: $H:$H
      const cm = colRe.exec(rest);
      if (cm) {
        const c1 = cm[1] ? cm[2] : numToCol(Math.max(1, colToNum(cm[2]) + dc));
        const c2 = cm[3] ? cm[4] : numToCol(Math.max(1, colToNum(cm[4]) + dc));
        out += `${cm[1]}${c1}:${cm[3]}${c2}`;
        i += cm[0].length;
        continue;
      }

      // Référence cellule ou plage A1 / A1:B5
      const rm = refRe.exec(rest);
      if (rm && !/^[A-Za-z0-9_(]/.test(rest.slice(rm[0].length))) {
        const c1 = rm[1] ? rm[2] : numToCol(Math.max(1, colToNum(rm[2]) + dc));
        const r1 = rm[3] ? rm[4] : String(Math.max(1, Number(rm[4]) + dr));
        let rep = `${rm[1]}${c1}${rm[3]}${r1}`;
        if (rm[6]) {
          const c2 = rm[5] ? rm[6] : numToCol(Math.max(1, colToNum(rm[6]) + dc));
          const r2 = rm[7] ? rm[8] : String(Math.max(1, Number(rm[8]) + dr));
          rep += `:${rm[5]}${c2}${rm[7]}${r2}`;
        }
        out += rep;
        i += rm[0].length;
        continue;
      }
    }

    out += ch;
    i++;
  }
  return out;
}

/**
 * Valide syntaxiquement une formule Excel via l'analyseur de formula-engine.js.
 */
export function validateExcelFormula(formulaText) {
  const txt = String(formulaText || '').trim();
  if (!txt) return { ok: false, error: 'La formule ne peut pas être vide.' };
  const normalized = txt.startsWith('=') ? txt : '=' + txt;
  try {
    parse(normalized);
    return { ok: true, normalized };
  } catch (e) {
    return { ok: false, error: e.message || String(e) };
  }
}

/**
 * Analyse une adresse ou plage verticale ("E15" ou "H7:H5006").
 */
export function parseCellOrVerticalRange(addrStr) {
  const clean = String(addrStr || '').trim().toUpperCase().replace(/\$/g, '');
  const m = /^([A-Z]{1,3})(\d+)(?::([A-Z]{1,3})(\d+))?$/.exec(clean);
  if (!m) return null;
  const c1 = colToNum(m[1]);
  const r1 = Number(m[2]);
  const c2 = m[3] ? colToNum(m[3]) : c1;
  const r2 = m[4] ? Number(m[4]) : r1;
  if (c1 !== c2) return null; // les runs de engine.json sont par colonne
  return {
    col: c1,
    colLetter: m[1],
    r1: Math.min(r1, r2),
    r2: Math.max(r1, r2),
    addr: r1 === r2 ? `${m[1]}${r1}` : `${m[1]}${Math.min(r1, r2)}:${m[1]}${Math.max(r1, r2)}`
  };
}

/**
 * Applique un dictionnaire d'overrides admin sur une copie non destructrice de engine.json.
 */
export function applyEngineOverrides(baseEngine, engineOverrides) {
  if (!baseEngine || !engineOverrides || !Object.keys(engineOverrides).length) return baseEngine;

  const templates = baseEngine.templates.slice();
  const sheets = { ...baseEngine.sheets };
  const clonedSheets = new Set();

  for (const ov of Object.values(engineOverrides)) {
    if (!ov || !ov.sheet || !ov.formula) continue;
    const origSheet = sheets[ov.sheet];
    if (!origSheet) continue;

    if (!clonedSheets.has(ov.sheet)) {
      sheets[ov.sheet] = {
        ...origSheet,
        f: origSheet.f.map(run => run.slice()),
        c: { ...origSheet.c }
      };
      clonedSheets.add(ov.sheet);
    }

    const sh = sheets[ov.sheet];
    const parsed = parseCellOrVerticalRange(ov.addr);
    const col = ov.col || parsed?.col;
    const r1 = ov.r1 || parsed?.r1;
    const r2 = ov.r2 || parsed?.r2 || r1;
    if (!col || !r1 || !r2) continue;

    const normalizedFormula = ov.formula.trim().startsWith('=') ? ov.formula.trim() : '=' + ov.formula.trim();
    const newTplIdx = templates.length;
    templates.push([normalizedFormula, r1, col, ov.isArray ? 1 : 0]);

    // Découper tout run existant dans la même colonne qui chevauche [r1, r2]
    const nextRuns = [];
    for (const run of sh.f) {
      const [rc, rr1, rr2, rtpl] = run;
      if (rc !== col || rr2 < r1 || rr1 > r2) {
        nextRuns.push(run);
        continue;
      }
      if (rr1 < r1) nextRuns.push([rc, rr1, r1 - 1, rtpl]);
      if (rr2 > r2) nextRuns.push([rc, r2 + 1, rr2, rtpl]);
    }
    nextRuns.push([col, r1, r2, newTplIdx]);
    sh.f = nextRuns;
    sh.maxRow = Math.max(sh.maxRow || 0, r2);

    // Supprimer d'éventuelles constantes sur la plage désormais calculée par formule
    const colLetter = numToCol(col);
    if (r2 - r1 <= 200) {
      for (let r = r1; r <= r2; r++) {
        delete sh.c[colLetter + r];
      }
    }
  }

  return {
    ...baseEngine,
    templates,
    sheets
  };
}

/**
 * Déduit un libellé lisible (REF + Libellé + En-tête de colonne) pour une cellule donnée d'une feuille engine.json.
 */
function inferCellContext(sh, col, row, sheetName) {
  const c = sh.c || {};
  const colLetter = numToCol(col);
  const strAt = (colL, r) => {
    const v = c[colL + r];
    if (v === undefined || v === null || typeof v === 'object') return '';
    return String(v).replace(/\s+/g, ' ').trim();
  };

  let ref = '';
  let rowLabel = '';

  // Cas spécial BILAN PAYSAGE (Actif à gauche cols A-G, Passif à droite cols H-K)
  if (sheetName === 'BILAN PAYSAGE') {
    if (col >= 8) {
      ref = strAt('H', row);
      rowLabel = strAt('I', row);
    } else {
      ref = strAt('A', row);
      rowLabel = strAt('B', row);
    }
  } else {
    ref = strAt('A', row);
    rowLabel = strAt('B', row) || strAt('C', row);
    if (ref && ref.length > 12 && !rowLabel) {
      rowLabel = ref;
      ref = '';
    }
  }

  // En-tête de colonne (chercher dans les lignes 3..8)
  let colHeader = '';
  for (let hr = 7; hr >= 3; hr--) {
    const h = strAt(colLetter, hr);
    if (h) { colHeader = h; break; }
  }

  return { ref, rowLabel, colHeader };
}

/**
 * Extrait la liste structurée des formules d'une feuille engine.json pour l'interface Admin.
 * Les plages massives (ex: Balance N lignes 7 à 5006) restent regroupées en 1 ligne éditable par plage,
 * tandis que les tableaux d'états financiers (runs <= 25 lignes) sont détaillés cellule par cellule.
 */
export function extractSheetFormulas(baseEngine, sheetName, engineOverrides = {}) {
  const sh = baseEngine?.sheets?.[sheetName];
  if (!sh) return [];

  const items = [];
  const seenKeys = new Set();

  for (const [col, r1, r2, tplIdx] of sh.f) {
    const tpl = baseEngine.templates[tplIdx];
    if (!tpl) continue;
    const [tplText, tr, tc, isArray] = tpl;
    const colLetter = numToCol(col);
    const span = r2 - r1 + 1;

    // Grande plage répétitive (ex: Balance N / N-1 sur 5000 lignes) -> afficher en tant que plage
    if (span > 25) {
      const addr = `${colLetter}${r1}:${colLetter}${r2}`;
      const key = `${sheetName}!${addr}`;
      const baseFormula = shiftFormula(tplText, r1 - tr, col - tc);
      const ov = engineOverrides[key];
      const ctx = inferCellContext(sh, col, r1, sheetName);
      seenKeys.add(key);
      items.push({
        key,
        sheet: sheetName,
        addr,
        col,
        colLetter,
        r1,
        r2,
        isRange: true,
        cellCount: span,
        ref: ctx.ref || `Lignes ${r1}–${r2}`,
        rowLabel: ctx.colHeader ? `Colonne ${colLetter} (${ctx.colHeader}) – ${span} lignes` : `Plage ${addr} (${span} cellules)`,
        colHeader: ctx.colHeader,
        originalFormula: baseFormula,
        formula: ov ? ov.formula : baseFormula,
        isArray: ov ? !!ov.isArray : !!isArray,
        isModified: !!ov,
        note: ov?.note || '',
        updatedAt: ov?.updatedAt || null
      });
      continue;
    }

    // États financiers / Notes / Contrôles -> détail cellule par cellule
    for (let r = r1; r <= r2; r++) {
      const addr = `${colLetter}${r}`;
      const key = `${sheetName}!${addr}`;
      const baseFormula = shiftFormula(tplText, r - tr, col - tc);
      const ov = engineOverrides[key];
      const ctx = inferCellContext(sh, col, r, sheetName);
      seenKeys.add(key);
      items.push({
        key,
        sheet: sheetName,
        addr,
        col,
        colLetter,
        r1: r,
        r2: r,
        isRange: false,
        cellCount: 1,
        ref: ctx.ref,
        rowLabel: ctx.rowLabel || ctx.colHeader || `Ligne ${r}`,
        colHeader: ctx.colHeader,
        originalFormula: baseFormula,
        formula: ov ? ov.formula : baseFormula,
        isArray: ov ? !!ov.isArray : !!isArray,
        isModified: !!ov,
        note: ov?.note || '',
        updatedAt: ov?.updatedAt || null
      });
    }
  }

  // Ajouter aussi d'éventuelles formules ajoutées sur des cellules qui n'en avaient pas à l'origine
  for (const [key, ov] of Object.entries(engineOverrides || {})) {
    if (ov.sheet !== sheetName || seenKeys.has(key)) continue;
    const parsed = parseCellOrVerticalRange(ov.addr);
    const col = ov.col || parsed?.col || 1;
    const r1 = ov.r1 || parsed?.r1 || 1;
    const r2 = ov.r2 || parsed?.r2 || r1;
    const ctx = inferCellContext(sh, col, r1, sheetName);
    items.push({
      key,
      sheet: sheetName,
      addr: ov.addr,
      col,
      colLetter: numToCol(col),
      r1,
      r2,
      isRange: r2 > r1,
      cellCount: r2 - r1 + 1,
      ref: ctx.ref || 'Ajout',
      rowLabel: ctx.rowLabel || `Cellule personnalisée ${ov.addr}`,
      colHeader: ctx.colHeader,
      originalFormula: ov.originalFormula || '(aucune formule d\'origine)',
      formula: ov.formula,
      isArray: !!ov.isArray,
      isModified: true,
      isAdded: true,
      note: ov.note || '',
      updatedAt: ov.updatedAt || null
    });
  }

  // Trier par ligne puis par colonne
  items.sort((a, b) => (a.r1 - b.r1) || (a.col - b.col));
  return items;
}

// ------------------------------------------------------------------ Évaluateur sûr pour les 100 Indicateurs Financiers

export const METRIC_VARIABLES_DOC = [
  { code: 'CA', label: 'Chiffre d\'affaires HT' },
  { code: 'VENTES_MARCH', label: 'Ventes de marchandises' },
  { code: 'MARGE_COMM', label: 'Marge commerciale' },
  { code: 'VA', label: 'Valeur ajoutée (VA)' },
  { code: 'EBE', label: 'Excédent brut d\'exploitation (EBE)' },
  { code: 'RE', label: 'Résultat d\'exploitation' },
  { code: 'RES_FIN', label: 'Résultat financier' },
  { code: 'RAO', label: 'Résultat activités ordinaires' },
  { code: 'RN', label: 'Résultat net' },
  { code: 'CP', label: 'Capitaux propres' },
  { code: 'CAPITAL', label: 'Capital social' },
  { code: 'ACTIF', label: 'Total Actif (Total Bilan)' },
  { code: 'ACTIF_IMMO', label: 'Actif immobilisé net' },
  { code: 'ACTIF_CIRC', label: 'Actif circulant' },
  { code: 'PASSIF_CIRC', label: 'Passif circulant' },
  { code: 'RESS_STABLES', label: 'Ressources stables' },
  { code: 'DETTES_FIN', label: 'Dettes financières' },
  { code: 'DETTES_TOTAL', label: 'Total dettes (Fin. + Circ. + Tréso. P)' },
  { code: 'FRNG', label: 'Fonds de roulement net global' },
  { code: 'BFR', label: 'Besoin en fonds de roulement global' },
  { code: 'BFRE', label: 'BFR d\'exploitation' },
  { code: 'TN', label: 'Trésorerie nette' },
  { code: 'TRESO_ACTIF', label: 'Trésorerie Actif' },
  { code: 'TRESO_PASSIF', label: 'Trésorerie Passif' },
  { code: 'CAF', label: 'Capacité d\'autofinancement (CAFG)' },
  { code: 'FLUX_OP', label: 'Flux trésorerie opérationnels' },
  { code: 'FLUX_INV', label: 'Flux trésorerie d\'investissement' },
  { code: 'STOCKS', label: 'Stocks et encours' },
  { code: 'CLIENTS', label: 'Créances clients' },
  { code: 'FOURNISSEURS', label: 'Dettes fournisseurs' },
  { code: 'ACHATS_MARCH', label: 'Achats de marchandises' },
  { code: 'CHARGES_PERS', label: 'Charges de personnel' },
  { code: 'DOTATIONS', label: 'Dotations amort. & provisions' },
  { code: 'FRAIS_FIN', label: 'Frais financiers' },
  { code: 'IMPOTS', label: 'Impôts sur le résultat' },
  { code: 'NB_JOURS', label: 'Nombre de jours de l\'exercice (365)' }
];

export function extractMetricVariables(snap, period = 'n') {
  const p = period === 'n1' ? 'n1' : 'n';
  const g = obj => (obj && typeof obj[p] === 'number' && !isNaN(obj[p]) ? obj[p] : 0);
  const cr = snap?.cr || {};
  const b = snap?.bilan || {};
  const tft = snap?.tft || {};
  const eq = snap?.equilibre || {};
  const dureeMois = snap?.metadata?.dureeMois || 12;
  const nbJours = Math.round((dureeMois / 12) * 365);

  const dettesFin = g(b.totalDettesFinancieres);
  const passifCirc = g(b.totalPassifCirculant);
  const tresoPassif = g(b.totalTresoreriePassif);

  return {
    CA: g(cr.chiffreAffaires),
    CA_N1: cr.chiffreAffaires?.n1 || 0,
    VENTES_MARCH: g(cr.ventesMarchandises),
    MARGE_COMM: g(cr.margeCommerciale),
    VA: g(cr.valeurAjoutee),
    EBE: g(cr.excedentBrutExploitation),
    RE: g(cr.resultatExploitation),
    RES_FIN: g(cr.resultatFinancier),
    RAO: g(cr.resultatActivitesOrdinaires),
    RN: g(cr.resultatNet),
    RN_N1: cr.resultatNet?.n1 || 0,
    CP: g(b.totalCapitauxPropres),
    CP_N1: b.totalCapitauxPropres?.n1 || 0,
    CAPITAL: g(b.capitalSocial),
    ACTIF: g(b.totalGeneralActif),
    ACTIF_N1: b.totalGeneralActif?.n1 || 0,
    ACTIF_IMMO: g(b.totalActifImmobiliseNet),
    ACTIF_CIRC: g(b.totalActifCirculant),
    PASSIF_CIRC: passifCirc,
    RESS_STABLES: g(b.totalRessourcesStables),
    DETTES_FIN: dettesFin,
    DETTES_TOTAL: dettesFin + passifCirc + tresoPassif,
    FRNG: g(eq.frng),
    BFR: g(eq.bfrGlobal),
    BFRE: g(eq.bfre),
    TN: g(eq.tresorerieNette),
    TRESO_ACTIF: g(b.totalTresorerieActif),
    TRESO_PASSIF: tresoPassif,
    CAF: g(tft.cafg),
    FLUX_OP: g(tft.fluxTresorerieOperationnels),
    FLUX_INV: g(tft.fluxTresorerieInvestissement),
    STOCKS: g(b.stocks || b.stocksNet),
    CLIENTS: g(b.creancesClients || b.clientsNet),
    FOURNISSEURS: g(b.fournisseursExploitation),
    ACHATS_MARCH: Math.abs(g(cr.achatsMarchandises)),
    CHARGES_PERS: Math.abs(g(cr.chargesPersonnel)),
    DOTATIONS: Math.abs(g(cr.dotationsAmortProvisExpl || cr.dotationsAmortProv)),
    FRAIS_FIN: Math.abs(g(cr.fraisFinanciers)),
    IMPOTS: Math.abs(g(cr.impotsResultat || cr.impotsSurResultat)),
    NB_JOURS: nbJours
  };
}

/**
 * Évaluateur mathématique pur (sans eval) pour les formules d'indicateurs financiers.
 * Supporte : + - * / ^ ( ) > < >= <= == !=, nombres, variables, et ABS/MAX/MIN/ROUND/SQRT/IF.
 */
export function evaluateMetricExpr(exprStr, vars = {}) {
  const src = String(exprStr || '').trim();
  if (!src) throw new Error('Expression vide');

  // Tokenization
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      const m = /^\d+(?:\.\d+)?/.exec(src.slice(i));
      if (!m) throw new Error(`Nombre invalide près de « ${src.slice(i, i + 8)} »`);
      tokens.push({ t: 'num', v: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
      tokens.push({ t: 'id', v: m[0].toUpperCase() });
      i += m[0].length;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['>=', '<=', '==', '!=', '<>'].includes(two)) {
      tokens.push({ t: 'op', v: two === '<>' ? '!=' : two });
      i += 2;
      continue;
    }
    if ('+-*/^(),<>='.includes(ch)) {
      tokens.push({ t: 'op', v: ch === '=' ? '==' : ch });
      i++;
      continue;
    }
    throw new Error(`Caractère non autorisé « ${ch} »`);
  }

  let p = 0;
  let divZero = false;
  const peek = () => tokens[p];
  const next = () => tokens[p++];

  function parseComparison() {
    let left = parseAdd();
    while (peek()?.t === 'op' && ['>', '<', '>=', '<=', '==', '!='].includes(peek().v)) {
      const op = next().v;
      const right = parseAdd();
      if (op === '>') left = left > right ? 1 : 0;
      else if (op === '<') left = left < right ? 1 : 0;
      else if (op === '>=') left = left >= right ? 1 : 0;
      else if (op === '<=') left = left <= right ? 1 : 0;
      else if (op === '==') left = Math.abs(left - right) < 1e-9 ? 1 : 0;
      else if (op === '!=') left = Math.abs(left - right) >= 1e-9 ? 1 : 0;
    }
    return left;
  }

  function parseAdd() {
    let left = parseMul();
    while (peek()?.t === 'op' && (peek().v === '+' || peek().v === '-')) {
      const op = next().v;
      const right = parseMul();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseMul() {
    let left = parsePow();
    while (peek()?.t === 'op' && (peek().v === '*' || peek().v === '/')) {
      const op = next().v;
      const right = parsePow();
      if (op === '*') left = left * right;
      else {
        if (Math.abs(right) < 1e-9) { divZero = true; left = 0; }
        else left = left / right;
      }
    }
    return left;
  }

  function parsePow() {
    let left = parseUnary();
    if (peek()?.t === 'op' && peek().v === '^') {
      next();
      const right = parsePow();
      left = Math.pow(left, right);
    }
    return left;
  }

  function parseUnary() {
    if (peek()?.t === 'op' && peek().v === '-') { next(); return -parseUnary(); }
    if (peek()?.t === 'op' && peek().v === '+') { next(); return parseUnary(); }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = next();
    if (!tok) throw new Error('Fin d\'expression inattendue');
    if (tok.t === 'num') return tok.v;
    if (tok.t === 'op' && tok.v === '(') {
      const val = parseComparison();
      const close = next();
      if (!close || close.v !== ')') throw new Error('Parenthèse fermante « ) » attendue');
      return val;
    }
    if (tok.t === 'id') {
      if (peek()?.t === 'op' && peek().v === '(') {
        next(); // (
        const args = [];
        if (!(peek()?.t === 'op' && peek().v === ')')) {
          while (true) {
            args.push(parseComparison());
            if (peek()?.t === 'op' && peek().v === ',') { next(); continue; }
            break;
          }
        }
        const close = next();
        if (!close || close.v !== ')') throw new Error(`Parenthèse fermante attendue après ${tok.v}(...)`);
        switch (tok.v) {
          case 'ABS': return Math.abs(args[0] ?? 0);
          case 'MAX': return Math.max(...(args.length ? args : [0]));
          case 'MIN': return Math.min(...(args.length ? args : [0]));
          case 'SQRT': return (args[0] ?? 0) < 0 ? 0 : Math.sqrt(args[0] ?? 0);
          case 'ROUND': {
            const d = Math.pow(10, args[1] ?? 2);
            return Math.round((args[0] ?? 0) * d) / d;
          }
          case 'IF': return args[0] ? (args[1] ?? 0) : (args[2] ?? 0);
          default: throw new Error(`Fonction inconnue « ${tok.v} » (autorisées : ABS, MAX, MIN, ROUND, SQRT, IF)`);
        }
      }
      if (!(tok.v in vars)) {
        throw new Error(`Variable inconnue « ${tok.v} »`);
      }
      const v = Number(vars[tok.v]);
      return isNaN(v) ? 0 : v;
    }
    throw new Error(`Jeton inattendu « ${tok.v} »`);
  }

  const res = parseComparison();
  if (p < tokens.length) throw new Error(`Syntaxe inattendue près de « ${tokens[p].v} »`);
  if (divZero || !isFinite(res) || isNaN(res)) return null;
  return Math.round(res * 100) / 100;
}

// Jeu de variables exemple (Société Exemple SA) pour prévisualisation dans l'éditeur Admin
export const SAMPLE_METRIC_VARS = {
  CA: 255000000, CA_N1: 219000000, VENTES_MARCH: 180000000, MARGE_COMM: 72000000,
  VA: 95000000, EBE: 48000000, RE: 32000000, RES_FIN: -4000000, RAO: 28000000,
  RN: 18500000, RN_N1: 14200000, CP: 73000000, CP_N1: 60000000, CAPITAL: 25000000,
  ACTIF: 173000000, ACTIF_N1: 155000000, ACTIF_IMMO: 75000000, ACTIF_CIRC: 76000000,
  PASSIF_CIRC: 60000000, RESS_STABLES: 108000000, DETTES_FIN: 35000000, DETTES_TOTAL: 100000000,
  FRNG: 33000000, BFR: 16000000, BFRE: 16000000, TN: 17000000,
  TRESO_ACTIF: 22000000, TRESO_PASSIF: 5000000, CAF: 34500000,
  FLUX_OP: 26000000, FLUX_INV: -12000000, STOCKS: 28000000, CLIENTS: 34000000,
  FOURNISSEURS: 38000000, ACHATS_MARCH: 108000000, CHARGES_PERS: 47000000,
  DOTATIONS: 16000000, FRAIS_FIN: 4000000, IMPOTS: 9500000, NB_JOURS: 365
};

export function validateMetricExpr(exprStr, extraVars = {}) {
  const txt = String(exprStr || '').trim();
  if (!txt) return { ok: true, empty: true, sampleValue: null };
  try {
    const val = evaluateMetricExpr(txt, { ...SAMPLE_METRIC_VARS, ...extraVars });
    return { ok: true, empty: false, sampleValue: val };
  } catch (e) {
    return { ok: false, error: e.message || String(e) };
  }
}
