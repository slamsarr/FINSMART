/*
 * FINSMART – Interface Super-Administrateur : Gestionnaire & Éditeur de Formules
 * Permet à l'administrateur de consulter, rechercher, valider et modifier :
 *   1. Toutes les formules Excel du moteur SEN-ETAFI / DGID (63 feuilles de engine.json)
 *   2. Toutes les formules des 100 Indicateurs d'Analyse Financière SYSCOHADA
 */

import {
  getFormulaOverrides,
  saveFormulaOverrides,
  countActiveOverrides,
  extractSheetFormulas,
  validateExcelFormula,
  parseCellOrVerticalRange,
  validateMetricExpr,
  METRIC_VARIABLES_DOC
} from './formula-overrides.js';
import { getDefaultMetricsCatalog } from './financial-analysis/financial-metrics.js';

const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const PRIORITY_SHEETS = [
  'BILAN PAYSAGE',
  'COMPTE DE RESULTAT',
  'FLUX DE TRESORERIE',
  'Résultat fiscal',
  'Tableau de bord',
  'Contrôles balances',
  "Piste d'audit"
];

const BALANCE_SHEETS = [
  'Balance N',
  'Balance N-1',
  'Table de correspondance',
  'Saisie infos'
];

let ctx = {
  getBaseEngine: null,
  sb: null,
  getUserEmail: () => '',
  isAdmin: () => false,
  toast: (msg) => console.log(msg),
  onOverridesChanged: null
};

let uiState = {
  subTab: 'excel',         // 'excel' | 'metrics'
  selectedSheet: 'COMPTE DE RESULTAT',
  excelSearch: '',
  excelFilter: 'all',      // 'all' | 'modified' | 'array' | 'sum'
  metricFamily: 'all',
  metricSearch: '',
  metricFilter: 'all',     // 'all' | 'modified'
  editingExcelItem: null,
  editingMetricItem: null,
  metricsCatalog: null
};

let wired = false;

export function initAdminFormulasManager(options) {
  ctx = { ...ctx, ...options };
  if (!wired) {
    wireModalEvents();
    wired = true;
  }
  updateAdminFormulaBadges();
}

export function updateAdminFormulaBadges() {
  const counts = countActiveOverrides(getFormulaOverrides());
  const navBadge = document.getElementById('adminBadgeFormulasMod');
  if (navBadge) {
    navBadge.textContent = counts.total > 0 ? `${counts.total} mod.` : '63 feuilles';
    navBadge.className = counts.total > 0 ? 'badge warn' : 'badge neutral';
  }
  const statMod = document.getElementById('adminFormulasStatMod');
  if (statMod) statMod.textContent = `${counts.total} (${counts.engine} Excel · ${counts.metrics} Indic.)`;
}

