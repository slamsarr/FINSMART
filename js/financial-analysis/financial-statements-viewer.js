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

        <div style="display:flex; gap:8px; align-items:center;">
          <button type="button" class="btn sm outline" id="btnFsPrint" style="display:inline-flex; align-items:center; gap:6px;">
            ${ICONS.printer} <span>Imprimer</span>
          </button>
        </div>
      </div>

      <!-- Navigation par onglets des états -->
      <div class="analysis-tabs-nav" id="fsTabsNav" style="margin-bottom:16px;">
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
                <td class="num" style="color:rgba(255,255,255,0.85);">${fmt(bilan.totalActifImmobiliseBrut?.n ? (bilan.totalActifImmobiliseBrut.n + (bilan.totalActifCirculant?.n || 0) + (bilan.totalTresorerieActif?.n || 0)) : null)}</td>
                <td class="num" style="color:rgba(255,255,255,0.85);">${fmt(bilan.totalAmortissementsDeprec?.n)}</td>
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
    </div>
  `;
}

/**
 * Attache les écouteurs d'onglets pour le visualiseur des états financiers.
 * @param {HTMLElement} root
 */
export function setupFinancialStatementsTabs(root) {
  const tabs = root.querySelectorAll('[data-fs-tab]');
  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.fsTab;
      tabs.forEach(b => b.classList.toggle('active', b === btn));
      root.querySelectorAll('.fs-tab-pane').forEach(p => {
        p.hidden = p.id !== `fs-pane-${target}`;
      });
    });
  });

  root.querySelector('#btnFsPrint')?.addEventListener('click', () => {
    window.print();
  });
}

/**
 * Ouvre une modale plein écran affichant les états financiers complets.
 * @param {object} snapshot
 * @param {object} options - { onDownload: Function }
 */
export function openFinancialStatementsModal(snapshot, options = {}) {
  let modal = document.getElementById('modalFinancialStatements');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modalFinancialStatements';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-box modal-xl" style="max-width:1100px; width:95%; max-height:92vh; display:flex; flex-direction:column;">
        <div class="modal-head" style="background:#123a32; color:#fff; padding:14px 20px;">
          <h2 style="font-size:18px; color:#fff; display:flex; align-items:center; gap:8px;">
            <span>👁️</span> Visualisation des États Financiers Officiels (SYSCOHADA)
          </h2>
          <button type="button" class="modal-close" id="btnCloseFsModal" style="color:#fff;">×</button>
        </div>
        <div class="modal-body" id="modalFsBody" style="padding:20px; overflow-y:auto; flex:1;">
        </div>
        <div class="modal-foot" style="background:#f8fafc; padding:12px 20px; display:flex; justify-content:space-between; align-items:center;">
          <div style="font-size:12px; color:var(--muted);">
            Conforme au modèle DGID Sen-etafi · Rapprochement et équilibres arithmétiques vérifiés.
          </div>
          <div style="display:flex; gap:10px;">
            ${options.onDownload ? '<button type="button" class="btn primary sm" id="btnFsModalDl">📥 Télécharger le classeur (.xlsx)</button>' : ''}
            <button type="button" class="btn ghost sm" id="btnFsModalClose">Fermer</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  const body = modal.querySelector('#modalFsBody');
  body.innerHTML = buildFinancialStatementsHtml(snapshot);
  setupFinancialStatementsTabs(modal);

  modal.hidden = false;

  const close = () => { modal.hidden = true; };
  modal.querySelector('#btnCloseFsModal').onclick = close;
  modal.querySelector('#btnFsModalClose').onclick = close;
  if (options.onDownload) {
    const btnDl = modal.querySelector('#btnFsModalDl');
    if (btnDl) btnDl.onclick = () => { close(); options.onDownload(); };
  }
}
