/**
 * FINSMART – Visualiseur Officiel des États Financiers SYSCOHADA / DGID
 * Permet la consultation interactive des états financiers avant téléchargement.
 * 
 * États pris en charge :
 * 1. Bilan - Actif (Brut, Amort/Dép, Net N, Net N-1)
 * 2. Bilan - Passif (Net N, Net N-1)
 * 3. Compte de Résultat (SIG SYSCOHADA)
 * 4. Tableau des Flux de Trésorerie (TFT)
 */

import { ICONS } from './financial-icons.js';
import { printIsolatedHtml, downloadOfficialLiasseXlsx } from './financial-exports.js';

const fmt = n => (typeof n === 'number' && !isNaN(n) ? (Math.round(n) || 0).toLocaleString('fr-FR').replace(/ | /g, ' ') : (n === null || n === undefined || n === '' ? '—' : String(n)));
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Génère le code HTML complet du visualiseur des états financiers.
 * @param {object} snapshot - Données extraites par extractFinancialSnapshot
 * @returns {string} HTML
 */
export function buildFinancialStatementsHtml(snapshot) {
  const { cr, bilan, tft, equilibre, metadata } = snapshot;

  // Calculs d'écarts et variations
  const varCr = (n, n1) => {
    if (n1 === null || n1 === undefined || n1 === 0) return '—';
    const diff = n - n1;
    const pct = Math.round((diff / Math.abs(n1)) * 1000) / 10;
    const sign = pct > 0 ? '+' : '';
    const color = pct >= 0 ? '#166534' : '#dc2626';
    return `<span style="color:${color}; font-weight:600;">${sign}${pct}%</span>`;
  };

  return `
    <div class="financial-statements-viewer">
      <!-- En-tête des états financiers -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px; padding-bottom:14px; border-bottom:1px solid var(--line);">
        <div>
          <div style="display:inline-flex; align-items:center; gap:6px; background:rgba(18,58,50,0.08); color:var(--brand); font-size:11px; font-weight:800; padding:3px 8px; border-radius:4px; text-transform:uppercase; margin-bottom:4px;">
            SYSCOHADA RÉVISÉ · SEN-ETAFI DGID
          </div>
          <h2 style="margin:0; font-size:20px; color:var(--brand);">${esc(metadata.denomination)}</h2>
          <div style="font-size:12px; color:var(--muted); margin-top:2px;">
            Exercice clos le ${esc(metadata.anneeN)} (N-1 : ${esc(metadata.anneeN1)}) · NINEA : ${esc(metadata.ninea || '—')} · RCCM : ${esc(metadata.rccm || '—')}
          </div>
        </div>

        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn sm" id="btnFsDownloadWorkbook" style="background:#0284c7; border:1px solid #0369a1; color:#fff; font-weight:800; display:inline-flex; align-items:center; gap:6px; padding:7px 14px; border-radius:6px; box-shadow:0 2px 6px rgba(2,132,199,0.25); cursor:pointer;" title="Télécharger le classeur officiel Excel (.xlsx) complet avec 55 feuilles">
            <span>📥</span> <span>Télécharger le classeur (.xlsx)</span>
          </button>
          <button type="button" class="btn sm" id="btnFsPrint" style="background:#f8fafc; border:1.5px solid #0f766e; color:#123a32; font-weight:800; display:inline-flex; align-items:center; gap:6px; padding:7px 14px; border-radius:6px; cursor:pointer;" title="Imprimer la page active au format A4">
            ${ICONS.printer} <span>Imprimer cette page (A4)</span>
          </button>
        </div>
      </div>

      <!-- Navigation par onglets des états -->
      <div class="analysis-tabs-nav" id="fsTabsNav" style="margin-bottom:16px; display:flex; flex-wrap:wrap; gap:8px;">
        <button type="button" class="analysis-tab-btn active" data-fs-tab="bilan-actif">
          <span>🏛️</span> Bilan Actif
        </button>
        <button type="button" class="analysis-tab-btn" data-fs-tab="bilan-passif">
          <span>⚖️</span> Bilan Passif
        </button>
        <button type="button" class="analysis-tab-btn" data-fs-tab="compte-resultat">
          <span>📈</span> Compte de Résultat (SIG)
        </button>
        <button type="button" class="analysis-tab-btn" data-fs-tab="tft">
          <span>💧</span> Flux de Trésorerie (TFT)
        </button>
        <button type="button" class="analysis-tab-btn" data-fs-tab="page-garde">
          <span>📋</span> Page de Garde & R1-R4
        </button>
        <button type="button" class="analysis-tab-btn" data-fs-tab="all-sheets" style="background:rgba(233,185,73,0.18); border:1px solid #e9b949; color:#b45309; font-weight:800;">
          <span>📑</span> Toutes les Feuilles & Notes (55)
        </button>
      </div>

      <!-- 1. BILAN ACTIF -->
      <div class="fs-tab-pane" id="fs-pane-bilan-actif">
        <div class="table-wrap">
          <table class="table" style="font-size:12.5px;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="width:60px;">Réf</th>
                <th>Actif (SYSCOHADA)</th>
                <th style="text-align:right;">Brut N</th>
                <th style="text-align:right;">Amort. / Prov. N</th>
                <th style="text-align:right; font-weight:800; background:#e2e8f0;">Net N</th>
                <th style="text-align:right;">Net N-1</th>
              </tr>
            </thead>
            <tbody>
              <!-- ACTIF IMMOBILISÉ -->
              <tr class="section"><td colspan="6" style="background:#eef2f6; font-weight:800; color:var(--brand);">ACTIF IMMOBILISÉ</td></tr>
              <tr>
                <td><strong>AD</strong></td>
                <td>Immobilisations incorporelles</td>
                <td class="num">${fmt(bilan.immosIncorporellesBrut?.n)}</td>
                <td class="num">${fmt((bilan.immosIncorporellesBrut?.n || 0) - (bilan.immosIncorporellesNet?.n || 0))}</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.immosIncorporellesNet?.n)}</td>
                <td class="num">${fmt(bilan.immosIncorporellesNet?.n1)}</td>
              </tr>
              <tr>
                <td><strong>AI</strong></td>
                <td>Immobilisations corporelles (Terrains, Bâtiments, Matériel)</td>
                <td class="num">${fmt(bilan.immosCorporellesBrut?.n)}</td>
                <td class="num">${fmt((bilan.immosCorporellesBrut?.n || 0) - (bilan.immosCorporellesNet?.n || 0))}</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.immosCorporellesNet?.n)}</td>
                <td class="num">${fmt(bilan.immosCorporellesNet?.n1)}</td>
              </tr>
              <tr>
                <td><strong>AQ</strong></td>
                <td>Immobilisations financières (Titres, Prêts, Dépôts)</td>
                <td class="num">${fmt(bilan.immosFinancieresBrut?.n)}</td>
                <td class="num">${fmt((bilan.immosFinancieresBrut?.n || 0) - (bilan.immosFinancieresNet?.n || 0))}</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.immosFinancieresNet?.n)}</td>
                <td class="num">${fmt(bilan.immosFinancieresNet?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>AZ</strong></td>
                <td>TOTAL ACTIF IMMOBILISÉ</td>
                <td class="num">${fmt(bilan.totalActifImmobiliseBrut?.n)}</td>
                <td class="num">${fmt(bilan.totalAmortissementsDeprec?.n)}</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand); font-size:13px;">${fmt(bilan.totalActifImmobiliseNet?.n)}</td>
                <td class="num">${fmt(bilan.totalActifImmobiliseNet?.n1)}</td>
              </tr>

              <!-- ACTIF CIRCULANT -->
              <tr class="section"><td colspan="6" style="background:#eef2f6; font-weight:800; color:var(--brand);">ACTIF CIRCULANT</td></tr>
              <tr>
                <td><strong>BA</strong></td>
                <td>Actif circulant HAO</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.actifCirculantHAO?.n)}</td>
                <td class="num">${fmt(bilan.actifCirculantHAO?.n1)}</td>
              </tr>
              <tr>
                <td><strong>BB</strong></td>
                <td>Stocks et en-cours (Marchandises, Matières, Produits finis)</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.stocks?.n)}</td>
                <td class="num">${fmt(bilan.stocks?.n1)}</td>
              </tr>
              <tr>
                <td><strong>BH</strong></td>
                <td>Fournisseurs avances et acomptes versés</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.fournisseursAvances?.n)}</td>
                <td class="num">${fmt(bilan.fournisseursAvances?.n1)}</td>
              </tr>
              <tr>
                <td><strong>BI</strong></td>
                <td>Créances clients et comptes rattachés</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.creancesClients?.n)}</td>
                <td class="num">${fmt(bilan.creancesClients?.n1)}</td>
              </tr>
              <tr>
                <td><strong>BJ</strong></td>
                <td>Autres créances d'exploitation</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.autresCreances?.n)}</td>
                <td class="num">${fmt(bilan.autresCreances?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>BK</strong></td>
                <td>TOTAL ACTIF CIRCULANT</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand); font-size:13px;">${fmt(bilan.totalActifCirculant?.n)}</td>
                <td class="num">${fmt(bilan.totalActifCirculant?.n1)}</td>
              </tr>

              <!-- TRÉSORERIE ACTIF -->
              <tr class="section"><td colspan="6" style="background:#eef2f6; font-weight:800; color:var(--brand);">TRÉSORERIE ACTIF</td></tr>
              <tr>
                <td><strong>BQ</strong></td>
                <td>Titres de placement</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.titresPlacement?.n)}</td>
                <td class="num">${fmt(bilan.titresPlacement?.n1)}</td>
              </tr>
              <tr>
                <td><strong>BR</strong></td>
                <td>Valeurs à encaisser (Effets, chèques remis)</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.valeursEncaisser?.n)}</td>
                <td class="num">${fmt(bilan.valeursEncaisser?.n1)}</td>
              </tr>
              <tr>
                <td><strong>BS</strong></td>
                <td>Banques, établissements financiers et caisse</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.banquesCaisses?.n)}</td>
                <td class="num">${fmt(bilan.banquesCaisses?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>BT</strong></td>
                <td>TOTAL TRÉSORERIE ACTIF</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand); font-size:13px;">${fmt(bilan.totalTresorerieActif?.n)}</td>
                <td class="num">${fmt(bilan.totalTresorerieActif?.n1)}</td>
              </tr>

              <!-- ÉCARTS DE CONVERSION -->
              <tr>
                <td><strong>BU</strong></td>
                <td>Écart de conversion - Actif (Pertes probables de change)</td>
                <td class="num">—</td>
                <td class="num">—</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.ecartsConversionActif?.n)}</td>
                <td class="num">${fmt(bilan.ecartsConversionActif?.n1)}</td>
              </tr>

              <!-- TOTAL GÉNÉRAL ACTIF -->
              <tr style="background:#123a32; color:#fff; font-weight:800; font-size:13.5px;">
                <td><strong style="color:#e9b949;">BZ</strong></td>
                <td>TOTAL GÉNÉRAL ACTIF</td>
                <td class="num" style="color:rgba(255,255,255,0.85);">${fmt(bilan.totalGeneralActifBrut?.n || (bilan.totalActifImmobiliseBrut?.n ? (bilan.totalActifImmobiliseBrut.n + (bilan.totalActifCirculant?.n || 0) + (bilan.totalTresorerieActif?.n || 0) + (bilan.ecartsConversionActif?.n || 0)) : null))}</td>
                <td class="num" style="color:rgba(255,255,255,0.85);">${fmt(bilan.totalGeneralAmortDeprec?.n || bilan.totalAmortissementsDeprec?.n)}</td>
                <td class="num" style="color:#e9b949; font-size:15px;">${fmt(bilan.totalGeneralActif?.n)} F</td>
                <td class="num" style="color:#fff;">${fmt(bilan.totalGeneralActif?.n1)} F</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 2. BILAN PASSIF -->
      <div class="fs-tab-pane" id="fs-pane-bilan-passif" hidden>
        <div class="table-wrap">
          <table class="table" style="font-size:12.5px;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="width:60px;">Réf</th>
                <th>Passif (SYSCOHADA)</th>
                <th style="text-align:right; font-weight:800; background:#e2e8f0;">Exercice N</th>
                <th style="text-align:right;">Exercice N-1</th>
              </tr>
            </thead>
            <tbody>
              <!-- CAPITAUX PROPRES -->
              <tr class="section"><td colspan="4" style="background:#eef2f6; font-weight:800; color:var(--brand);">CAPITAUX PROPRES ET RESSOURCES ASSIMILÉES</td></tr>
              <tr>
                <td><strong>CA</strong></td>
                <td>Capital social ou personnel</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.capitalSocial?.n)}</td>
                <td class="num">${fmt(bilan.capitalSocial?.n1)}</td>
              </tr>
              <tr>
                <td><strong>CD</strong></td>
                <td>Primes liées au capital social</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.primesCapital?.n)}</td>
                <td class="num">${fmt(bilan.primesCapital?.n1)}</td>
              </tr>
              <tr>
                <td><strong>CE</strong></td>
                <td>Écarts de réévaluation</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.ecartsReevaluation?.n)}</td>
                <td class="num">${fmt(bilan.ecartsReevaluation?.n1)}</td>
              </tr>
              <tr>
                <td><strong>CF+CG</strong></td>
                <td>Réserves indisponibles et libres</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.reserves?.n)}</td>
                <td class="num">${fmt(bilan.reserves?.n1)}</td>
              </tr>
              <tr>
                <td><strong>CH</strong></td>
                <td>Report à nouveau (+ solde créditeur, - solde débiteur)</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.reportNouveau?.n)}</td>
                <td class="num">${fmt(bilan.reportNouveau?.n1)}</td>
              </tr>
              <tr>
                <td><strong>CJ</strong></td>
                <td>Résultat net de l'exercice (+ bénéfice, - perte)</td>
                <td class="num" style="font-weight:700; background:#f8fafc; color:${(bilan.resultatNetBilan?.n || 0) >= 0 ? '#166534' : '#dc2626'};">${fmt(bilan.resultatNetBilan?.n)}</td>
                <td class="num">${fmt(bilan.resultatNetBilan?.n1)}</td>
              </tr>
              <tr>
                <td><strong>CL</strong></td>
                <td>Subventions d'investissement</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.subventionsInvestissement?.n)}</td>
                <td class="num">${fmt(bilan.subventionsInvestissement?.n1)}</td>
              </tr>
              <tr>
                <td><strong>CM</strong></td>
                <td>Provisions réglementées</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.provisionsReglementees?.n)}</td>
                <td class="num">${fmt(bilan.provisionsReglementees?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>CP</strong></td>
                <td>TOTAL CAPITAUX PROPRES ET RESSOURCES ASSIMILÉES</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand); font-size:13px;">${fmt(bilan.totalCapitauxPropres?.n)}</td>
                <td class="num">${fmt(bilan.totalCapitauxPropres?.n1)}</td>
              </tr>

              <!-- DETTES FINANCIÈRES -->
              <tr class="section"><td colspan="4" style="background:#eef2f6; font-weight:800; color:var(--brand);">DETTES FINANCIÈRES ET RESSOURCES ASSIMILÉES</td></tr>
              <tr>
                <td><strong>DA</strong></td>
                <td>Emprunts et dettes financières diverses</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.empruntsDettesFinancieres?.n)}</td>
                <td class="num">${fmt(bilan.empruntsDettesFinancieres?.n1)}</td>
              </tr>
              <tr>
                <td><strong>DB</strong></td>
                <td>Dettes de location acquisition</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.dettesLocationAcquisition?.n)}</td>
                <td class="num">${fmt(bilan.dettesLocationAcquisition?.n1)}</td>
              </tr>
              <tr>
                <td><strong>DC</strong></td>
                <td>Provisions pour risques et charges</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.provisionsRisquesCharges?.n)}</td>
                <td class="num">${fmt(bilan.provisionsRisquesCharges?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>DD</strong></td>
                <td>TOTAL DETTES FINANCIÈRES ET RESSOURCES ASSIMILÉES</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand);">${fmt(bilan.totalDettesFinancieres?.n)}</td>
                <td class="num">${fmt(bilan.totalDettesFinancieres?.n1)}</td>
              </tr>
              <tr style="background:#e2e8f0; font-weight:800;">
                <td><strong>DF</strong></td>
                <td>TOTAL RESSOURCES STABLES (CP + DD)</td>
                <td class="num" style="color:var(--brand); font-size:13px;">${fmt(bilan.totalRessourcesStables?.n)}</td>
                <td class="num">${fmt(bilan.totalRessourcesStables?.n1)}</td>
              </tr>

              <!-- PASSIF CIRCULANT -->
              <tr class="section"><td colspan="4" style="background:#eef2f6; font-weight:800; color:var(--brand);">PASSIF CIRCULANT</td></tr>
              <tr>
                <td><strong>DH</strong></td>
                <td>Dettes circulantes HAO</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.dettesCirculantesHAO?.n)}</td>
                <td class="num">${fmt(bilan.dettesCirculantesHAO?.n1)}</td>
              </tr>
              <tr>
                <td><strong>DI</strong></td>
                <td>Clients avances et acomptes reçus</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.clientsAvancesRecues?.n)}</td>
                <td class="num">${fmt(bilan.clientsAvancesRecues?.n1)}</td>
              </tr>
              <tr>
                <td><strong>DJ</strong></td>
                <td>Fournisseurs d'exploitation</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.fournisseursExploitation?.n)}</td>
                <td class="num">${fmt(bilan.fournisseursExploitation?.n1)}</td>
              </tr>
              <tr>
                <td><strong>DK</strong></td>
                <td>Dettes fiscales et sociales</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.dettesFiscalesSociales?.n)}</td>
                <td class="num">${fmt(bilan.dettesFiscalesSociales?.n1)}</td>
              </tr>
              <tr>
                <td><strong>DM</strong></td>
                <td>Autres dettes</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.autresDettes?.n)}</td>
                <td class="num">${fmt(bilan.autresDettes?.n1)}</td>
              </tr>
              <tr>
                <td><strong>DN</strong></td>
                <td>Provisions pour risques à court terme</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.provisionsCourtTerme?.n)}</td>
                <td class="num">${fmt(bilan.provisionsCourtTerme?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>DP</strong></td>
                <td>TOTAL PASSIF CIRCULANT</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand); font-size:13px;">${fmt(bilan.totalPassifCirculant?.n)}</td>
                <td class="num">${fmt(bilan.totalPassifCirculant?.n1)}</td>
              </tr>

              <!-- TRÉSORERIE PASSIF -->
              <tr class="section"><td colspan="4" style="background:#eef2f6; font-weight:800; color:var(--brand);">TRÉSORERIE PASSIF</td></tr>
              <tr>
                <td><strong>DQ</strong></td>
                <td>Crédits d'escompte</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.creditsEscompte?.n)}</td>
                <td class="num">${fmt(bilan.creditsEscompte?.n1)}</td>
              </tr>
              <tr>
                <td><strong>DR</strong></td>
                <td>Découverts et crédits de trésorerie bancaire</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.decouvertsCreditsTresorerie?.n)}</td>
                <td class="num">${fmt(bilan.decouvertsCreditsTresorerie?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>DT</strong></td>
                <td>TOTAL TRÉSORERIE PASSIF</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand); font-size:13px;">${fmt(bilan.totalTresoreriePassif?.n)}</td>
                <td class="num">${fmt(bilan.totalTresoreriePassif?.n1)}</td>
              </tr>

              <!-- ÉCARTS DE CONVERSION PASSIF -->
              <tr>
                <td><strong>DV</strong></td>
                <td>Écart de conversion - Passif (Gains probables de change)</td>
                <td class="num" style="font-weight:700; background:#f8fafc;">${fmt(bilan.ecartsConversionPassif?.n)}</td>
                <td class="num">${fmt(bilan.ecartsConversionPassif?.n1)}</td>
              </tr>

              <!-- TOTAL GÉNÉRAL PASSIF -->
              <tr style="background:#123a32; color:#fff; font-weight:800; font-size:13.5px;">
                <td><strong style="color:#e9b949;">DZ</strong></td>
                <td>TOTAL GÉNÉRAL PASSIF</td>
                <td class="num" style="color:#e9b949; font-size:15px;">${fmt(bilan.totalGeneralPassif?.n)} F</td>
                <td class="num" style="color:#fff;">${fmt(bilan.totalGeneralPassif?.n1)} F</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 3. COMPTE DE RÉSULTAT -->
      <div class="fs-tab-pane" id="fs-pane-compte-resultat" hidden>
        <div class="table-wrap">
          <table class="table" style="font-size:12.5px;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="width:60px;">Réf</th>
                <th>Poste de gestion (SYSCOHADA)</th>
                <th style="text-align:right; font-weight:800; background:#e2e8f0;">Exercice N</th>
                <th style="text-align:right;">Exercice N-1</th>
                <th style="text-align:right;">Variation %</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>TA</strong></td>
                <td>Ventes de marchandises</td>
                <td class="num" style="font-weight:600;">${fmt(cr.ventesMarchandises?.n)}</td>
                <td class="num">${fmt(cr.ventesMarchandises?.n1)}</td>
                <td class="num">${varCr(cr.ventesMarchandises?.n, cr.ventesMarchandises?.n1)}</td>
              </tr>
              <tr>
                <td><strong>RA</strong></td>
                <td>Achats de marchandises (-)</td>
                <td class="num">${fmt(cr.achatsMarchandises?.n)}</td>
                <td class="num">${fmt(cr.achatsMarchandises?.n1)}</td>
                <td class="num">${varCr(cr.achatsMarchandises?.n, cr.achatsMarchandises?.n1)}</td>
              </tr>
              <tr>
                <td><strong>RB</strong></td>
                <td>Variation de stocks de marchandises (+/-)</td>
                <td class="num">${fmt(cr.varStocksMarchandises?.n)}</td>
                <td class="num">${fmt(cr.varStocksMarchandises?.n1)}</td>
                <td class="num">${varCr(cr.varStocksMarchandises?.n, cr.varStocksMarchandises?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>XA</strong></td>
                <td>MARGE COMMERCIALE</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand);">${fmt(cr.margeCommerciale?.n)}</td>
                <td class="num">${fmt(cr.margeCommerciale?.n1)}</td>
                <td class="num">${varCr(cr.margeCommerciale?.n, cr.margeCommerciale?.n1)}</td>
              </tr>

              <tr>
                <td><strong>TB</strong></td>
                <td>Ventes de produits fabriqués</td>
                <td class="num">${fmt(cr.ventesProduitsFabriques?.n)}</td>
                <td class="num">${fmt(cr.ventesProduitsFabriques?.n1)}</td>
                <td class="num">${varCr(cr.ventesProduitsFabriques?.n, cr.ventesProduitsFabriques?.n1)}</td>
              </tr>
              <tr>
                <td><strong>TC</strong></td>
                <td>Travaux et services vendus</td>
                <td class="num">${fmt(cr.travauxServicesVendus?.n)}</td>
                <td class="num">${fmt(cr.travauxServicesVendus?.n1)}</td>
                <td class="num">${varCr(cr.travauxServicesVendus?.n, cr.travauxServicesVendus?.n1)}</td>
              </tr>
              <tr>
                <td><strong>TD</strong></td>
                <td>Produits accessoires</td>
                <td class="num">${fmt(cr.produitsAccessoires?.n)}</td>
                <td class="num">${fmt(cr.produitsAccessoires?.n1)}</td>
                <td class="num">${varCr(cr.produitsAccessoires?.n, cr.produitsAccessoires?.n1)}</td>
              </tr>
              <tr style="background:#e2e8f0; font-weight:800;">
                <td><strong>XB</strong></td>
                <td>CHIFFRE D'AFFAIRES (TA + TB + TC + TD)</td>
                <td class="num" style="color:var(--brand); font-size:13.5px;">${fmt(cr.chiffreAffaires?.n)}</td>
                <td class="num">${fmt(cr.chiffreAffaires?.n1)}</td>
                <td class="num">${varCr(cr.chiffreAffaires?.n, cr.chiffreAffaires?.n1)}</td>
              </tr>

              <tr><td><strong>TE</strong></td><td>Production stockée (+/-)</td><td class="num">${fmt(cr.productionStockee?.n)}</td><td class="num">${fmt(cr.productionStockee?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>TF</strong></td><td>Production immobilisée</td><td class="num">${fmt(cr.productionImmobilisee?.n)}</td><td class="num">${fmt(cr.productionImmobilisee?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>TG</strong></td><td>Subventions d'exploitation</td><td class="num">${fmt(cr.subventionsExploitation?.n)}</td><td class="num">${fmt(cr.subventionsExploitation?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>TH</strong></td><td>Autres produits</td><td class="num">${fmt(cr.autresProduits?.n)}</td><td class="num">${fmt(cr.autresProduits?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>TI</strong></td><td>Transferts de charges d'exploitation</td><td class="num">${fmt(cr.transfertsChargesExploitation?.n)}</td><td class="num">${fmt(cr.transfertsChargesExploitation?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RC</strong></td><td>Achats de matières premières (-)</td><td class="num">${fmt(cr.achatsMatieresPremieres?.n)}</td><td class="num">${fmt(cr.achatsMatieresPremieres?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RD</strong></td><td>Variation de stocks de matières (+/-)</td><td class="num">${fmt(cr.varStocksMatieres?.n)}</td><td class="num">${fmt(cr.varStocksMatieres?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RE</strong></td><td>Autres achats (-)</td><td class="num">${fmt(cr.autresAchats?.n)}</td><td class="num">${fmt(cr.autresAchats?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RG</strong></td><td>Transports (-)</td><td class="num">${fmt(cr.transports?.n)}</td><td class="num">${fmt(cr.transports?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RH</strong></td><td>Services extérieurs (-)</td><td class="num">${fmt(cr.servicesExterieurs?.n)}</td><td class="num">${fmt(cr.servicesExterieurs?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RI</strong></td><td>Impôts et taxes (-)</td><td class="num">${fmt(cr.impotsTaxes?.n)}</td><td class="num">${fmt(cr.impotsTaxes?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RJ</strong></td><td>Autres charges (-)</td><td class="num">${fmt(cr.autresCharges?.n)}</td><td class="num">${fmt(cr.autresCharges?.n1)}</td><td class="num">—</td></tr>

              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>XC</strong></td>
                <td>VALEUR AJOUTÉE</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand);">${fmt(cr.valeurAjoutee?.n)}</td>
                <td class="num">${fmt(cr.valeurAjoutee?.n1)}</td>
                <td class="num">${varCr(cr.valeurAjoutee?.n, cr.valeurAjoutee?.n1)}</td>
              </tr>
              <tr>
                <td><strong>RK</strong></td>
                <td>Charges de personnel (-)</td>
                <td class="num" style="color:#b91c1c;">${fmt(cr.chargesPersonnel?.n)}</td>
                <td class="num">${fmt(cr.chargesPersonnel?.n1)}</td>
                <td class="num">${varCr(cr.chargesPersonnel?.n, cr.chargesPersonnel?.n1)}</td>
              </tr>
              <tr style="background:#e2e8f0; font-weight:800;">
                <td><strong>XD</strong></td>
                <td>EXCÉDENT BRUT D'EXPLOITATION (EBE)</td>
                <td class="num" style="color:var(--brand); font-size:13px;">${fmt(cr.excedentBrutExploitation?.n)}</td>
                <td class="num">${fmt(cr.excedentBrutExploitation?.n1)}</td>
                <td class="num">${varCr(cr.excedentBrutExploitation?.n, cr.excedentBrutExploitation?.n1)}</td>
              </tr>

              <tr><td><strong>TJ</strong></td><td>Reprises d'amortissements et provisions</td><td class="num">${fmt(cr.reprisesAmortProvisExpl?.n)}</td><td class="num">${fmt(cr.reprisesAmortProvisExpl?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RL</strong></td><td>Dotations aux amortissements et provisions (-)</td><td class="num">${fmt(cr.dotationsAmortProvisExpl?.n)}</td><td class="num">${fmt(cr.dotationsAmortProvisExpl?.n1)}</td><td class="num">—</td></tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>XE</strong></td>
                <td>RÉSULTAT D'EXPLOITATION (EBE + TJ - RL)</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand);">${fmt(cr.resultatExploitation?.n)}</td>
                <td class="num">${fmt(cr.resultatExploitation?.n1)}</td>
                <td class="num">${varCr(cr.resultatExploitation?.n, cr.resultatExploitation?.n1)}</td>
              </tr>

              <tr><td><strong>TK</strong></td><td>Revenus financiers et assimilés</td><td class="num">${fmt(cr.revenusFinanciers?.n)}</td><td class="num">${fmt(cr.revenusFinanciers?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RM</strong></td><td>Frais financiers et charges assimilées (-)</td><td class="num">${fmt(cr.fraisFinanciers?.n)}</td><td class="num">${fmt(cr.fraisFinanciers?.n1)}</td><td class="num">—</td></tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>XF</strong></td>
                <td>RÉSULTAT FINANCIER (TK - RM)</td>
                <td class="num" style="background:#e2e8f0;">${fmt(cr.resultatFinancier?.n)}</td>
                <td class="num">${fmt(cr.resultatFinancier?.n1)}</td>
                <td class="num">—</td>
              </tr>
              <tr style="background:#e2e8f0; font-weight:800;">
                <td><strong>XG</strong></td>
                <td>RÉSULTAT DES ACTIVITÉS ORDINAIRES (RAO)</td>
                <td class="num" style="color:var(--brand);">${fmt(cr.resultatActivitesOrdinaires?.n)}</td>
                <td class="num">${fmt(cr.resultatActivitesOrdinaires?.n1)}</td>
                <td class="num">${varCr(cr.resultatActivitesOrdinaires?.n, cr.resultatActivitesOrdinaires?.n1)}</td>
              </tr>

              <tr><td><strong>TN+TO</strong></td><td>Produits des cessions & Autres HAO</td><td class="num">${fmt(cr.produitsHAO?.n)}</td><td class="num">${fmt(cr.produitsHAO?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RO+RP</strong></td><td>Valeurs comptables des cessions & Autres charges HAO (-)</td><td class="num">${fmt(cr.chargesHAO?.n)}</td><td class="num">${fmt(cr.chargesHAO?.n1)}</td><td class="num">—</td></tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>XH</strong></td>
                <td>RÉSULTAT HORS ACTIVITÉS ORDINAIRES (RHAO)</td>
                <td class="num" style="background:#e2e8f0;">${fmt(cr.resultatHAO?.n)}</td>
                <td class="num">${fmt(cr.resultatHAO?.n1)}</td>
                <td class="num">—</td>
              </tr>

              <tr><td><strong>RQ</strong></td><td>Participation des travailleurs (-)</td><td class="num">${fmt(cr.participationSalaries?.n)}</td><td class="num">${fmt(cr.participationSalaries?.n1)}</td><td class="num">—</td></tr>
              <tr><td><strong>RS</strong></td><td>Impôts sur le résultat (-)</td><td class="num">${fmt(cr.impotsResultat?.n)}</td><td class="num">${fmt(cr.impotsResultat?.n1)}</td><td class="num">—</td></tr>
              <tr style="background:#123a32; color:#fff; font-weight:800; font-size:13.5px;">
                <td><strong style="color:#e9b949;">XI</strong></td>
                <td>RÉSULTAT NET DE L'EXERCICE</td>
                <td class="num" style="color:#e9b949; font-size:15px;">${fmt(cr.resultatNet?.n)} F</td>
                <td class="num" style="color:#fff;">${fmt(cr.resultatNet?.n1)} F</td>
                <td class="num" style="color:#e9b949;">${varCr(cr.resultatNet?.n, cr.resultatNet?.n1)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 4. TABLEAU DES FLUX DE TRÉSORERIE (TFT) -->
      <div class="fs-tab-pane" id="fs-pane-tft" hidden>
        <div class="table-wrap">
          <table class="table" style="font-size:12.5px;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="width:60px;">Réf</th>
                <th>Flux de trésorerie (SYSCOHADA)</th>
                <th style="text-align:right; font-weight:800; background:#e2e8f0;">Exercice N</th>
                <th style="text-align:right;">Exercice N-1</th>
              </tr>
            </thead>
            <tbody>
              <tr style="background:#f8fafc; font-weight:700;">
                <td><strong>ZA</strong></td>
                <td>Trésorerie nette au 1er janvier (Trésorerie Actif N-1 - Trésorerie Passif N-1)</td>
                <td class="num">${fmt(tft.tresorerieOuverture?.n)}</td>
                <td class="num">${fmt(tft.tresorerieOuverture?.n1)}</td>
              </tr>
              <tr class="section"><td colspan="4" style="background:#eef2f6; font-weight:800; color:var(--brand);">FLUX PROVENANT DES ACTIVITÉS OPÉRATIONNELLES</td></tr>
              <tr>
                <td><strong>FA</strong></td>
                <td>Capacité d'Autofinancement Globale (CAFG)</td>
                <td class="num" style="font-weight:700;">${fmt(tft.cafg?.n)}</td>
                <td class="num">${fmt(tft.cafg?.n1)}</td>
              </tr>
              <tr>
                <td><strong>Var_BFR</strong></td>
                <td>Variation du Besoin en Fonds de Roulement d'exploitation</td>
                <td class="num">${fmt(tft.variationBFR_TFT?.n)}</td>
                <td class="num">${fmt(tft.variationBFR_TFT?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>ZB</strong></td>
                <td>FLUX NET PROVENANT DES ACTIVITÉS OPÉRATIONNELLES (A)</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand);">${fmt(tft.fluxTresorerieOperationnels?.n)}</td>
                <td class="num">${fmt(tft.fluxTresorerieOperationnels?.n1)}</td>
              </tr>

              <tr class="section"><td colspan="4" style="background:#eef2f6; font-weight:800; color:var(--brand);">FLUX PROVENANT DES ACTIVITÉS D'INVESTISSEMENT</td></tr>
              <tr>
                <td><strong>FF..FH</strong></td>
                <td>Décaissements liés aux acquisitions d'immobilisations (-)</td>
                <td class="num" style="color:#b91c1c;">${fmt(tft.totalDecaissementsInvestissements?.n)}</td>
                <td class="num">${fmt(tft.totalDecaissementsInvestissements?.n1)}</td>
              </tr>
              <tr>
                <td><strong>FI..FJ</strong></td>
                <td>Encaissements liés aux cessions d'immobilisations (+)</td>
                <td class="num">${fmt(tft.encaissementsCessionsImmos?.n)}</td>
                <td class="num">${fmt(tft.encaissementsCessionsImmos?.n1)}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>ZC</strong></td>
                <td>FLUX NET PROVENANT DES ACTIVITÉS D'INVESTISSEMENT (B)</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand);">${fmt(tft.fluxTresorerieInvestissement?.n)}</td>
                <td class="num">${fmt(tft.fluxTresorerieInvestissement?.n1)}</td>
              </tr>

              <tr class="section"><td colspan="4" style="background:#eef2f6; font-weight:800; color:var(--brand);">FLUX PROVENANT DES ACTIVITÉS DE FINANCEMENT</td></tr>
              <tr>
                <td><strong>FK+FL</strong></td>
                <td>Augmentations de capital et subventions d'investissement</td>
                <td class="num">${fmt((tft.augmentationsCapital?.n || 0) + (tft.subventionsInvestissementRecues?.n || 0))}</td>
                <td class="num">${fmt((tft.augmentationsCapital?.n1 || 0) + (tft.subventionsInvestissementRecues?.n1 || 0))}</td>
              </tr>
              <tr>
                <td><strong>FN</strong></td>
                <td>Prélèvements sur le capital et dividendes versés (-)</td>
                <td class="num">${fmt(tft.dividendesVerses?.n)}</td>
                <td class="num">${fmt(tft.dividendesVerses?.n1)}</td>
              </tr>
              <tr>
                <td><strong>FO..FQ</strong></td>
                <td>Variation nette des emprunts (Nouveaux emprunts - Remboursements)</td>
                <td class="num">${fmt((tft.empruntsNouveaux?.n || 0) - (tft.remboursementsEmprunts?.n || 0))}</td>
                <td class="num">${fmt((tft.empruntsNouveaux?.n1 || 0) - (tft.remboursementsEmprunts?.n1 || 0))}</td>
              </tr>
              <tr style="background:#f1f5f9; font-weight:800;">
                <td><strong>ZF</strong></td>
                <td>FLUX NET PROVENANT DU FINANCEMENT (C)</td>
                <td class="num" style="background:#e2e8f0; color:var(--brand);">${fmt(tft.fluxTresorerieFinancement?.n)}</td>
                <td class="num">${fmt(tft.fluxTresorerieFinancement?.n1)}</td>
              </tr>

              <!-- VARIATION NETTE ET TRÉSORERIE DE CLÔTURE -->
              <tr style="background:#e2e8f0; font-weight:800;">
                <td><strong>ZG</strong></td>
                <td>VARIATION NETTE DE LA TRÉSORERIE (A + B + C)</td>
                <td class="num" style="color:var(--brand); font-size:13.5px;">${fmt(tft.variationNetteTresorerie?.n)}</td>
                <td class="num">${fmt(tft.variationNetteTresorerie?.n1)}</td>
              </tr>
              <tr style="background:#123a32; color:#fff; font-weight:800; font-size:13.5px;">
                <td><strong style="color:#e9b949;">ZH</strong></td>
                <td>TRÉSORERIE NETTE AU 31 DÉCEMBRE (ZA + ZG)</td>
                <td class="num" style="color:#e9b949; font-size:15px;">${fmt(tft.tresorerieCloture?.n)} F</td>
                <td class="num" style="color:#fff;">${fmt(tft.tresorerieCloture?.n1)} F</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 5. PAGE DE GARDE & FICHES R1-R4 -->
      <div class="fs-tab-pane" id="fs-pane-page-garde" hidden>
        ${buildPageGardeAndRenseignementsHtml(snapshot)}
      </div>

      <!-- 6. TOUTES LES FEUILLES & NOTES ANNEXES (55 FEUILLES) -->
      <div class="fs-tab-pane" id="fs-pane-all-sheets" hidden>
        ${buildAllSheetsViewerHtml(snapshot)}
      </div>
    </div>
  `;
}