export async function renderAdminFormulasTab() {
  const root = document.getElementById('adminTabFormulas');
  if (!root) return;

  if (!ctx.isAdmin()) {
    root.innerHTML = `<div class="card"><p class="msg err">Accès réservé exclusivement aux Super-Administrateurs FINSMART.</p></div>`;
    return;
  }

  const baseEngine = await ctx.getBaseEngine();
  if (!uiState.metricsCatalog) {
    uiState.metricsCatalog = getDefaultMetricsCatalog();
  }

  const store = getFormulaOverrides();
  const counts = countActiveOverrides(store);
  const sheetNames = baseEngine.sheetOrder || Object.keys(baseEngine.sheets || {});
  const totalTemplates = baseEngine.templates?.length || 0;

  if (!baseEngine.sheets[uiState.selectedSheet] && sheetNames.length) {
    uiState.selectedSheet = sheetNames.includes('COMPTE DE RESULTAT') ? 'COMPTE DE RESULTAT' : sheetNames[0];
  }

  root.innerHTML = `
    <!-- Bandeau Synthèse & Actions Globales -->
    <div class="card" style="margin-bottom:18px; border-left:4px solid var(--brand); background:linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:14px;">
        <div>
          <div style="display:inline-flex; align-items:center; gap:6px; background:#ecfdf5; color:#065f46; font-size:11px; font-weight:800; padding:3px 9px; border-radius:4px; text-transform:uppercase; margin-bottom:6px;">
            👑 PRIVILÈGE SUPER-ADMINISTRATEUR · MOTEUR DE CALCUL
          </div>
          <h2 style="margin:0 0 4px 0; font-size:20px; color:#123a32;">Gestionnaire & Éditeur de Formules FINSMART</h2>
          <p class="muted small" style="margin:0;">
            Consultez, vérifiez et modifiez les formules de calcul des états financiers DGID (63 feuilles) et des 100 indicateurs d'analyse financière. Chaque modification est validée en temps réel et réversible à tout moment.
          </p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <button type="button" class="btn sm outline" id="btnExportFormulaOverrides" title="Exporter vos formules modifiées en JSON">
            📥 Exporter (.json)
          </button>
          <button type="button" class="btn sm outline" id="btnImportFormulaOverrides" title="Importer un fichier JSON de surcharges de formules">
            📤 Importer (.json)
          </button>
          <input type="file" id="inputImportFormulaOverrides" accept="application/json,.json" hidden>
          <button type="button" class="btn sm" id="btnResetAllFormulas" style="background:#fef2f2; color:#991b1b; border:1px solid #fecaca; font-weight:700;" ${counts.total === 0 ? 'disabled' : ''}>
            ↩️ Tout réinitialiser
          </button>
        </div>
      </div>

      <!-- KPIs Formules -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px; margin-top:16px;">
        <div style="background:#fff; border:1px solid var(--line); border-radius:8px; padding:10px 14px;">
          <div style="font-size:11px; font-weight:700; color:var(--muted); text-transform:uppercase;">Feuilles Moteur DGID</div>
          <div style="font-size:18px; font-weight:800; color:#123a32; margin-top:2px;">${sheetNames.length} feuilles</div>
        </div>
        <div style="background:#fff; border:1px solid var(--line); border-radius:8px; padding:10px 14px;">
          <div style="font-size:11px; font-weight:700; color:var(--muted); text-transform:uppercase;">Modèles de Formules Excel</div>
          <div style="font-size:18px; font-weight:800; color:#0f766e; margin-top:2px;">${totalTemplates.toLocaleString('fr-FR')} règles</div>
        </div>
        <div style="background:#fff; border:1px solid var(--line); border-radius:8px; padding:10px 14px;">
          <div style="font-size:11px; font-weight:700; color:var(--muted); text-transform:uppercase;">Indicateurs Analyse</div>
          <div style="font-size:18px; font-weight:800; color:#1d4ed8; margin-top:2px;">${uiState.metricsCatalog.length} indicateurs</div>
        </div>
        <div style="background:${counts.total > 0 ? '#fffbeb' : '#fff'}; border:1px solid ${counts.total > 0 ? '#fcd34d' : 'var(--line)'}; border-radius:8px; padding:10px 14px;">
          <div style="font-size:11px; font-weight:700; color:${counts.total > 0 ? '#92400e' : 'var(--muted)'}; text-transform:uppercase;">Modifications Actives</div>
          <div style="font-size:16px; font-weight:800; color:${counts.total > 0 ? '#b45309' : '#475569'}; margin-top:2px;" id="adminFormulasStatMod">
            ${counts.total} (${counts.engine} Excel · ${counts.metrics} Indic.)
          </div>
        </div>
      </div>

      <!-- Sous-onglets : Formules Excel vs Formules 100 Indicateurs -->
      <div style="display:flex; gap:8px; margin-top:16px; border-top:1px solid var(--line); padding-top:14px; flex-wrap:wrap;">
        <button type="button" class="btn sm ${uiState.subTab === 'excel' ? 'primary' : 'outline'}" data-formula-subtab="excel" style="font-weight:700;">
          📊 Formules États Financiers (Liasse DGID)
          ${counts.engine > 0 ? `<span class="badge warn" style="margin-left:6px; font-size:10px;">${counts.engine} mod.</span>` : ''}
        </button>
        <button type="button" class="btn sm ${uiState.subTab === 'metrics' ? 'primary' : 'outline'}" data-formula-subtab="metrics" style="font-weight:700;">
          📈 Formules 100 Indicateurs Financiers (SYSCOHADA)
          ${counts.metrics > 0 ? `<span class="badge warn" style="margin-left:6px; font-size:10px;">${counts.metrics} mod.</span>` : ''}
        </button>
      </div>
    </div>

    <!-- Contenu du sous-onglet actif -->
    <div id="adminFormulasSubContent"></div>
  `;

  // Événements globaux
  root.querySelectorAll('[data-formula-subtab]').forEach(btn => {
    btn.addEventListener('click', () => {
      uiState.subTab = btn.dataset.formulaSubtab;
      renderAdminFormulasTab();
    });
  });

  root.querySelector('#btnExportFormulaOverrides')?.addEventListener('click', () => {
    const dataStr = JSON.stringify(getFormulaOverrides(), null, 2);
    const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FINSMART_Formules_Admin_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
    ctx.toast('📥 Export JSON des formules administrateur téléchargé.');
  });

  const inpImport = root.querySelector('#inputImportFormulaOverrides');
  root.querySelector('#btnImportFormulaOverrides')?.addEventListener('click', () => inpImport?.click());
  inpImport?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || (!parsed.engine && !parsed.metrics)) {
        throw new Error('Structure JSON invalide (clés "engine" ou "metrics" attendues).');
      }
      await saveFormulaOverrides({
        version: 1,
        engine: parsed.engine || {},
        metrics: parsed.metrics || {}
      }, ctx.sb, ctx.getUserEmail());
      updateAdminFormulaBadges();
      ctx.onOverridesChanged?.();
      ctx.toast('✅ Surcharges de formules importées et activées !');
      renderAdminFormulasTab();
    } catch (err) {
      ctx.toast('Erreur d\'import JSON : ' + err.message, true);
    } finally {
      inpImport.value = '';
    }
  });

  root.querySelector('#btnResetAllFormulas')?.addEventListener('click', async () => {
    if (!confirm('Voulez-vous réinitialiser TOUTES les formules modifiées (États Financiers + 100 Indicateurs) vers leurs valeurs d\'origine SYSCOHADA / DGID ?')) {
      return;
    }
    await saveFormulaOverrides({ version: 1, engine: {}, metrics: {} }, ctx.sb, ctx.getUserEmail());
    updateAdminFormulaBadges();
    ctx.onOverridesChanged?.();
    ctx.toast('↩️ Toutes les formules ont été restaurées à leur état d\'origine.');
    renderAdminFormulasTab();
  });

  // Rendu du sous-onglet actif
  const subContainer = root.querySelector('#adminFormulasSubContent');
  if (uiState.subTab === 'excel') {
    renderExcelFormulasPane(subContainer, baseEngine);
  } else {
    renderMetricsFormulasPane(subContainer);
  }
  updateAdminFormulaBadges();
}

// ------------------------------------------------------------------ Sous-onglet 1 : Formules Excel (engine.json)

function buildSheetSelectOptions(baseEngine, engineOverrides) {
  const sheetNames = baseEngine.sheetOrder || Object.keys(baseEngine.sheets || {});
  const overridesBySheet = {};
  for (const ov of Object.values(engineOverrides || {})) {
    if (ov?.sheet) overridesBySheet[ov.sheet] = (overridesBySheet[ov.sheet] || 0) + 1;
  }

  const fmtOpt = sn => {
    const sh = baseEngine.sheets[sn];
    if (!sh) return '';
    const runs = sh.f?.length || 0;
    const mod = overridesBySheet[sn] || 0;
    const modTxt = mod > 0 ? ` ★ ${mod} mod.` : '';
    const sel = sn === uiState.selectedSheet ? 'selected' : '';
    return `<option value="${esc(sn)}" ${sel}>${esc(sn)} (${runs} blocs${modTxt})</option>`;
  };

  const g1 = PRIORITY_SHEETS.filter(s => baseEngine.sheets[s]);
  const g2 = BALANCE_SHEETS.filter(s => baseEngine.sheets[s]);
  const used = new Set([...g1, ...g2]);
  const g3 = sheetNames.filter(s => !used.has(s) && baseEngine.sheets[s]);

  return `
    <optgroup label="États Financiers Principaux & Contrôles">
      ${g1.map(fmtOpt).join('')}
    </optgroup>
    <optgroup label="Balances & Correspondance SYSCOHADA">
      ${g2.map(fmtOpt).join('')}
    </optgroup>
    <optgroup label="Fiches R1–R4 & Notes Annexes (1 à 36)">
      ${g3.map(fmtOpt).join('')}
    </optgroup>
  `;
}