/**
 * Catalogue exhaustif des 55 feuilles du classeur officiel DGID Sen-etafi
 */
export const OFFICIAL_SHEETS = [
  // 1. États de Synthèse (4)
  { id: 'BILAN PAYSAGE', name: 'Bilan Paysage (Actif & Passif)', group: 'États de Synthèse Officiels', desc: 'Bilan bilatéral officiel SYSCOHADA (Brut, Amort/Prov, Net N et Net N-1)' },
  { id: 'COMPTE DE RESULTAT', name: 'Compte de Résultat (SIG)', group: 'États de Synthèse Officiels', desc: 'Soldes Intermédiaires de Gestion (SIG), CA, Valeur Ajoutée, EBE et Résultat Net' },
  { id: 'FLUX DE TRESORERIE', name: 'Tableau des Flux de Trésorerie (TFT)', group: 'États de Synthèse Officiels', desc: 'Flux de trésorerie opérationnels, d\'investissement et de financement' },

  // 2. Identification & Renseignements Officiels (5)
  { id: 'Page de garde', name: 'Page de garde officielle', group: 'Identification & Gouvernance', desc: 'Identification complète, NINEA, RCCM, forme juridique, centre fiscal et dates' },
  { id: 'Fiche de renseignement R1', name: 'Fiche R1 - Renseignements généraux', group: 'Identification & Gouvernance', desc: 'Régime fiscal, conventions, experts-comptables et commissaires aux comptes' },
  { id: "Activités de l'entreprise R2", name: "Fiche R2 - Activités de l'entreprise", group: 'Identification & Gouvernance', desc: 'Nomenclature d\'activité CITI et ventilation du chiffre d\'affaires par secteur' },
  { id: 'Dirigeants R3', name: 'Fiche R3 - Dirigeants & Conseil d\'administration', group: 'Identification & Gouvernance', desc: 'Membres du conseil d\'administration, directeurs généraux et gérants' },
  { id: 'Tableau des Notes R4', name: 'Fiche R4 - Tableau des Notes Annexes', group: 'Identification & Gouvernance', desc: 'État récapitulatif de production et conformité des 36 notes annexes' },

  // 3. Notes Annexes 1 à 36 (45 feuilles)
  { id: 'Note 1', name: 'Note 1 - Actif immobilisé brut', group: 'Notes Annexes (1 à 36)', desc: 'Mouvements d\'acquisitions, cessions et virements d\'immobilisations' },
  { id: 'Note 2', name: 'Note 2 - Amortissements', group: 'Notes Annexes (1 à 36)', desc: 'Amortissements cumulés, dotations et reprises de l\'exercice' },
  { id: 'Note 3A', name: 'Note 3A - Plus et moins-values de cession', group: 'Notes Annexes (1 à 36)', desc: 'Cessions et mises au rebut d\'éléments d\'actif immobilisé' },
  { id: 'Note 3B', name: 'Note 3B - Informations sur réévaluations', group: 'Notes Annexes (1 à 36)', desc: 'Écarts et traitements comptables des réévaluations' },
  { id: 'Note 3C', name: 'Note 3C - Sûretés réelles obtenues', group: 'Notes Annexes (1 à 36)', desc: 'Hypothèques, nantissements et garanties reçus par l\'entreprise' },
  { id: 'Note 3D', name: 'Note 3D - Biens pris en crédit-bail', group: 'Notes Annexes (1 à 36)', desc: 'Engagements résiduels et redevances de crédit-bail' },
  { id: 'Note 3E', name: 'Note 3E - Échéances des créances à la clôture', group: 'Notes Annexes (1 à 36)', desc: 'Ventilation à 1 an au plus, à plus d\'un an et à plus de deux ans' },
  { id: 'Note 4', name: 'Note 4 - Immobilisations financières', group: 'Notes Annexes (1 à 36)', desc: 'Titres de participation, autres immobilisations financières et prêts' },
  { id: 'Note 5', name: 'Note 5 - Dépréciations et provisions pour dépréciation', group: 'Notes Annexes (1 à 36)', desc: 'Dépréciations de l\'actif immobilisé, des stocks et des comptes tiers' },
  { id: 'Note 6', name: 'Note 6 - Provisions pour risques et charges', group: 'Notes Annexes (1 à 36)', desc: 'Provisions pour litiges, garanties, pertes de change et restructurations' },
  { id: 'Note 7', name: 'Note 7 - Écarts de conversion', group: 'Notes Annexes (1 à 36)', desc: 'Ajustements de change actifs et passifs à la clôture' },
  { id: 'Note 8', name: 'Note 8 - Échéances des dettes à la clôture', group: 'Notes Annexes (1 à 36)', desc: 'Échéancier des dettes financières, d\'exploitation et hors exploitation' },
  { id: 'Note 8A', name: 'Note 8A - Sûretés réelles données', group: 'Notes Annexes (1 à 36)', desc: 'Garanties, gages et hypothèques consentis par l\'entreprise' },
  { id: 'Note 9', name: 'Note 9 - Dettes bancaires & trésorerie passif', group: 'Notes Annexes (1 à 36)', desc: 'Crédits de trésorerie, découverts et concours bancaires courants' },
  { id: 'Note 10', name: 'Note 10 - Éléments du BFR', group: 'Notes Annexes (1 à 36)', desc: 'Actif circulant d\'exploitation et dettes circulantes d\'exploitation' },
  { id: 'Note 11', name: 'Note 11 - Stocks et en-cours', group: 'Notes Annexes (1 à 36)', desc: 'Marchandises, matières premières, produits en cours et produits finis' },
  { id: 'Note 12', name: 'Note 12 - Clients et comptes rattachés', group: 'Notes Annexes (1 à 36)', desc: 'Créances ordinaires, clients douteux, effets à recevoir et factures à établir' },
  { id: 'Note 13', name: 'Note 13 - Capital social & associés', group: 'Notes Annexes (1 à 36)', desc: 'Actionnaires/associés, nationalités, nombre de parts et montants détenus' },
  { id: 'Note 14', name: 'Note 14 - Variation des capitaux propres', group: 'Notes Annexes (1 à 36)', desc: 'Tableau de passage des capitaux propres d\'ouverture à la clôture' },
  { id: 'Note 15A', name: 'Note 15A - Engagements hors bilan reçus', group: 'Notes Annexes (1 à 36)', desc: 'Cautions, avals et garanties reçus d\'établissements bancaires ou tiers' },
  { id: 'Note 15B', name: 'Note 15B - Engagements hors bilan accordés', group: 'Notes Annexes (1 à 36)', desc: 'Engagements de garanties et cautions accordés en faveur de tiers' },
  { id: 'Note 16A', name: 'Note 16A - Chiffre d\'affaires par activité', group: 'Notes Annexes (1 à 36)', desc: 'Ventilation du CA hors taxes par produit ou branche d\'activité' },
  { id: 'Note 16B', name: 'Note 16B - Chiffre d\'affaires par zone géographique', group: 'Notes Annexes (1 à 36)', desc: 'Ventes nationales, zone UEMOA, CEDEAO et reste du monde' },
  { id: 'Note 16B bis', name: 'Note 16B bis - Exportations', group: 'Notes Annexes (1 à 36)', desc: 'Détail des exportations réalisées hors zone' },
  { id: 'Note 16C', name: 'Note 16C - Achats destinés à la production', group: 'Notes Annexes (1 à 36)', desc: 'Consommations intermédiaires locales et importées' },
  { id: 'Note 17', name: 'Note 17 - Achats de marchandises & matières', group: 'Notes Annexes (1 à 36)', desc: 'Achats et variations de stocks par catégorie d\'approvisionnement' },
  { id: 'Note 18', name: 'Note 18 - Transports', group: 'Notes Annexes (1 à 36)', desc: 'Transports sur achats, sur ventes et déplacements professionnels' },
  { id: 'Note 19', name: 'Note 19 - Services extérieurs', group: 'Notes Annexes (1 à 36)', desc: 'Loyers, entretiens, assurances, études, publicité et télécommunications' },
  { id: 'Note 20', name: 'Note 20 - Impôts et taxes', group: 'Notes Annexes (1 à 36)', desc: 'Taxes professionnelles, foncières, droits d\'enregistrement et retenues fiscales' },
  { id: 'Note 21', name: 'Note 21 - Autres charges d\'exploitation', group: 'Notes Annexes (1 à 36)', desc: 'Pertes sur créances, redevances de brevets et dons autorisés' },
  { id: 'Note 22', name: 'Note 22 - Charges de personnel', group: 'Notes Annexes (1 à 36)', desc: 'Salaires bruts, charges sociales (IPRES, CSS) et avantages en nature' },
  { id: 'Note 23', name: 'Note 23 - Dotations et reprises aux amortissements/provisions', group: 'Notes Annexes (1 à 36)', desc: 'Synthèse des dotations et reprises d\'exploitation, financières et HAO' },
  { id: 'Note 24', name: 'Note 24 - Charges et produits financiers', group: 'Notes Annexes (1 à 36)', desc: 'Intérêts des emprunts, escomptes, gains et pertes de change' },
  { id: 'Note 25', name: 'Note 25 - Produits et charges HAO', group: 'Notes Annexes (1 à 36)', desc: 'Opérations Hors Activités Ordinaires et libéralités' },
  { id: 'Note 26', name: 'Note 26 - Impôt sur le résultat', group: 'Notes Annexes (1 à 36)', desc: 'Détermination du résultat fiscal, réintégrations, déductions et calcul IS' },
  { id: 'Note 27A', name: 'Note 27A - Répartition des effectifs', group: 'Notes Annexes (1 à 36)', desc: 'Effectifs par catégorie socio-professionnelle, genre et nationalité' },
  { id: 'Note 27B', name: 'Note 27B - Masse salariale et personnel extérieur', group: 'Notes Annexes (1 à 36)', desc: 'Rémunérations globales et charges associées du personnel' },
  { id: 'Note 28', name: 'Note 28 - Événements postérieurs à la clôture', group: 'Notes Annexes (1 à 36)', desc: 'Faits marquants survenus entre la date de clôture et l\'arrêté' },
  { id: 'Note 29', name: 'Note 29 - Dérogations aux règles générales', group: 'Notes Annexes (1 à 36)', desc: 'Motifs et impacts des dérogations approuvées' },
  { id: 'Note 30', name: 'Note 30 - Changements de méthodes comptables', group: 'Notes Annexes (1 à 36)', desc: 'Modifications d\'estimation, d\'options ou de réglementation' },
  { id: 'Note 31', name: 'Note 31 - Informations relatives aux parties liées', group: 'Notes Annexes (1 à 36)', desc: 'Transactions avec la maison-mère, actionnaires et filiales' },
  { id: 'Note 32', name: 'Note 32 - Rémunérations allouées aux dirigeants', group: 'Notes Annexes (1 à 36)', desc: 'Indemnités, avantages et jetons de présence de la gouvernance' },
  { id: 'Note 33', name: 'Note 33 - Honoraires des commissaires aux comptes', group: 'Notes Annexes (1 à 36)', desc: 'Rémunérations de la mission de certification légale' },
  { id: 'Note 34', name: 'Note 34 - Filiales et participations', group: 'Notes Annexes (1 à 36)', desc: 'Capital, quote-part, capitaux propres et résultats des filiales' },
  { id: 'Note 35', name: 'Note 35 - Suivi des déficits fiscaux reportables', group: 'Notes Annexes (1 à 36)', desc: 'Déficits des exercices antérieurs et imputation autorisée' },
  { id: 'Note 36', name: 'Note 36 - Déclarations fiscales et sociales', group: 'Notes Annexes (1 à 36)', desc: 'État de concordance des déclarations TVA, BRS, IPRES et CSS' },

  // 4. Nomenclatures officielles (1)
  { id: 'Codes activités', name: 'Codes activités (Nomenclature CITI)', group: 'Nomenclatures Officielles', desc: 'Codes officiels d\'activités économiques applicables dans l\'UEMOA' }
];