function renderExcelFormulasPane(container, baseEngine) {
  const store = getFormulaOverrides();
  const allItems = extractSheetFormulas(baseEngine, uiState.selectedSheet, store.engine);

  const countMod = allItems.filter(x => x.isModified).length;
  const countArr = allItems.filter(x => x.isArray).length;
  const countSum = allItems.filter(x => /SUM/i.test(x.formula)).length;

  container.innerHTML = `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
        <div style="display:flex; gap:10px; align-items:flex-end; flex-wrap:wrap; flex:1;">
          <label style="margin:0; min-width:270px;">
            <span style="font-size:12px; font-weight:700; color:#123a32;">Feuille du classeur SEN-ETAFI :</span>
            <select id="adminFormulaSheetSelect" style="margin-top:4px; font-weight:600;">
              ${buildSheetSelectOptions(baseEngine, store.engine)}
            </select>
          </label>
          <div style="flex:1; min-width:240px;">
            <input id="adminExcelFormulaSearch" class="search" value="${esc(uiState.excelSearch)}" placeholder="🔍 Rechercher cellule (E15), réf (XB), libellé ou formule (SUMIFS)…" style="width:100%;">
          </div>
        </div>
        <button type="button" class="btn sm primary" id="btnAdminAddCellFormula" style="font-weight:700;">
          ➕ Ajouter / Éditer une cellule
        </button>
      </div>

      <!-- Filtres rapides -->
      <div class="admin-filter-bar" style="margin-bottom:14px;">
        <span style="font-size:12px; font-weight:700; color:var(--muted); margin-right:4px;">Filtre :</span>
        <button type="button" class="admin-filter-pill ${uiState.excelFilter === 'all' ? 'active' : ''}" data-ef="all">Toutes (${allItems.length})</button>
        <button type="button" class="admin-filter-pill ${uiState.excelFilter === 'modified' ? 'active' : ''}" data-ef="modified">Modifiées (${countMod})</button>
        <button type="button" class="admin-filter-pill ${uiState.excelFilter === 'sum' ? 'active' : ''}" data-ef="sum">Sommes / SUMIFS (${countSum})</button>
        <button type="button" class="admin-filter-pill ${uiState.excelFilter === 'array' ? 'active' : ''}" data-ef="array">Matricielles (${countArr})</button>
      </div>

      <div class="analysis-table-wrap">
        <table class="analysis-table" id="adminExcelFormulasTable">
          <thead>
            <tr>
              <th style="width:110px;">Cellule / Plage</th>
              <th style="min-width:220px;">Réf & Libellé / Colonne</th>
              <th style="min-width:340px;">Formule Excel active</th>
              <th style="width:115px; text-align:center;">Statut</th>
              <th style="width:170px; text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody id="adminExcelFormulasBody"></tbody>
        </table>
      </div>
    </div>
  `;

  const tbody = container.querySelector('#adminExcelFormulasBody');

  function drawRows() {
    const q = uiState.excelSearch.trim().toLowerCase();
    const filtered = allItems.filter(it => {
      if (uiState.excelFilter === 'modified' && !it.isModified) return false;
      if (uiState.excelFilter === 'array' && !it.isArray) return false;
      if (uiState.excelFilter === 'sum' && !/SUM/i.test(it.formula)) return false;
      if (q) {
        const hay = `${it.addr} ${it.ref} ${it.rowLabel} ${it.colHeader} ${it.formula} ${it.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:26px; color:var(--muted);">Aucune formule trouvée pour ce filtre sur la feuille « ${esc(uiState.selectedSheet)} ».</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(it => `
      <tr style="${it.isModified ? 'background:#fffbeb;' : ''}">
        <td>
          <span style="display:inline-block; font-family:Consolas, monospace; font-weight:800; font-size:12.5px; background:${it.isModified ? '#fef3c7' : '#eef2f6'}; color:${it.isModified ? '#92400e' : '#123a32'}; padding:3px 8px; border-radius:5px; border:1px solid ${it.isModified ? '#fcd34d' : '#cbd5e1'};">
            ${esc(it.addr)}
          </span>
          ${it.isRange ? `<div style="font-size:10.5px; color:var(--muted); margin-top:3px;">${it.cellCount.toLocaleString('fr-FR')} cellules</div>` : ''}
        </td>
        <td>
          <div style="font-weight:700; color:#1f2937; font-size:12.5px;">
            ${it.ref ? `<span style="display:inline-block; background:#123a32; color:#fff; font-size:10.5px; padding:1px 5px; border-radius:3px; margin-right:5px; font-weight:800;">${esc(it.ref)}</span>` : ''}
            ${esc(it.rowLabel)}
          </div>
          ${it.colHeader ? `<div style="font-size:11px; color:var(--muted); margin-top:2px;">Colonne ${esc(it.colLetter)} : ${esc(it.colHeader)}</div>` : ''}
          ${it.note ? `<div style="font-size:11px; color:#b45309; margin-top:3px;">📝 ${esc(it.note)}</div>` : ''}
        </td>
        <td>
          <code style="display:block; font-family:Consolas, 'Courier New', monospace; font-size:12px; color:#0f172a; background:#f8fafc; border:1px solid #e2e8f0; border-radius:5px; padding:6px 8px; word-break:break-all; line-height:1.4;">${esc(it.formula)}</code>
          ${it.isModified && it.originalFormula && it.originalFormula !== it.formula ? `
            <div style="font-size:11px; color:#64748b; margin-top:4px; font-family:Consolas, monospace; word-break:break-all;">
              <span style="font-family:inherit; font-weight:600;">Origine :</span> ${esc(it.originalFormula)}
            </div>
          ` : ''}
        </td>
        <td style="text-align:center;">
          ${it.isModified
            ? `<span class="badge warn" style="font-size:11px;">✏️ Modifiée</span>`
            : `<span class="badge neutral" style="font-size:11px;">Origine</span>`}
          ${it.isArray ? `<div style="margin-top:4px;"><span class="badge" style="font-size:10px; background:#ede9fe; color:#5b21b6;">Matricielle</span></div>` : ''}
        </td>
        <td style="text-align:right; white-space:nowrap;">
          <button type="button" class="btn sm outline" data-edit-excel="${esc(it.key)}" style="font-weight:700; padding:5px 10px;">
            ✏️ Modifier
          </button>
          ${it.isModified ? `
            <button type="button" class="btn sm" data-reset-excel="${esc(it.key)}" style="background:#fef2f2; color:#991b1b; border:1px solid #fecaca; padding:5px 8px; margin-left:4px;" title="Restaurer la formule d'origine">
              ↩️
            </button>
          ` : ''}
        </td>
      </tr>
    `).join('');

    const itemByKey = new Map(filtered.map(it => [it.key, it]));
    tbody.querySelectorAll('[data-edit-excel]').forEach(btn => {
      btn.addEventListener('click', () => {
        const it = itemByKey.get(btn.dataset.editExcel);
        if (it) openExcelFormulaModal(it, false);
      });
    });
    tbody.querySelectorAll('[data-reset-excel]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.resetExcel;
        const curr = getFormulaOverrides();
        const nextEngine = { ...(curr.engine || {}) };
        delete nextEngine[key];
        await saveFormulaOverrides({ ...curr, engine: nextEngine }, ctx.sb, ctx.getUserEmail());
        updateAdminFormulaBadges();
        ctx.onOverridesChanged?.();
        ctx.toast(`↩️ Formule ${key} restaurée à sa valeur d'origine.`);
        renderAdminFormulasTab();
      });
    });
  }

  container.querySelector('#adminFormulaSheetSelect')?.addEventListener('change', (e) => {
    uiState.selectedSheet = e.target.value;
    renderExcelFormulasPane(container, baseEngine);
  });

  container.querySelector('#adminExcelFormulaSearch')?.addEventListener('input', (e) => {
    uiState.excelSearch = e.target.value;
    drawRows();
  });

  container.querySelectorAll('[data-ef]').forEach(btn => {
    btn.addEventListener('click', () => {
      uiState.excelFilter = btn.dataset.ef;
      container.querySelectorAll('[data-ef]').forEach(b => b.classList.toggle('active', b === btn));
      drawRows();
    });
  });

  container.querySelector('#btnAdminAddCellFormula')?.addEventListener('click', () => {
    openExcelFormulaModal({
      sheet: uiState.selectedSheet,
      addr: '',
      rowLabel: 'Nouvelle formule / cellule ciblée',
      originalFormula: '',
      formula: '=',
      isArray: false,
      note: '',
      isModified: false
    }, true);
  });

  drawRows();
}

// ------------------------------------------------------------------ Sous-onglet 2 : 100 Indicateurs Financiers

function renderMetricsFormulasPane(container) {
  const store = getFormulaOverrides();
  const metricOverrides = store.metrics || {};
  const catalog = uiState.metricsCatalog || getDefaultMetricsCatalog();
  const families = [...new Set(catalog.map(m => m.family))];

  const items = catalog.map(m => {
    const ov = metricOverrides[m.id];
    return {
      ...m,
      originalLabel: m.label,
      originalUnit: m.unit,
      originalFormula: m.formula,
      label: ov?.label || m.label,
      unit: ov?.unit || m.unit,
      formula: ov?.formula || m.formula,
      expr: ov?.expr || '',
      note: ov?.note || '',
      isModified: !!ov
    };
  });

  const countMod = items.filter(x => x.isModified).length;

  container.innerHTML = `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
        <div style="display:flex; gap:10px; align-items:flex-end; flex-wrap:wrap; flex:1;">
          <label style="margin:0; min-width:250px;">
            <span style="font-size:12px; font-weight:700; color:#123a32;">Famille financière (10 familles) :</span>
            <select id="adminMetricFamilySelect" style="margin-top:4px; font-weight:600;">
              <option value="all" ${uiState.metricFamily === 'all' ? 'selected' : ''}>Toutes les familles (100 indicateurs)</option>
              ${families.map(f => `<option value="${esc(f)}" ${uiState.metricFamily === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}
            </select>
          </label>
          <div style="flex:1; min-width:240px;">
            <input id="adminMetricFormulaSearch" class="search" value="${esc(uiState.metricSearch)}" placeholder="🔍 Rechercher par code (ROE, DSO, FRNG…), libellé ou formule…" style="width:100%;">
          </div>
        </div>
      </div>

      <div class="admin-filter-bar" style="margin-bottom:14px;">
        <span style="font-size:12px; font-weight:700; color:var(--muted); margin-right:4px;">Filtre :</span>
        <button type="button" class="admin-filter-pill ${uiState.metricFilter === 'all' ? 'active' : ''}" data-mf="all">Tous (${items.length})</button>
        <button type="button" class="admin-filter-pill ${uiState.metricFilter === 'modified' ? 'active' : ''}" data-mf="modified">Modifiés (${countMod})</button>
      </div>

      <div class="analysis-table-wrap">
        <table class="analysis-table">
          <thead>
            <tr>
              <th style="width:55px;">N°</th>
              <th style="width:130px;">Code</th>
              <th style="min-width:220px;">Indicateur & Famille</th>
              <th style="min-width:300px;">Formule & Expression de calcul</th>
              <th style="width:85px; text-align:center;">Unité</th>
              <th style="width:100px; text-align:center;">Statut</th>
              <th style="width:165px; text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody id="adminMetricFormulasBody"></tbody>
        </table>
      </div>
    </div>
  `;

  const tbody = container.querySelector('#adminMetricFormulasBody');

  function drawMetricRows() {
    const q = uiState.metricSearch.trim().toLowerCase();
    const filtered = items.filter(it => {
      if (uiState.metricFamily !== 'all' && it.family !== uiState.metricFamily) return false;
      if (uiState.metricFilter === 'modified' && !it.isModified) return false;
      if (q) {
        const hay = `${it.id} ${it.code} ${it.family} ${it.label} ${it.formula} ${it.expr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:26px; color:var(--muted);">Aucun indicateur ne correspond à votre recherche.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(it => `
      <tr style="${it.isModified ? 'background:#fffbeb;' : ''}">
        <td style="font-weight:700; color:var(--muted);">${it.num}</td>
        <td>
          <span style="font-family:Consolas, monospace; font-weight:800; font-size:11.5px; color:#123a32; background:#eef2f6; padding:2px 6px; border-radius:4px;">${esc(it.code)}</span>
          <div style="font-size:10.5px; color:var(--muted); margin-top:2px;">${esc(it.id)}</div>
        </td>
        <td>
          <div style="font-weight:700; color:#1f2937; font-size:12.5px;">${esc(it.label)}</div>
          <div style="font-size:11px; color:#0f766e; margin-top:2px;">${esc(it.family)}</div>
        </td>
        <td>
          <div style="font-size:12px; color:#334155;">${esc(it.formula)}</div>
          ${it.expr ? `
            <code style="display:inline-block; margin-top:4px; font-family:Consolas, monospace; font-size:11.5px; background:#ecfdf5; color:#065f46; border:1px solid #a7f3d0; padding:2px 7px; border-radius:4px;">
              Calcul actif : = ${esc(it.expr)}
            </code>
          ` : ''}
        </td>
        <td style="text-align:center; font-weight:600; font-size:12px;">${esc(it.unit)}</td>
        <td style="text-align:center;">
          ${it.isModified
            ? `<span class="badge warn" style="font-size:11px;">✏️ Modifié</span>`
            : `<span class="badge neutral" style="font-size:11px;">Origine</span>`}
        </td>
        <td style="text-align:right; white-space:nowrap;">
          <button type="button" class="btn sm outline" data-edit-metric="${esc(it.id)}" style="font-weight:700; padding:5px 10px;">
            ✏️ Modifier
          </button>
          ${it.isModified ? `
            <button type="button" class="btn sm" data-reset-metric="${esc(it.id)}" style="background:#fef2f2; color:#991b1b; border:1px solid #fecaca; padding:5px 8px; margin-left:4px;" title="Restaurer la formule d'origine">
              ↩️
            </button>
          ` : ''}
        </td>
      </tr>
    `).join('');

    const byId = new Map(filtered.map(it => [it.id, it]));
    tbody.querySelectorAll('[data-edit-metric]').forEach(btn => {
      btn.addEventListener('click', () => {
        const it = byId.get(btn.dataset.editMetric);
        if (it) openMetricFormulaModal(it);
      });
    });
    tbody.querySelectorAll('[data-reset-metric]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.resetMetric;
        const curr = getFormulaOverrides();
        const nextMetrics = { ...(curr.metrics || {}) };
        delete nextMetrics[id];
        await saveFormulaOverrides({ ...curr, metrics: nextMetrics }, ctx.sb, ctx.getUserEmail());
        updateAdminFormulaBadges();
        ctx.onOverridesChanged?.();
        ctx.toast(`↩️ Indicateur ${id} restauré à sa formule d'origine.`);
        renderAdminFormulasTab();
      });
    });
  }

  container.querySelector('#adminMetricFamilySelect')?.addEventListener('change', (e) => {
    uiState.metricFamily = e.target.value;
    drawMetricRows();
  });

  container.querySelector('#adminMetricFormulaSearch')?.addEventListener('input', (e) => {
    uiState.metricSearch = e.target.value;
    drawMetricRows();
  });

  container.querySelectorAll('[data-mf]').forEach(btn => {
    btn.addEventListener('click', () => {
      uiState.metricFilter = btn.dataset.mf;
      container.querySelectorAll('[data-mf]').forEach(b => b.classList.toggle('active', b === btn));
      drawMetricRows();
    });
  });

  drawMetricRows();
}