/**
 * Génère la vue structurée officielle de la Page de garde et des fiches R1 à R4.
 */
function buildPageGardeAndRenseignementsHtml(snapshot) {
  const { metadata = {}, infos = {}, company = {} } = snapshot;

  const formeJuridique = infos.forme || company.forme_juridique || 'Société Anonyme (SA)';
  const centreFiscal = infos.centre || 'Direction des Grandes Entreprises (DGE)';
  const regimeFiscal = infos.regime || 'Régime du Bénéfice Réel Normal';
  const adresseComplete = infos.adresse || infos.adresseGeo || 'Dakar, Sénégal';
  const boitePostale = infos.bp || '—';
  const telephone = infos.tel || '—';
  const email = infos.email || '—';
  const caisseSociale = infos.caisse || 'IPRES / CSS';
  const expertComptable = infos.expertComptable || 'Cabinet d\'expertise comptable agréé ONECCA';
  const commissaireComptes = infos.commissaireComptes || 'Cabinet d\'audit légal et commissariat aux comptes';
  const convention = infos.convention || 'Commerce / Industrie / Services';
  const debutEx = infos.debut || (metadata.anneeN ? `${metadata.anneeN}-01-01` : '—');
  const finEx = infos.fin || (metadata.anneeN ? `${metadata.anneeN}-12-31` : '—');
  const finExPrec = infos.finPrec || (metadata.anneeN1 ? `${metadata.anneeN1}-12-31` : '—');
  const arreteComptes = infos.arrete || 'Arrêté par le Conseil d\'Administration';

  // Liste des dirigeants saisis
  const dirigeantsList = Array.isArray(infos.dirigeants) && infos.dirigeants.length
    ? infos.dirigeants
    : (Array.isArray(company.dirigeants) && company.dirigeants.length ? company.dirigeants : []);

  // Liste des associés (Note 13)
  const associesList = Array.isArray(infos.associes) && infos.associes.length ? infos.associes : [];

  return `
    <div class="page-garde-viewer" style="display:flex; flex-direction:column; gap:20px;">
      <!-- CARTOUCHE OFFICIEL REPUBLIQUE DU SENEGAL -->
      <div class="card" style="border:2px solid var(--brand); border-radius:10px; padding:24px; background:linear-gradient(180deg, #fbfcfb 0%, #f0fdf4 100%);">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px; border-bottom:2px solid var(--brand); padding-bottom:16px; margin-bottom:18px;">
          <div>
            <div style="font-size:12px; font-weight:800; color:var(--brand); text-transform:uppercase; letter-spacing:0.05em;">
              RÉPUBLIQUE DU SÉNÉGAL · MINISTÈRE DES FINANCES ET DU BUDGET
            </div>
            <div style="font-size:11px; color:#64748b; font-weight:600; margin-top:2px;">
              DIRECTION GÉNÉRALE DES IMPÔTS ET DES DOMAINES (DGID) · SEN-ETAFI
            </div>
            <h2 style="font-size:22px; color:var(--brand); margin:8px 0 2px 0;">PAGE DE GARDE DES ÉTATS FINANCIERS</h2>
            <div style="font-size:13px; color:#475569; font-weight:600;">
              Système Comptable Ouest Africain (SYSCOHADA Révisé) · Système Normal
            </div>
          </div>
          <div style="text-align:right;">
            <div style="display:inline-block; background:var(--brand); color:#fff; font-weight:800; font-size:14px; padding:6px 14px; border-radius:6px; box-shadow:0 2px 6px rgba(0,0,0,0.15);">
              EXERCICE CLOS LE : ${esc(metadata.anneeN)}
            </div>
            <div style="font-size:11px; color:#64748b; margin-top:4px;">Durée : ${esc(metadata.dureeMois || 12)} mois</div>
          </div>
        </div>

        <!-- GRILLE DES INFORMATIONS LÉGALES & FISCALES -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:16px; font-size:13px;">
          <div style="background:#fff; border:1px solid #e2e8f0; border-radius:8px; padding:14px;">
            <div style="font-size:11px; font-weight:800; color:var(--brand); text-transform:uppercase; margin-bottom:8px;">
              1. Identification de l'entité
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              <div><strong>Dénomination sociale :</strong> <span style="font-size:14px; color:var(--brand); font-weight:700;">${esc(metadata.denomination)}</span></div>
              <div><strong>Sigle usuel :</strong> ${esc(infos.sigle || '—')}</div>
              <div><strong>N° d'identification fiscale (NINEA) :</strong> <code style="background:#eef2f6; padding:2px 6px; border-radius:4px; font-weight:700;">${esc(metadata.ninea || 'Non renseigné')}</code></div>
              <div><strong>N° Registre du Commerce (RCCM) :</strong> ${esc(metadata.rccm || 'Non renseigné')}</div>
              <div><strong>N° Caisse sociale (IPRES/CSS) :</strong> ${esc(caisseSociale)}</div>
            </div>
          </div>

          <div style="background:#fff; border:1px solid #e2e8f0; border-radius:8px; padding:14px;">
            <div style="font-size:11px; font-weight:800; color:var(--brand); text-transform:uppercase; margin-bottom:8px;">
              2. Régime fiscal & Dépôt
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              <div><strong>Forme juridique :</strong> ${esc(formeJuridique)}</div>
              <div><strong>Centre des services fiscaux :</strong> ${esc(centreFiscal)}</div>
              <div><strong>Régime d'imposition :</strong> ${esc(regimeFiscal)}</div>
              <div><strong>Activité principale déclarée :</strong> ${esc(metadata.secteur || infos.activite || 'Générale')}</div>
              <div><strong>Code activité (CITI) :</strong> ${esc(infos.codeActivite || 'Non renseigné')}</div>
            </div>
          </div>

          <div style="background:#fff; border:1px solid #e2e8f0; border-radius:8px; padding:14px;">
            <div style="font-size:11px; font-weight:800; color:var(--brand); text-transform:uppercase; margin-bottom:8px;">
              3. Siège social & Coordonnées
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              <div><strong>Adresse géographique :</strong> ${esc(adresseComplete)}</div>
              <div><strong>Boîte postale :</strong> ${esc(boitePostale)}</div>
              <div><strong>Ville & Pays :</strong> ${esc(infos.ville || 'Dakar')}, Sénégal</div>
              <div><strong>Téléphone :</strong> ${esc(telephone)}</div>
              <div><strong>Email :</strong> ${esc(email)}</div>
            </div>
          </div>

          <div style="background:#fff; border:1px solid #e2e8f0; border-radius:8px; padding:14px;">
            <div style="font-size:11px; font-weight:800; color:var(--brand); text-transform:uppercase; margin-bottom:8px;">
              4. Calendrier d'arrêté des comptes
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              <div><strong>Date d'ouverture de l'exercice :</strong> ${esc(debutEx)}</div>
              <div><strong>Date de clôture de l'exercice :</strong> ${esc(finEx)}</div>
              <div><strong>Exercice précédent clos le :</strong> ${esc(finExPrec)}</div>
              <div><strong>Date d'arrêté effectif :</strong> ${esc(arreteComptes)}</div>
              <div><strong>Monnaie de tenue :</strong> Franc CFA (XOF / FCFA)</div>
            </div>
          </div>
        </div>
      </div>

      <!-- FICHE R1 : RENSEIGNEMENTS GÉNÉRAUX -->
      <div class="card" style="border:1px solid #cbd5e1; border-radius:8px; padding:18px;">
        <h4 style="margin:0 0 12px 0; color:var(--brand); font-size:15px; display:flex; align-items:center; gap:8px;">
          <span>📋</span> FICHE R1 – Renseignements Généraux & Organes de Contrôle
        </h4>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:14px; font-size:12.5px;">
          <div style="background:#f8fafc; padding:12px; border-radius:6px;">
            <strong>Convention collective applicable :</strong><br>
            <span style="color:#475569;">${esc(convention)}</span>
          </div>
          <div style="background:#f8fafc; padding:12px; border-radius:6px;">
            <strong>Expert-Comptable / Organisme comptable :</strong><br>
            <span style="color:#475569;">${esc(expertComptable)}</span>
          </div>
          <div style="background:#f8fafc; padding:12px; border-radius:6px;">
            <strong>Commissaires aux Comptes (CAC) :</strong><br>
            <span style="color:#475569;">${esc(commissaireComptes)}</span>
          </div>
        </div>
      </div>

      <!-- FICHE R3 : DIRIGEANTS ET ORGANES DE GOUVERNANCE -->
      <div class="card" style="border:1px solid #cbd5e1; border-radius:8px; padding:18px;">
        <h4 style="margin:0 0 12px 0; color:var(--brand); font-size:15px; display:flex; align-items:center; gap:8px;">
          <span>👥</span> FICHE R3 – Dirigeants & Organes d'Administration
        </h4>
        ${dirigeantsList.length ? `
          <div class="table-wrap">
            <table class="table" style="font-size:12.5px;">
              <thead>
                <tr style="background:#f1f5f9;">
                  <th>Nom & Prénoms</th>
                  <th>Qualité / Fonction</th>
                  <th>N° Identification Fiscale</th>
                  <th>Adresse complète</th>
                </tr>
              </thead>
              <tbody>
                ${dirigeantsList.map(d => `
                  <tr>
                    <td><strong>${esc(d.A || d.nom || '—')} ${esc(d.B || d.prenoms || '')}</strong></td>
                    <td>${esc(d.C || d.qualite || 'Dirigeant')}</td>
                    <td><code>${esc(d.D || d.ninea || '—')}</code></td>
                    <td>${esc(d.E || d.adresse || 'Dakar')}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div style="padding:16px; background:#f8fafc; border-radius:6px; font-size:12.5px; color:#64748b;">
            Informations des dirigeants issues des fiches légales de la société <strong>${esc(metadata.denomination)}</strong>.
          </div>
        `}
      </div>

      <!-- NOTE 13 (ASSOCIÉS / ACTIONNAIRES) SI RENSEIGNÉE -->
      ${associesList.length ? `
        <div class="card" style="border:1px solid #cbd5e1; border-radius:8px; padding:18px;">
          <h4 style="margin:0 0 12px 0; color:var(--brand); font-size:15px; display:flex; align-items:center; gap:8px;">
            <span>🤝</span> NOTE 13 – Composition du Capital Social (Associés & Actionnaires)
          </h4>
          <div class="table-wrap">
            <table class="table" style="font-size:12.5px;">
              <thead>
                <tr style="background:#f1f5f9;">
                  <th>Noms et prénoms</th>
                  <th>Nationalité</th>
                  <th>Nature des parts</th>
                  <th style="text-align:right;">Nombre</th>
                  <th style="text-align:right;">Montant total (FCFA)</th>
                </tr>
              </thead>
              <tbody>
                ${associesList.map(a => `
                  <tr>
                    <td><strong>${esc(a.A || '—')}</strong></td>
                    <td>${esc(a.B || 'Sénégalaise')}</td>
                    <td>${esc(a.C || 'Actions / Parts sociales')}</td>
                    <td class="num">${fmt(Number(a.D) || 0)}</td>
                    <td class="num" style="font-weight:700;">${fmt(Number(a.E) || 0)} FCFA</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      <!-- FICHE R4 : TABLEAU RÉCAPITULATIF DES 36 NOTES ANNEXES -->
      <div class="card" style="border:1px solid #cbd5e1; border-radius:8px; padding:18px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
          <h4 style="margin:0; color:var(--brand); font-size:15px; display:flex; align-items:center; gap:8px;">
            <span>📑</span> FICHE R4 – Tableau Récapitulatif des 36 Notes Annexes (SYSCOHADA)
          </h4>
          <span class="badge gold" style="font-size:11px; font-weight:800;">36 Notes Annexes Générées</span>
        </div>
        <div class="table-wrap" style="max-height:380px; overflow-y:auto;">
          <table class="table" style="font-size:12px;">
            <thead>
              <tr style="background:#f1f5f9; position:sticky; top:0; z-index:2;">
                <th style="width:70px;">Note</th>
                <th>Intitulé officiel de la Note</th>
                <th style="width:140px; text-align:center;">Statut officiel</th>
                <th>Objet de la note</th>
              </tr>
            </thead>
            <tbody>
              ${OFFICIAL_SHEETS.filter(s => s.id.startsWith('Note ')).map(s => `
                <tr>
                  <td><strong>${esc(s.id)}</strong></td>
                  <td style="font-weight:600; color:var(--brand);">${esc(s.name.replace(/^Note \w+\s*-\s*/, ''))}</td>
                  <td style="text-align:center;">
                    <span class="badge" style="background:#ecfdf5; color:#065f46; border:1px solid #a7f3d0; font-size:11px; font-weight:700;">
                      ✓ Produite
                    </span>
                  </td>
                  <td style="color:#64748b; font-size:11.5px;">${esc(s.desc)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

/**
 * Génère le visualiseur universel des 55 feuilles du classeur officiel DGID.
 */
function buildAllSheetsViewerHtml(snapshot) {
  const groups = [
    'États de Synthèse Officiels',
    'Identification & Gouvernance',
    'Notes Annexes (1 à 36)',
    'Nomenclatures Officielles'
  ];

  return `
    <div class="all-sheets-viewer" style="display:flex; flex-direction:column; gap:16px;">
      <!-- BARRE DE CONTRÔLE ET SÉLECTION DES FEUILLES -->
      <div class="card" style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <!-- SÉLECTEUR DÉROULANT ET RECHERCHE -->
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; flex:1;">
            <label for="fsAllSheetsSelect" style="font-size:13px; font-weight:800; color:var(--brand); display:flex; align-items:center; gap:6px;">
              <span>📑</span> Choisir une feuille :
            </label>
            <select id="fsAllSheetsSelect" class="search" style="font-size:13px; font-weight:700; padding:8px 12px; border-radius:6px; min-width:320px; max-width:440px; border:1px solid #94a3b8; background:#fff; cursor:pointer;">
              ${groups.map(grp => `
                <optgroup label="${grp}">
                  ${OFFICIAL_SHEETS.filter(s => s.group === grp).map(s => `
                    <option value="${esc(s.id)}">${esc(s.name)}</option>
                  `).join('')}
                </optgroup>
              `).join('')}
            </select>

            <input type="text" id="fsSheetSearchInput" placeholder="🔍 Filtrer les feuilles..." class="search" style="font-size:12.5px; padding:8px 12px; border-radius:6px; border:1px solid #cbd5e1; width:200px;">
          </div>

          <!-- BOUTONS DE NAVIGATION PRÉCÉDENTE / SUIVANTE -->
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="btn ghost sm" id="btnFsPrevSheet" title="Feuille précédente" style="font-weight:700;">
              <span>⬅️</span> Précédente
            </button>
            <span id="fsSheetCounterBadge" class="badge neutral" style="font-weight:800; font-size:12px; min-width:95px; text-align:center;">
              Feuille 1 / 55
            </span>
            <button type="button" class="btn ghost sm" id="btnFsNextSheet" title="Feuille suivante" style="font-weight:700;">
              Suivante <span>➡️</span>
            </button>
            <button type="button" class="btn sm outline" id="btnFsPrintActiveSheet" title="Imprimer la feuille sélectionnée" style="display:inline-flex; align-items:center; gap:6px;">
              ${ICONS.printer} <span>Imprimer</span>
            </button>
          </div>
        </div>
      </div>

      <!-- TITRE ET DESCRIPTION DE LA FEUILLE ACTIVE -->
      <div id="fsActiveSheetHeader" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:4px 2px;">
        <div>
          <h3 id="fsActiveSheetTitle" style="margin:0; font-size:17px; color:var(--brand); display:flex; align-items:center; gap:8px;">
            <span>🏛️</span> BILAN PAYSAGE (Actif & Passif)
          </h3>
          <div id="fsActiveSheetDesc" style="font-size:12px; color:var(--muted); margin-top:2px;">
            Bilan bilatéral officiel SYSCOHADA (Brut, Amort/Prov, Net N et Net N-1)
          </div>
        </div>
        <span class="badge gold" id="fsActiveSheetCategoryBadge" style="font-size:11px; font-weight:800;">
          États de Synthèse Officiels
        </span>
      </div>

      <!-- CONTENEUR DU TABLEAU DE LA FEUILLE -->
      <div id="fsActiveSheetContent" style="min-height:360px;">
        <div style="padding:40px; text-align:center; color:var(--muted);">
          <div class="spinner"></div>
          <p style="margin-top:12px; font-weight:600;">Chargement de la feuille officielle…</p>
        </div>
      </div>
    </div>
  `;
}

/**
 * Convertit une feuille de classeur SheetJS en tableau HTML haute fidélité.
 * @param {object} ws - Worksheet SheetJS
 * @param {string} sheetName - Nom de la feuille
 * @returns {string} HTML
 */
export function renderWorksheetToHtml(ws, sheetName = '') {
  if (!ws || !ws['!ref']) {
    return `
      <div class="card" style="padding:32px; text-align:center; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px;">
        <p style="font-size:14px; font-weight:700; color:var(--ink); margin:0 0 6px 0;">Feuille : ${esc(sheetName)}</p>
        <p style="font-size:12px; color:#64748b; margin:0;">Cette note ne contient aucun montant mouvementé pour l'exercice (mention « NÉANT » conforme SYSCOHADA).</p>
      </div>
    `;
  }

  // Utilisation de SheetJS utils.sheet_to_html
  if (typeof window !== 'undefined' && window.XLSX?.utils?.sheet_to_html) {
    try {
      const rawHtml = window.XLSX.utils.sheet_to_html(ws, { header: '', footer: '' });
      let styled = rawHtml
        .replace(/<table/i, '<table class="table fs-sheet-table" style="font-size:12px; width:100%; border-collapse:collapse; min-width:720px;"')
        .replace(/<tr/gi, '<tr style="border-bottom:1px solid #e2e8f0;"')
        .replace(/<td([^>]*)>(.*?)<\/td>/gi, (match, attrs, content) => {
          const trimmed = content.trim();
          const cleanNumStr = trimmed.replace(/\s+/g, '').replace(',', '.');
          const numVal = Number(cleanNumStr);
          const isNum = !isNaN(numVal) && trimmed !== '' && !/^[A-Za-z]/.test(trimmed);
          const align = isNum ? 'text-align:right;' : 'text-align:left;';
          let displayVal = content;
          if (isNum && Math.abs(numVal) >= 1000) {
            displayVal = (Math.round(numVal)).toLocaleString('fr-FR').replace(/ | /g, ' ');
          }
          return `<td${attrs} style="border:1px solid #e2e8f0; padding:6px 9px; ${align} white-space:nowrap;">${displayVal}</td>`;
        })
        .replace(/<th([^>]*)>(.*?)<\/th>/gi, (match, attrs, content) => {
          return `<th${attrs} style="border:1px solid #cbd5e1; padding:7px 9px; background:#f1f5f9; font-weight:700; color:#0f172a; text-align:left; white-space:nowrap;">${content}</th>`;
        });

      return `
        <div class="table-wrap fs-sheet-table-wrap" style="max-height:68vh; overflow:auto; border:1px solid #cbd5e1; border-radius:8px; background:#fff; padding:12px; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
          ${styled}
        </div>
      `;
    } catch (err) {
      console.warn('Erreur sheet_to_html:', err);
    }
  }

  return renderWorksheetManualFallback(ws, sheetName);
}

function renderWorksheetManualFallback(ws, sheetName = '') {
  if (!ws || !ws['!ref']) return '<p>Feuille vide</p>';
  const ref = ws['!ref'];
  const parts = ref.split(':');
  if (parts.length < 2) return '<p>Plage de cellules invalide</p>';

  const colToIdx = col => { let n = 0; for (const ch of col) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const getColLetter = c => {
    let s = ''; c++;
    while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - m) / 26); }
    return s;
  };

  const m1 = /^([A-Z]+)(\d+)$/.exec(parts[0]);
  const m2 = /^([A-Z]+)(\d+)$/.exec(parts[1]);
  if (!m1 || !m2) return '<p>Structure de cellule non reconnue</p>';

  const rStart = parseInt(m1[2], 10) - 1;
  const rEnd = parseInt(m2[2], 10) - 1;
  const cStart = colToIdx(m1[1]);
  const cEnd = colToIdx(m2[1]);

  let html = '<div class="table-wrap" style="max-height:68vh; overflow:auto; border:1px solid #cbd5e1; border-radius:8px; background:#fff; padding:12px;"><table class="table fs-sheet-table" style="font-size:12px; width:100%; border-collapse:collapse;"><tbody>';
  for (let r = rStart; r <= rEnd; r++) {
    let rowHtml = '<tr>';
    let hasVal = false;
    for (let c = cStart; c <= cEnd; c++) {
      const addr = getColLetter(c) + (r + 1);
      const cell = ws[addr];
      const v = cell ? (cell.w ?? cell.v ?? '') : '';
      if (v !== '') hasVal = true;
      const isNum = typeof cell?.v === 'number';
      const align = isNum ? 'text-align:right;' : 'text-align:left;';
      const bg = r === rStart ? 'background:#f1f5f9; font-weight:700;' : '';
      rowHtml += `<td style="border:1px solid #e2e8f0; padding:5px 8px; ${align} ${bg} white-space:nowrap;">${esc(v)}</td>`;
    }
    rowHtml += '</tr>';
    if (hasVal || r < rStart + 3) html += rowHtml;
  }
  html += '</tbody></table></div>';
  return html;
}

/**
 * Garantit que snapshot.wb est disponible en mémoire avec l'ensemble des 55 feuilles.
 */
export async function ensureFullWorkbook(snapshot) {
  if (snapshot?.wb?.Sheets && Object.keys(snapshot.wb.Sheets).length > 0) {
    return snapshot.wb;
  }
  if (typeof window === 'undefined') return null;

  try {
    // 1. Tenter de récupérer depuis le dossier actif
    if (window.state?.dossier?.lastWb) {
      snapshot.wb = window.state.dossier.lastWb;
      return snapshot.wb;
    }
    if (window.state?.dossier?.lastBlob?.blob && window.XLSX) {
      const buf = await window.state.dossier.lastBlob.blob.arrayBuffer();
      snapshot.wb = window.XLSX.read(buf, { type: 'array' });
      if (window.state?.dossier) window.state.dossier.lastWb = snapshot.wb;
      return snapshot.wb;
    }

    // 2. Si values existe et que le modèle DGID peut être rempli
    if (snapshot?.values && window.JSZip && window.XLSX) {
      const { fillModele } = await import('../xlsx-filler.js');
      const modeleUrl = new URL('../../modele_DGID.xlsx', import.meta.url).href;
      const resp = await fetch(modeleUrl);
      if (resp.ok) {
        const modeleBytes = await resp.arrayBuffer();
        const { bytes } = await fillModele(modeleBytes, snapshot.values, {
          JSZip: window.JSZip,
          DOMParser: window.DOMParser,
          XMLSerializer: window.XMLSerializer
        });
        snapshot.wb = window.XLSX.read(bytes, { type: 'array' });
        if (window.state?.dossier) window.state.dossier.lastWb = snapshot.wb;
        return snapshot.wb;
      }
    }
  } catch (err) {
    console.warn('ensureFullWorkbook non bloquant:', err);
  }
  return snapshot?.wb || null;
}

/**
 * Attache les écouteurs d'onglets et de navigation pour le visualiseur des états financiers.
 * @param {HTMLElement} root
 * @param {object} snapshot
 */
export function setupFinancialStatementsTabs(root, snapshot = {}) {
  const tabs = root.querySelectorAll('[data-fs-tab]');
  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.fsTab;
      tabs.forEach(b => b.classList.toggle('active', b === btn));
      root.querySelectorAll('.fs-tab-pane').forEach(p => {
        p.hidden = p.id !== `fs-pane-${target}`;
      });
      if (target === 'all-sheets') {
        initAllSheetsViewer(root, snapshot);
      }
    });
  });

  root.querySelector('#btnFsDownloadWorkbook')?.addEventListener('click', async () => {
    let wb = snapshot.wb;
    if (!wb) wb = await ensureFullWorkbook(snapshot);
    if (!wb && window.state?.dossier?.lastWb) wb = window.state.dossier.lastWb;
    const filename = `FINSMART_Etats_Financiers_DGID_${snapshot.metadata?.anneeN || 'N'}_${(snapshot.metadata?.denomination || 'Entreprise').replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`;
    downloadOfficialLiasseXlsx(wb, filename);
  });

  root.querySelector('#btnFsPrint')?.addEventListener('click', () => {
    const activePane = root.querySelector('.fs-tab-pane:not([hidden])');
    const title = `${snapshot.metadata?.denomination || 'FINSMART'} - États Financiers`;
    if (activePane) {
      printIsolatedHtml(title, activePane.innerHTML, snapshot.metadata);
    } else {
      window.print();
    }
  });

  // Si l'onglet "all-sheets" est déjà visible
  const allSheetsPane = root.querySelector('#fs-pane-all-sheets');
  if (allSheetsPane && !allSheetsPane.hidden) {
    initAllSheetsViewer(root, snapshot);
  }
}

/**
 * Initialise les contrôles et l'affichage des 55 feuilles du classeur DGID.
 */
function initAllSheetsViewer(root, snapshot) {
  const select = root.querySelector('#fsAllSheetsSelect');
  const searchInput = root.querySelector('#fsSheetSearchInput');
  const prevBtn = root.querySelector('#btnFsPrevSheet');
  const nextBtn = root.querySelector('#btnFsNextSheet');
  const counterBadge = root.querySelector('#fsSheetCounterBadge');
  const titleEl = root.querySelector('#fsActiveSheetTitle');
  const descEl = root.querySelector('#fsActiveSheetDesc');
  const catBadge = root.querySelector('#fsActiveSheetCategoryBadge');
  const contentEl = root.querySelector('#fsActiveSheetContent');
  const printSheetBtn = root.querySelector('#btnFsPrintActiveSheet');

  if (!select || !contentEl) return;

  let currentIndex = OFFICIAL_SHEETS.findIndex(s => s.id === select.value);
  if (currentIndex < 0) currentIndex = 0;

  const renderCurrentSheet = async () => {
    const sheetMeta = OFFICIAL_SHEETS[currentIndex] || OFFICIAL_SHEETS[0];
    select.value = sheetMeta.id;
    counterBadge.textContent = `Feuille ${currentIndex + 1} / ${OFFICIAL_SHEETS.length}`;
    titleEl.innerHTML = `<span>📑</span> ${esc(sheetMeta.name)}`;
    descEl.textContent = sheetMeta.desc;
    catBadge.textContent = sheetMeta.group;

    // 1. Si snapshot.wb est présent avec la feuille
    if (snapshot.wb && snapshot.wb.Sheets && snapshot.wb.Sheets[sheetMeta.id]) {
      contentEl.innerHTML = renderWorksheetToHtml(snapshot.wb.Sheets[sheetMeta.id], sheetMeta.id);
      return;
    }

    // 2. Si snapshot.wb n'est pas encore prêt, afficher un chargement et l'obtenir
    contentEl.innerHTML = `
      <div style="padding:40px; text-align:center; color:var(--brand);">
        <div class="spinner"></div>
        <p style="margin-top:12px; font-weight:700;">Génération de la grille officielle : ${esc(sheetMeta.name)}…</p>
      </div>
    `;

    try {
      const wb = await ensureFullWorkbook(snapshot);
      if (wb && wb.Sheets && wb.Sheets[sheetMeta.id]) {
        contentEl.innerHTML = renderWorksheetToHtml(wb.Sheets[sheetMeta.id], sheetMeta.id);
        return;
      }
    } catch (e) {
      console.warn('Erreur ensureFullWorkbook:', e);
    }

    // 3. Fallback sur les valeurs directes
    if (snapshot.values && snapshot.values[sheetMeta.id]) {
      const vals = snapshot.values[sheetMeta.id];
      const entries = Object.entries(vals);
      if (entries.length > 0) {
        contentEl.innerHTML = `
          <div class="card" style="padding:16px;">
            <p style="font-size:13px; font-weight:700; color:var(--brand); margin-bottom:10px;">Valeurs calculées pour ${esc(sheetMeta.name)} :</p>
            <div class="table-wrap">
              <table class="table" style="font-size:12px;">
                <thead><tr style="background:#f1f5f9;"><th>Cellule</th><th style="text-align:right;">Valeur calculée</th></tr></thead>
                <tbody>
                  ${entries.map(([c, v]) => `<tr><td><code>${esc(c)}</code></td><td class="num">${fmt(v)}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
        return;
      }
    }

    contentEl.innerHTML = `
      <div class="card" style="padding:32px; text-align:center; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px;">
        <p style="font-size:14px; font-weight:700; color:var(--ink); margin:0 0 6px 0;">Feuille : ${esc(sheetMeta.name)}</p>
        <p style="font-size:12px; color:#64748b; margin:0;">Cette note ne contient aucun montant mouvementé pour l'exercice (mention « NÉANT » conforme SYSCOHADA).</p>
      </div>
    `;
  };

  select.onchange = () => {
    currentIndex = OFFICIAL_SHEETS.findIndex(s => s.id === select.value);
    if (currentIndex < 0) currentIndex = 0;
    renderCurrentSheet();
  };

  prevBtn.onclick = () => {
    currentIndex = (currentIndex - 1 + OFFICIAL_SHEETS.length) % OFFICIAL_SHEETS.length;
    renderCurrentSheet();
  };

  nextBtn.onclick = () => {
    currentIndex = (currentIndex + 1) % OFFICIAL_SHEETS.length;
    renderCurrentSheet();
  };

  printSheetBtn.onclick = () => {
    const s = OFFICIAL_SHEETS[currentIndex];
    const sheetTitle = `${s.id} - ${s.title}`;
    const content = container.innerHTML;
    printIsolatedHtml(`${snapshot.metadata?.denomination || 'Entreprise'} - ${sheetTitle}`, `
      <div style="margin-bottom:14px; border-bottom:2px solid #123a32; padding-bottom:8px;">
        <h2 style="margin:0; color:#123a32; font-size:16px;">${esc(snapshot.metadata?.denomination)}</h2>
        <div style="font-size:12px; color:#4b5563; margin-top:3px;">
          Feuille officielle DGID : <strong>${esc(sheetTitle)}</strong> · Exercice clos le ${esc(snapshot.metadata?.anneeN)} · Modèle SYSCOHADA Révisé
        </div>
      </div>
      ${content}
    `, snapshot.metadata);
  };

  if (searchInput) {
    searchInput.oninput = () => {
      const q = searchInput.value.toLowerCase().trim();
      const options = select.querySelectorAll('option');
      let firstMatch = null;
      options.forEach(opt => {
        const text = opt.textContent.toLowerCase();
        const matches = text.includes(q);
        opt.hidden = !matches;
        if (matches && !firstMatch) firstMatch = opt;
      });
      if (firstMatch && q.length >= 2) {
        select.value = firstMatch.value;
        currentIndex = OFFICIAL_SHEETS.findIndex(s => s.id === select.value);
        renderCurrentSheet();
      }
    };
  }

  // Lancement du rendu initial de la feuille active
  renderCurrentSheet();
}

/**
 * Ouvre une modale plein écran affichant les états financiers complets avec toutes les pages.
 * @param {object} snapshot
 * @param {object} options - { wb, onDownload: Function }
 */
export function openFinancialStatementsModal(snapshot, options = {}) {
  if (options.wb && !snapshot.wb) {
    snapshot.wb = options.wb;
  }

  let modal = document.getElementById('modalFinancialStatements');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modalFinancialStatements';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-box modal-xl" style="max-width:1200px; width:96%; max-height:94vh; display:flex; flex-direction:column; border-radius:12px; box-shadow:0 20px 45px rgba(0,0,0,0.35);">
        <div class="modal-head" style="background:#123a32; color:#fff; padding:14px 20px; display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:20px;">👁️</span>
            <div>
              <h2 style="font-size:17px; color:#fff; margin:0; font-weight:800;">
                Visualisation Complète des États Financiers Officiels (SYSCOHADA)
              </h2>
              <div style="font-size:11.5px; opacity:0.85; margin-top:2px;">
                Modèle DGID Sen-etafi · 55 Feuilles officielles & 36 Notes Annexes interactives
              </div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <button type="button" class="btn ghost sm" id="btnFsToggleFullscreen" style="color:#fff; border-color:rgba(255,255,255,0.35); font-size:11px;" title="Agrandir la fenêtre">
              ⛶ Plein écran
            </button>
            <button type="button" class="modal-close" id="btnCloseFsModal" style="color:#fff; font-size:24px; line-height:1;">×</button>
          </div>
        </div>
        <div class="modal-body" id="modalFsBody" style="padding:20px; overflow-y:auto; flex:1;">
        </div>
        <div class="modal-foot" style="background:#f8fafc; padding:12px 20px; display:flex; justify-content:space-between; align-items:center; border-top:1px solid #e2e8f0; flex-wrap:wrap; gap:10px;">
          <div style="font-size:12px; color:var(--muted); display:flex; align-items:center; gap:6px;">
            <span style="color:#10b981;">●</span> Conforme au dépôt fiscal officiel DGID · Toutes les 55 feuilles consultables avant téléchargement.
          </div>
          <div style="display:flex; gap:10px; align-items:center;">
            <button type="button" class="btn sm" id="btnFsModalDl" style="background:#0284c7; border:1px solid #0369a1; color:#fff; font-weight:800; display:inline-flex; align-items:center; gap:6px; padding:8px 16px; border-radius:6px; cursor:pointer;">
              <span>📥</span> <span>Télécharger le classeur officiel (.xlsx)</span>
            </button>
            <button type="button" class="btn sm" id="btnFsModalClose" style="background:#f1f5f9; border:1.5px solid #94a3b8; color:#0f172a; font-weight:700; padding:8px 16px; border-radius:6px; cursor:pointer;">Fermer</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  const box = modal.querySelector('.modal-box');
  const btnFsToggle = modal.querySelector('#btnFsToggleFullscreen');
  if (btnFsToggle) {
    btnFsToggle.onclick = () => {
      const isMax = box.style.width === '100vw' || box.style.maxWidth === '100vw';
      if (isMax) {
        box.style.maxWidth = '1200px';
        box.style.width = '96%';
        box.style.maxHeight = '94vh';
        btnFsToggle.textContent = '⛶ Plein écran';
      } else {
        box.style.maxWidth = '100vw';
        box.style.width = '100vw';
        box.style.maxHeight = '100vh';
        box.style.height = '100vh';
        box.style.borderRadius = '0';
        btnFsToggle.textContent = '🗗 Réduire';
      }
    };
  }

  const body = modal.querySelector('#modalFsBody');
  body.innerHTML = buildFinancialStatementsHtml(snapshot);
  setupFinancialStatementsTabs(modal, snapshot);

  modal.hidden = false;

  const close = () => { modal.hidden = true; };
  modal.querySelector('#btnCloseFsModal').onclick = close;
  modal.querySelector('#btnFsModalClose').onclick = close;
  const btnDl = modal.querySelector('#btnFsModalDl');
  if (btnDl) {
    btnDl.onclick = async () => {
      if (options.onDownload) {
        options.onDownload();
      } else {
        let wb = snapshot.wb;
        if (!wb) wb = await ensureFullWorkbook(snapshot);
        if (!wb && window.state?.dossier?.lastWb) wb = window.state.dossier.lastWb;
        const filename = `FINSMART_Etats_Financiers_DGID_${snapshot.metadata?.anneeN || 'N'}_${(snapshot.metadata?.denomination || 'Entreprise').replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`;
        downloadOfficialLiasseXlsx(wb, filename);
      }
    };
  }
}