// ------------------------------------------------------------------ Modales d'édition (Excel & 100 Indicateurs)

function openExcelFormulaModal(item, isNewCell = false) {
  uiState.editingExcelItem = { ...item, isNewCell };
  const dlg = document.getElementById('modalExcelFormulaEditor');
  if (!dlg) return;

  document.getElementById('edExcelSheet').textContent = item.sheet;
  const addrInput = document.getElementById('edExcelAddrInput');
  addrInput.value = item.addr || '';
  addrInput.readOnly = !isNewCell;
  addrInput.style.background = isNewCell ? '#fff' : '#f1f5f9';

  document.getElementById('edExcelContextLabel').textContent = item.rowLabel || 'Cellule du moteur Excel';
  const origBox = document.getElementById('edExcelOriginalBox');
  if (item.originalFormula) {
    origBox.hidden = false;
    document.getElementById('edExcelOriginalCode').textContent = item.originalFormula;
  } else {
    origBox.hidden = true;
  }

  const txt = document.getElementById('edExcelFormulaText');
  txt.value = item.formula || '=';
  document.getElementById('edExcelIsArray').checked = !!item.isArray;
  document.getElementById('edExcelNote').value = item.note || '';

  const btnReset = document.getElementById('btnModalExcelReset');
  if (btnReset) btnReset.hidden = !item.isModified;

  runLiveExcelValidation();
  dlg.showModal();
  setTimeout(() => txt.focus(), 60);
}

function runLiveExcelValidation() {
  const txt = document.getElementById('edExcelFormulaText')?.value || '';
  const statusBox = document.getElementById('edExcelValidationStatus');
  const saveBtn = document.getElementById('btnModalExcelSave');
  if (!statusBox) return;

  const res = validateExcelFormula(txt);
  if (res.ok) {
    statusBox.style.background = '#ecfdf5';
    statusBox.style.borderColor = '#6ee7b7';
    statusBox.style.color = '#065f46';
    statusBox.innerHTML = '✅ <strong>Syntaxe Excel valide</strong> — Formule reconnue par le moteur SEN-ETAFI.';
    if (saveBtn) saveBtn.disabled = false;
  } else {
    statusBox.style.background = '#fef2f2';
    statusBox.style.borderColor = '#fca5a5';
    statusBox.style.color = '#991b1b';
    statusBox.innerHTML = `❌ <strong>Erreur de syntaxe :</strong> ${esc(res.error)}`;
    if (saveBtn) saveBtn.disabled = true;
  }
}

function openMetricFormulaModal(item) {
  uiState.editingMetricItem = { ...item };
  const dlg = document.getElementById('modalMetricFormulaEditor');
  if (!dlg) return;

  document.getElementById('edMetricCodeTitle').textContent = `${item.id} · ${item.code} (${item.family})`;
  document.getElementById('edMetricLabel').value = item.label || '';
  document.getElementById('edMetricUnit').value = item.unit || '';
  document.getElementById('edMetricFormulaDoc').value = item.formula || '';
  document.getElementById('edMetricExpr').value = item.expr || '';
  document.getElementById('edMetricOriginalDoc').textContent = item.originalFormula || item.formula || '';
  document.getElementById('edMetricNote').value = item.note || '';

  const btnReset = document.getElementById('btnModalMetricReset');
  if (btnReset) btnReset.hidden = !item.isModified;

  // Injecter les puces de variables cliquables
  const chipsWrap = document.getElementById('edMetricVarChips');
  if (chipsWrap && !chipsWrap.dataset.ready) {
    chipsWrap.innerHTML = METRIC_VARIABLES_DOC.map(v => `
      <button type="button" class="admin-filter-pill" data-insert-var="${esc(v.code)}" title="${esc(v.label)}" style="font-family:Consolas, monospace; font-size:11px; padding:3px 7px;">
        ${esc(v.code)}
      </button>
    `).join('');
    chipsWrap.querySelectorAll('[data-insert-var]').forEach(chip => {
      chip.addEventListener('click', () => {
        const inp = document.getElementById('edMetricExpr');
        if (!inp) return;
        const start = inp.selectionStart ?? inp.value.length;
        const end = inp.selectionEnd ?? inp.value.length;
        const v = chip.dataset.insertVar;
        inp.value = inp.value.slice(0, start) + v + inp.value.slice(end);
        inp.focus();
        inp.setSelectionRange(start + v.length, start + v.length);
        runLiveMetricValidation();
      });
    });
    chipsWrap.dataset.ready = '1';
  }

  runLiveMetricValidation();
  dlg.showModal();
}

function runLiveMetricValidation() {
  const expr = document.getElementById('edMetricExpr')?.value || '';
  const unit = document.getElementById('edMetricUnit')?.value || '';
  const statusBox = document.getElementById('edMetricValidationStatus');
  const saveBtn = document.getElementById('btnModalMetricSave');
  if (!statusBox) return;

  const res = validateMetricExpr(expr);
  if (res.empty) {
    statusBox.style.background = '#f8fafc';
    statusBox.style.borderColor = '#cbd5e1';
    statusBox.style.color = '#475569';
    statusBox.innerHTML = 'ℹ️ Champ expression vide : le moteur conservera le calcul natif SYSCOHADA (seul le libellé / la formule affichée sera mis à jour).';
    if (saveBtn) saveBtn.disabled = false;
  } else if (res.ok) {
    const valTxt = res.sampleValue !== null ? `${res.sampleValue.toLocaleString('fr-FR')} ${esc(unit)}` : 'N/A (division par 0 sur exemple)';
    statusBox.style.background = '#ecfdf5';
    statusBox.style.borderColor = '#6ee7b7';
    statusBox.style.color = '#065f46';
    statusBox.innerHTML = `✅ <strong>Expression mathématique valide</strong> · Prévisualisation sur jeu exemple : <strong>${valTxt}</strong>`;
    if (saveBtn) saveBtn.disabled = false;
  } else {
    statusBox.style.background = '#fef2f2';
    statusBox.style.borderColor = '#fca5a5';
    statusBox.style.color = '#991b1b';
    statusBox.innerHTML = `❌ <strong>Expression invalide :</strong> ${esc(res.error)}`;
    if (saveBtn) saveBtn.disabled = true;
  }
}

function wireModalEvents() {
  // ---- Modale Excel ----
  const dlgExcel = document.getElementById('modalExcelFormulaEditor');
  document.getElementById('btnModalExcelClose')?.addEventListener('click', () => dlgExcel?.close());
  document.getElementById('btnModalExcelCancel')?.addEventListener('click', () => dlgExcel?.close());
  document.getElementById('edExcelFormulaText')?.addEventListener('input', runLiveExcelValidation);

  document.getElementById('formExcelFormulaEditor')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!ctx.isAdmin()) return;
    const item = uiState.editingExcelItem;
    if (!item) return;

    const rawAddr = document.getElementById('edExcelAddrInput')?.value?.trim();
    const parsedAddr = parseCellOrVerticalRange(rawAddr);
    if (!parsedAddr) {
      ctx.toast('Adresse invalide : saisissez une cellule (ex: E15) ou une plage verticale (ex: H7:H5006).', true);
      return;
    }

    const formulaRaw = document.getElementById('edExcelFormulaText')?.value?.trim();
    const check = validateExcelFormula(formulaRaw);
    if (!check.ok) {
      ctx.toast('Formule Excel invalide : ' + check.error, true);
      return;
    }

    const isArray = !!document.getElementById('edExcelIsArray')?.checked;
    const note = document.getElementById('edExcelNote')?.value?.trim() || '';
    const key = `${item.sheet}!${parsedAddr.addr}`;

    const curr = getFormulaOverrides();
    const nextEngine = {
      ...(curr.engine || {}),
      [key]: {
        sheet: item.sheet,
        addr: parsedAddr.addr,
        col: parsedAddr.col,
        r1: parsedAddr.r1,
        r2: parsedAddr.r2,
        formula: check.normalized,
        isArray: isArray ? 1 : 0,
        originalFormula: item.originalFormula || '',
        note,
        updatedAt: new Date().toISOString(),
        updatedBy: ctx.getUserEmail()
      }
    };

    await saveFormulaOverrides({ ...curr, engine: nextEngine }, ctx.sb, ctx.getUserEmail());
    dlgExcel?.close();
    updateAdminFormulaBadges();
    ctx.onOverridesChanged?.();
    ctx.toast(`✅ Formule enregistrée pour ${key} ! Elle sera appliquée immédiatement aux prochains calculs.`);
    renderAdminFormulasTab();
  });

  document.getElementById('btnModalExcelReset')?.addEventListener('click', async () => {
    const item = uiState.editingExcelItem;
    if (!item) return;
    const curr = getFormulaOverrides();
    const nextEngine = { ...(curr.engine || {}) };
    delete nextEngine[item.key];
    await saveFormulaOverrides({ ...curr, engine: nextEngine }, ctx.sb, ctx.getUserEmail());
    dlgExcel?.close();
    updateAdminFormulaBadges();
    ctx.onOverridesChanged?.();
    ctx.toast(`↩️ Formule ${item.key} restaurée à sa version d'origine.`);
    renderAdminFormulasTab();
  });

  // ---- Modale 100 Indicateurs ----
  const dlgMetric = document.getElementById('modalMetricFormulaEditor');
  document.getElementById('btnModalMetricClose')?.addEventListener('click', () => dlgMetric?.close());
  document.getElementById('btnModalMetricCancel')?.addEventListener('click', () => dlgMetric?.close());
  document.getElementById('edMetricExpr')?.addEventListener('input', runLiveMetricValidation);
  document.getElementById('edMetricUnit')?.addEventListener('input', runLiveMetricValidation);

  document.getElementById('formMetricFormulaEditor')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!ctx.isAdmin()) return;
    const item = uiState.editingMetricItem;
    if (!item) return;

    const label = document.getElementById('edMetricLabel')?.value?.trim() || item.originalLabel;
    const unit = document.getElementById('edMetricUnit')?.value?.trim() || item.originalUnit;
    const formula = document.getElementById('edMetricFormulaDoc')?.value?.trim() || item.originalFormula;
    const expr = document.getElementById('edMetricExpr')?.value?.trim() || '';
    const note = document.getElementById('edMetricNote')?.value?.trim() || '';

    const check = validateMetricExpr(expr);
    if (!check.ok) {
      ctx.toast('Expression invalide : ' + check.error, true);
      return;
    }

    const curr = getFormulaOverrides();
    const nextMetrics = {
      ...(curr.metrics || {}),
      [item.id]: {
        id: item.id,
        code: item.code,
        label,
        unit,
        formula,
        expr,
        originalFormula: item.originalFormula,
        note,
        updatedAt: new Date().toISOString(),
        updatedBy: ctx.getUserEmail()
      }
    };

    await saveFormulaOverrides({ ...curr, metrics: nextMetrics }, ctx.sb, ctx.getUserEmail());
    dlgMetric?.close();
    updateAdminFormulaBadges();
    ctx.onOverridesChanged?.();
    ctx.toast(`✅ Formule de l'indicateur ${item.code} enregistrée et activée !`);
    renderAdminFormulasTab();
  });

  document.getElementById('btnModalMetricReset')?.addEventListener('click', async () => {
    const item = uiState.editingMetricItem;
    if (!item) return;
    const curr = getFormulaOverrides();
    const nextMetrics = { ...(curr.metrics || {}) };
    delete nextMetrics[item.id];
    await saveFormulaOverrides({ ...curr, metrics: nextMetrics }, ctx.sb, ctx.getUserEmail());
    dlgMetric?.close();
    updateAdminFormulaBadges();
    ctx.onOverridesChanged?.();
    ctx.toast(`↩️ Indicateur ${item.code} restauré à sa formule d'origine.`);
    renderAdminFormulasTab();
  });
}
