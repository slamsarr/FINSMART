/**
 * FINSMART – Module Analyse Financière Intelligente Premium V1.0
 * Moteur 5 & 6 : Tableau de bord interactif, Graphiques SVG, Simulateur de scénarios & Exports
 * 
 * Performance : 0 dépendance externe lourde, graphiques vectoriels SVG ultra-fluides.
 */

import { extractFinancialSnapshot, determineEconomicProfile } from './financial-extractor.js';
import { computeFinancialMetrics } from './financial-metrics.js';
import { runFinancialControls } from './financial-controls.js';
import { generateExpertNarrative, askFinancialAnalyst, generateMissingRequirements, refineFinancialAnalysisWithExtras } from './financial-ai.js';
import { buildFinancialStatementsHtml, setupFinancialStatementsTabs, openFinancialStatementsModal } from './financial-statements-viewer.js';
import { runTaxAudit } from './financial-tax-audit.js';
import { generateManagementReportData, buildManagementReportHtml, downloadManagementReportDoc, printManagementReport } from './financial-management-report.js';
import { 
  exportManagementReportDoc, 
  exportStrategicNoteDoc, 
  exportExecutiveSummaryDoc, 
  downloadOfficialLiasseXlsx, 
  export100MetricsToExcel,
  printIsolatedHtml,
  printOfficialA4FinancialReport 
} from './financial-exports.js';
import { ICONS } from './financial-icons.js';

const fmt = n => (typeof n === 'number' ? (Math.round(n) || 0).toLocaleString('fr-FR').replace(/ | /g, ' ') : String(n ?? ''));
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let currentAnalysisData = null;

/**
 * Initialise et rend le tableau de bord d'analyse financière pour le dossier actif.
 * @param {HTMLElement} container - Élément DOM conteneur (#view-analysis)
 * @param {object} p - { values, wb, infos, exercise, company, supabase }
 */
export async function renderFinancialAnalysisDashboard(container, { values, wb, infos, exercise, company, sb }) {
  container.innerHTML = '<div class="card" style="padding:40px; text-align:center;"><div class="spinner"></div><p style="margin-top:14px; font-weight:600; color:var(--brand);">Calcul de l\'analyse financière et des 100 indicateurs…</p></div>';

  try {
    // 1. Extraction et calculs déterministes
    const snapshot = extractFinancialSnapshot({ values, wb, infos, exercise, company });
    const ecoProfile = determineEconomicProfile(snapshot);
    const metricsResult = computeFinancialMetrics(snapshot);
    const controlsResult = runFinancialControls(snapshot, metricsResult);
    const narrativeResult = generateExpertNarrative(snapshot, metricsResult, controlsResult);
    const taxAuditResult = runTaxAudit(snapshot, metricsResult);
    const managementReportData = generateManagementReportData(snapshot, metricsResult, controlsResult);

    currentAnalysisData = { snapshot, ecoProfile, metricsResult, controlsResult, narrativeResult, taxAuditResult, managementReportData, exercise, company };

    // Sauvegarde en arrière-plan dans Supabase si connecté
    if (sb && exercise?.id && company?.id) {
      try {
        await sb.from('financial_analyses').upsert({
          company_id: company.id,
          exercise_id: exercise.id,
          created_by: exercise.created_by,
          analysis_level: 'professionnel',
          source_snapshot: snapshot,
          metrics: metricsResult.metrics,
          controls_audit: controlsResult.controls,
          health_score: controlsResult.healthScore,
          ai_commentary: narrativeResult.sections,
          recommendations: narrativeResult.recommandations,
          status: 'valide'
        }, { onConflict: 'exercise_id,analysis_level' });
      } catch (err) {
        console.warn('Archivage financial_analyses dans Supabase non bloquant:', err.message);
      }
    }

    // 2. Construction de l'interface
    renderFullDashboardUI(container, currentAnalysisData);

  } catch (err) {
    console.error('Erreur renderFinancialAnalysisDashboard:', err);
    container.innerHTML = `<div class="card"><p class="msg err">Impossible de générer l'analyse financière : ${esc(err.message)}</p></div>`;
  }
}

function renderFullDashboardUI(container, data) {
  const { snapshot, ecoProfile, metricsResult, controlsResult, narrativeResult, taxAuditResult, managementReportData, exercise, company } = data;
  const score = controlsResult.healthScore;
  const { metricsMap } = metricsResult;

  const ca = metricsMap.get('IND_01') || { valN: 0, valN1: 0 };
  const croissCa = metricsMap.get('IND_02') || { valN: 0, valN1: 0 };
  const va = metricsMap.get('IND_13') || { valN: 0, valN1: 0 };
  const ebe = metricsMap.get('IND_15') || { valN: 0, valN1: 0 };
  const re = metricsMap.get('IND_17') || { valN: 0, valN1: 0 };
  const rn = metricsMap.get('IND_21') || { valN: 0, valN1: 0 };
  const margeNette = metricsMap.get('IND_22') || { valN: 0, valN1: 0 };
  const frng = metricsMap.get('IND_41') || { valN: 0, valN1: 0 };
  const bfre = metricsMap.get('IND_42') || { valN: 0, valN1: 0 };
  const tn = metricsMap.get('IND_45') || { valN: 0, valN1: 0 };
  const roe = metricsMap.get('IND_24') || { valN: 0, valN1: 0 };
  const fcf = metricsMap.get('IND_68') || { valN: 0, valN1: 0 };
  const dso = metricsMap.get('IND_72') || { valN: 0, valN1: 0 };

  container.innerHTML = `
    <!-- EN-TÊTE DU TABLEAU DE BORD D'ANALYSE -->
    <div class="analysis-header card" style="margin-bottom:20px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
        <div>
          <div style="display:inline-flex; align-items:center; gap:6px; background:rgba(233,185,73,0.18); border:1px solid #e9b949; color:#e9b949; font-size:11px; font-weight:800; padding:3px 10px; border-radius:999px; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:8px;">
            ${ICONS.badgeStar} <span>FINSMART ANALYSE FINANCIÈRE PREMIUM V1.0</span>
          </div>
          <h1 style="color:#ffffff; font-size:24px; margin:0 0 4px 0; letter-spacing:-0.02em;">${esc(snapshot.metadata.denomination)}</h1>
          <div style="font-size:13px; opacity:0.85;">
            Exercice clos le ${esc(snapshot.metadata.anneeN)} · Modèle officiel DGID Sénégal (SYSCOHADA Révisé) · NINEA : ${esc(snapshot.metadata.ninea || 'Non renseigné')}
          </div>
        </div>

        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn sm" id="btnHeaderRefineAnalysis" style="background:linear-gradient(135deg, #e9b949 0%, #d97706 100%); color:#123a32; font-weight:800; border:none; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 8px rgba(233,185,73,0.35);" title="Renforcer et personnaliser cette analyse financière avec vos pièces et faits de gestion">
            <span>🚀</span> <span>Renforcer l'analyse</span>
          </button>
          <button type="button" class="btn sm" id="btnHeaderDownloadLiasse" style="background:#0284c7; border:1px solid #0369a1; color:#ffffff; font-weight:800; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(2,132,199,0.25);" title="Télécharger la liasse financière officielle complète en format Excel (.xlsx)">
            <span>📥</span> <span>Liasse (.xlsx)</span>
          </button>
          <button type="button" class="btn sm" id="btnHeaderViewEtats" style="background:#0f766e; border:1px solid #14b8a6; color:#fff; font-weight:700; display:inline-flex; align-items:center; gap:6px;" title="Visualiser les états financiers officiels (55 feuilles et 36 notes) avant téléchargement">
            <span>👁️</span> <span>Visualiser les états</span>
          </button>
          <button type="button" class="btn sm" id="btnDownloadReportDoc" style="background:#1e40af; border:1px solid #3b82f6; color:#fff; font-weight:700; display:inline-flex; align-items:center; gap:6px;" title="Télécharger le Rapport de Gestion & Résolutions d'AGO au format Word (.doc)">
            ${ICONS.word} <span>Rapport AGO (.doc)</span>
          </button>
          <button type="button" class="btn sm" id="btnPrintAnalysisReport" style="background:#f59e0b; border:1px solid #d97706; color:#123a32; font-weight:800; display:inline-flex; align-items:center; gap:6px;">
            ${ICONS.printer} <span>Imprimer Rapport A4</span>
          </button>
          <button type="button" class="btn sm" id="btnExportAnalysisXlsx" style="color:#ffffff; background:rgba(255,255,255,0.12); border:1.5px solid rgba(255,255,255,0.6); font-weight:700; display:inline-flex; align-items:center; gap:6px;" title="Exporter le catalogue des 100 indicateurs financiers sous format Excel (.xlsx)">
            ${ICONS.excel} <span>100 Indicateurs (.xlsx)</span>
          </button>
          ${typeof window !== 'undefined' && window.__FINSMART_IS_ADMIN__ ? `
            <button type="button" class="btn sm" onclick="location.hash='#/admin/formulas'" style="background:#e9b949; border:1px solid #d97706; color:#123a32; font-weight:800; display:inline-flex; align-items:center; gap:6px;" title="Consulter et modifier les formules du moteur Excel et des 100 indicateurs (Réservé Super-Admin)">
              <span>🧮</span> <span>Formules (Admin)</span>
            </button>
          ` : ''}
          ${exercise?.id ? `
            <button type="button" class="btn sm" onclick="location.hash='#/dossier/${exercise.id}'" style="color:#ffffff; background:rgba(255,255,255,0.12); border:1.5px solid rgba(255,255,255,0.6); font-weight:700; display:inline-flex; align-items:center; gap:6px;" title="Revenir dans les étapes du dossier">
              <span>📁</span> <span>Dossier</span>
            </button>
          ` : ''}
          <button type="button" class="btn sm" data-go="dashboard" style="color:#ffffff; background:rgba(255,255,255,0.12); border:1.5px solid rgba(255,255,255,0.6); font-weight:700; display:inline-flex; align-items:center; gap:6px;">
            ${ICONS.back} <span>Tous les dossiers</span>
          </button>
        </div>
      </div>

      <!-- BANDEAU SCORE DE SANTÉ FINANCIÈRE -->
      <div class="analysis-score-banner" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
        <div style="display:flex; align-items:center; gap:16px;">
          <div style="width:72px; height:72px; border-radius:50%; background:${score.total >= 65 ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : (score.total >= 50 ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)')}; color:#fff; display:grid; place-items:center; font-size:24px; font-weight:800; box-shadow:0 6px 16px rgba(0,0,0,0.3); border:2px solid rgba(233,185,73,0.35);">
            ${score.total}<small style="font-size:11px; font-weight:600; opacity:0.85;">/100</small>
          </div>
          <div>
            <div style="font-size:16px; font-weight:700; color:#fff;">Score de Santé Financière Globale</div>
            <div style="font-size:13px; color:#e9b949; font-weight:700; letter-spacing:0.02em;">${esc(score.mention)}</div>
            <div style="font-size:12px; opacity:0.8; margin-top:2px;">100 indicateurs analysés · 20 contrôles de cohérence vérifiés</div>
          </div>
        </div>

        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${Object.entries(score.piliers).map(([k, p]) => `
            <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.1); padding:6px 12px; border-radius:8px; font-size:12px; text-align:center; min-width:85px;">
              <div style="opacity:0.75; font-size:10.5px; text-transform:uppercase; letter-spacing:0.04em;">${esc(p.label.split('&')[0])}</div>
              <div style="font-weight:700; font-size:13px; color:#fff; margin-top:2px;">${p.score} <span style="font-size:10.5px; opacity:0.6;">/ ${p.max}</span></div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <!-- ONGLETS DE NAVIGATION DU MODULE D'ANALYSE (FINTECH PILLS) -->
    <div class="analysis-tabs-nav" id="analysisTabsNav">
      <button class="analysis-tab-btn active" data-tab="vue-ensemble">${ICONS.overview} <span>Vue d'ensemble</span></button>
      <button class="analysis-tab-btn" data-tab="renforcement" style="background:#fef3c7; border:1.5px solid #d97706; color:#92400e; font-weight:800;">
        <span>🚀</span> <span>Renforcer l'analyse avec Finsmart</span>
      </button>
      <button class="analysis-tab-btn" data-tab="sig">${ICONS.sig} <span>Soldes & Marges (SIG)</span></button>
      <button class="analysis-tab-btn" data-tab="structure">${ICONS.structure} <span>Structure & Bilan</span></button>
      <button class="analysis-tab-btn" data-tab="equilibre">${ICONS.equilibre} <span>Équilibre & BFR</span></button>
      <button class="analysis-tab-btn" data-tab="rentabilite">${ICONS.rentabilite} <span>Rentabilité & DuPont</span></button>
      <button class="analysis-tab-btn" data-tab="flux">${ICONS.flux} <span>Flux de Trésorerie (TFT)</span></button>
      <button class="analysis-tab-btn" data-tab="cycle">${ICONS.cycle} <span>Cycle d'exploitation</span></button>
      <button class="analysis-tab-btn" data-tab="risques">${ICONS.risques} <span>Diagnostic & Risques</span></button>
      <button class="analysis-tab-btn" data-tab="fiscalite">${ICONS.fiscalite} <span>Audit Fiscal DGID</span></button>
      <button class="analysis-tab-btn" data-tab="rapport-gestion">${ICONS.rapport} <span>Rapport de Gestion & AGO</span></button>
      <button class="analysis-tab-btn" data-tab="scenarios">${ICONS.scenarios} <span>Scénarios N+1</span></button>
      <button class="analysis-tab-btn" data-tab="assistant">${ICONS.assistant} <span>Chat Analyste Finsmart</span></button>
      <button class="analysis-tab-btn" data-tab="etats-officiels"><span>📑</span> <span>États financiers (55 Feuilles)</span></button>
    </div>

    <!-- ================= CONTENU DES ONGLETS ================= -->
    <div id="analysisTabContents">

      <!-- 1. VUE D'ENSEMBLE -->
      <div class="analysis-tab-pane" id="pane-vue-ensemble">
        <!-- ENCART PROFIL ÉCONOMIQUE & MODÈLE OPÉRATIONNEL DÉTECTÉ -->
        <div class="card" style="margin-bottom:20px; background:#fff; border-left:4px solid var(--brand); padding:18px 22px; box-shadow:0 2px 8px rgba(0,0,0,0.04);">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
            <div>
              <div style="display:inline-flex; align-items:center; gap:6px; background:#f0fdf4; color:#166534; font-size:11px; font-weight:800; padding:2px 8px; border-radius:4px; text-transform:uppercase; margin-bottom:6px;">
                ${ICONS.structure} <span>PROFIL ÉCONOMIQUE & MODÈLE OPÉRATIONNEL ANALYSÉ</span>
              </div>
              <h3 style="margin:0; font-size:17px; color:#123a32;">
                ${esc(ecoProfile.typologie)}
                <span class="badge neutral" style="font-size:11.5px; font-weight:700; margin-left:8px; vertical-align:middle; background:#e0f2fe; color:#0369a1;">
                  ${esc(ecoProfile.badgeModel)}
                </span>
              </h3>
            </div>
            
            <div style="text-align:right;">
              <span class="small muted">Activité déclarée (Liasse DGID) :</span>
              <div style="font-size:13px; font-weight:700; color:#374151;">${esc(ecoProfile.activiteDeclaree)}</div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:14px; margin-top:16px; padding-top:14px; border-top:1px solid #f3f4f6;">
            <div>
              <div style="font-size:11.5px; font-weight:700; color:#6b7280; text-transform:uppercase;">Structure des Revenus</div>
              <p style="margin:4px 0 0 0; font-size:13px; color:#1f2937; line-height:1.45;">
                ${esc(ecoProfile.typeDesc)}
              </p>
              <div style="display:flex; gap:8px; margin-top:6px; font-size:11px; color:#6b7280;">
                <span>Marchandises : <strong>${ecoProfile.repartitionCA.pctTA}%</strong></span> ·
                <span>Produits finis : <strong>${ecoProfile.repartitionCA.pctTB}%</strong></span> ·
                <span>Services : <strong>${ecoProfile.repartitionCA.pctTC}%</strong></span>
              </div>
            </div>

            <div>
              <div style="font-size:11.5px; font-weight:700; color:#6b7280; text-transform:uppercase;">Intensité Capitalistique</div>
              <p style="margin:4px 0 0 0; font-size:13px; color:#1f2937; line-height:1.45;">
                <strong>${esc(ecoProfile.intensiteCapital)}</strong><br>
                ${esc(ecoProfile.intensiteDesc)}
              </p>
            </div>

            <div>
              <div style="font-size:11.5px; font-weight:700; color:#6b7280; text-transform:uppercase;">Création de Valeur & Cohérence</div>
              <p style="margin:4px 0 0 0; font-size:13px; color:#1f2937; line-height:1.45;">
                <strong>${esc(ecoProfile.profilVA)}</strong><br>
                <span style="font-size:12px; color:#047857;">${esc(ecoProfile.concordance)}</span>
              </p>
            </div>
          </div>
        </div>

        <!-- ENCART STRATÉGIQUE : RENFORCEMENT DE L'ANALYSE (OPTIONNEL & NON BLOQUANT) -->
        <div class="card" style="margin-bottom:22px; border:2px solid #e9b949; background:linear-gradient(135deg, #fffbeb 0%, #fef3c7 40%, #ffffff 100%); border-radius:10px; padding:18px 22px; box-shadow:0 4px 14px rgba(233,185,73,0.12);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px;">
            <div style="max-width:740px;">
              <div style="display:inline-flex; align-items:center; gap:6px; background:#fef08a; color:#854d0e; font-size:11px; font-weight:800; padding:2px 8px; border-radius:999px; text-transform:uppercase; margin-bottom:6px;">
                <span>✨</span> OPTIONNEL & NON BLOQUANT · BASÉ SUR L'ÉTAT FINANCIER GÉNÉRÉ
              </div>
              <h3 style="margin:2px 0 4px 0; font-size:17px; color:#123a32; font-weight:800; display:flex; align-items:center; gap:8px;">
                <span>🚀</span> Renforcer et Personnaliser cette Analyse Financière avec Finsmart
              </h3>
              <p style="margin:0; font-size:12.5px; color:#475569; line-height:1.5;">
                L'analyse officielle de base (100 indicateurs, conformité SYSCOHADA et score de santé financière globale) est déjà entièrement calculée et consultable ci-dessous. Vous pouvez l'enrichir et l'approfondir à tout moment en apportant des documents de gestion ou en répondant aux suggestions de Finsmart.
              </p>
            </div>
            <div style="display:flex; gap:10px; align-items:center;">
              <button type="button" class="btn sm" id="btnGoToRefinement" style="background:#123a32; border:1.5px solid #0f766e; color:#ffffff; font-weight:800; font-size:13px; padding:10px 20px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 3px 10px rgba(18,58,50,0.25); text-decoration:none;">
                <span>🚀</span> <span>Renforcer l'analyse maintenant ➔</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 8 CARTES KPI PRINCIPALES -->
        <div class="grid4" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:20px;">
          ${renderKpiCard('Chiffre d\'affaires', ca.valN, ca.valN1, croissCa.valN, '%', 'IND_01')}
          ${renderKpiCard('Excédent Brut (EBE)', ebe.valN, ebe.valN1, ebe.varPct, '%', 'IND_15')}
          ${renderKpiCard('Résultat Net', rn.valN, rn.valN1, rn.varPct, '%', 'IND_21')}
          ${renderKpiCard('Marge Nette', margeNette.valN, margeNette.valN1, null, '%', 'IND_22')}
          ${renderKpiCard('Fonds de Roulement (FRNG)', frng.valN, frng.valN1, frng.varPct, '%', 'IND_41')}
          ${renderKpiCard('Besoin en Fonds de Roulement (BFRE)', bfre.valN, bfre.valN1, bfre.varPct, '%', 'IND_42')}
          ${renderKpiCard('Trésorerie Nette', tn.valN, tn.valN1, tn.varPct, '%', 'IND_45')}
          ${renderKpiCard('Free Cash Flow', fcf.valN, null, null, 'FCFA', 'IND_68')}
        </div>

        <!-- BARRE D'ACTIONS STRATÉGIQUES : TÉLÉCHARGEMENT DES DOCUMENTS DE DIRECTION -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:12px 18px; box-shadow:0 2px 6px rgba(0,0,0,0.03);">
          <div>
            <div style="font-weight:800; color:#123a32; font-size:13.5px; display:flex; align-items:center; gap:6px;">
              <span>📑</span> Documents Décisionnels & Diagnostic de Direction
            </div>
            <div style="font-size:11.5px; color:#64748b; margin-top:2px;">
              Téléchargez les livrables d'analyse financière sous format formel Microsoft Word (.doc) ou imprimez en haute résolution (A4).
            </div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button type="button" class="btn sm" id="btnDlExecSummaryDoc" style="background:#123a32; border:1.5px solid #0f766e; color:#ffffff; font-weight:800; font-size:12px; padding:8px 16px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(18,58,50,0.2);">
              <span>📥</span> <span>Synthèse Décisionnelle (.doc)</span>
            </button>
            <button type="button" class="btn sm" id="btnPrintExecSummary" style="background:#0f766e; border:1px solid #0d9488; color:#ffffff; font-weight:800; font-size:12px; padding:8px 16px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
              <span>🖨️</span> <span>Imprimer Synthèse (A4)</span>
            </button>
            <button type="button" class="btn sm" id="btnExportMetricsCsv" style="background:#ffffff; border:1.5px solid #94a3b8; color:#0f172a; font-weight:700; font-size:12px; padding:8px 14px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:6px;" title="Exporter le catalogue complet des 100 indicateurs sous format Excel (.xlsx)">
              <span>📊</span> <span>100 Indicateurs (.xlsx)</span>
            </button>
          </div>
        </div>

        <!-- SYNTHÈSE EXÉCUTIVE ET RECOMMANDATIONS -->
        <div class="grid2" style="margin-bottom:20px;">
          <div class="card">
            <h2>Synthèse Exécutive de Direction</h2>
            <p style="font-size:14px; line-height:1.6; color:var(--ink);">${esc(narrativeResult.syntheseExecutive.constatGlobal)}</p>
            <div style="margin-top:14px;">
              <div style="font-weight:700; font-size:13px; color:#166534; margin-bottom:6px; display:flex; align-items:center; gap:6px;">${ICONS.check} Principaux Points Forts :</div>
              <ul style="margin:0; padding-left:20px; font-size:13px; line-height:1.5; color:var(--ink-2);">
                ${narrativeResult.syntheseExecutive.pointsForts.map(p => `<li>${esc(p)}</li>`).join('')}
              </ul>
            </div>
            <div style="margin-top:14px;">
              <div style="font-weight:700; font-size:13px; color:#991b1b; margin-bottom:6px; display:flex; align-items:center; gap:6px;">${ICONS.alertWarn} Points de Vigilance Majeurs :</div>
              <ul style="margin:0; padding-left:20px; font-size:13px; line-height:1.5; color:var(--ink-2);">
                ${narrativeResult.syntheseExecutive.pointsVigilance.map(p => `<li>${esc(p)}</li>`).join('')}
              </ul>
            </div>
          </div>

          <div class="card">
            <h2>Plan d'Action & Recommandations Prioritaires</h2>
            <div style="display:flex; flex-direction:column; gap:12px; margin-top:10px;">
              ${narrativeResult.recommandations.slice(0, 3).map(r => `
                <div style="border-left:3px solid var(--brand); background:#f9fafb; padding:10px 14px; border-radius:0 8px 8px 0;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                    <strong style="font-size:13px; color:var(--brand);">${esc(r.action)}</strong>
                    <span class="badge ${r.priorite === 'Haute' ? 'bad' : 'warn'}">${esc(r.priorite)}</span>
                  </div>
                  <div style="font-size:12px; color:var(--ink-2); line-height:1.4;">${esc(r.justification)}</div>
                  <div style="font-size:11px; color:var(--muted); margin-top:4px; display:flex; align-items:center; gap:5px;">${ICONS.target} <i>${esc(r.indicateurSuivi)}</i></div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- 2. COCKPIT DE RENFORCEMENT & PERSONNALISATION DE L'ANALYSE (OPTIONNEL & NON BLOQUANT) -->
      <div class="analysis-tab-pane" id="pane-renforcement" hidden>
        <div class="card" style="max-width:920px; margin:0 auto; border:2px solid #e9b949; border-radius:12px; background:#fff; padding:24px; box-shadow:0 6px 20px rgba(0,0,0,0.06);">
          
          <!-- EN-TÊTE STRATÉGIQUE DU COCKPIT -->
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:14px; border-bottom:1px solid #e2e8f0; padding-bottom:18px; margin-bottom:18px;">
            <div>
              <div style="display:inline-flex; align-items:center; gap:6px; background:#fef08a; color:#854d0e; font-size:11px; font-weight:800; padding:3px 10px; border-radius:999px; text-transform:uppercase; margin-bottom:6px;">
                <span>✨</span> OPTIONNEL & NON BLOQUANT · BASÉ SUR L'ÉTAT FINANCIER GÉNÉRÉ
              </div>
              <h2 style="margin:2px 0 6px 0; font-size:20px; color:var(--brand); font-weight:800; display:flex; align-items:center; gap:8px;">
                <span>🚀</span> Cockpit de Renforcement & Personnalisation de l'Analyse
              </h2>
              <p class="muted small" style="margin:0; max-width:680px; line-height:1.5;">
                L'analyse officielle de votre entreprise (100 indicateurs, 20 contrôles de cohérence SYSCOHADA et score de santé globale) est déjà prête. Pour approfondir le diagnostic, expliquer des variations atypiques et obtenir des recommandations stratégiques sur-mesure, vous pouvez enrichir l'analyse avec vos pièces de gestion.
              </p>
            </div>
            <button type="button" class="btn sm" id="btnRequestAiNeeds" style="background:#0f766e; border:1.5px solid #0d9488; color:#ffffff; font-weight:800; font-size:13px; padding:10px 18px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 3px 8px rgba(15,118,110,0.3); transition:all 0.15s ease;">
              <span>📋</span> <span>Informations complémentaires</span>
            </button>
          </div>

          <!-- LISTE DYNAMIQUE DES DOCUMENTS & QUESTIONS SUGGÉRÉS PAR FINSMART -->
          <div id="aiRequirementsList" style="display:none; margin-bottom:20px; background:#f8fafc; border:1px solid #cbd5e1; border-left:4px solid var(--brand); border-radius:8px; padding:16px;">
            <div style="font-weight:700; color:var(--brand); margin-bottom:10px; font-size:13.5px; display:flex; align-items:center; gap:6px;">
              <span>📋</span> Informations complémentaires recommandées par Finsmart au vu des états financiers de ${esc(snapshot.metadata.denomination)} :
            </div>
            <div id="aiRequirementsItems" style="display:flex; flex-direction:column; gap:8px;"></div>
          </div>

          <!-- ZONE D'ENTRÉE DES DOCUMENTS & SAISIE D'INFORMATIONS QUALITATIVES -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:18px; margin-top:12px;">
            
            <!-- Zone Dépôt de fichiers -->
            <div style="border:2px dashed #cbd5e1; border-radius:10px; padding:20px; text-align:center; background:#fafafa;" id="dropzoneExtras">
              <div style="font-size:32px; margin-bottom:6px;">📁</div>
              <strong style="font-size:13.5px; color:var(--brand);">Déposer vos pièces complémentaires</strong>
              <p class="small muted" style="margin:6px 0 12px; line-height:1.4;">
                Balance détaillée N, grand livre, relevés, tableau d'emprunts, inventaire de stocks ou note interne (.xlsx, .csv, .pdf, .docx, .txt)
              </p>
              <label style="background:#0284c7; border:1px solid #0369a1; color:#ffffff; cursor:pointer; display:inline-flex; align-items:center; gap:6px; font-weight:800; font-size:12.5px; padding:9px 18px; border-radius:6px; box-shadow:0 2px 6px rgba(2,132,199,0.25);">
                <span>📎</span> Parcourir les fichiers
                <input type="file" id="inputExtraFiles" accept=".xlsx,.xls,.csv,.pdf,.docx,.txt" multiple hidden>
              </label>
              <div id="extraFilesList" style="margin-top:12px; text-align:left; font-size:12px; display:flex; flex-direction:column; gap:6px;"></div>
            </div>

            <!-- Saisie d'informations qualitatives -->
            <div style="display:flex; flex-direction:column; gap:8px;">
              <label style="font-size:13px; font-weight:700; color:var(--ink);">Faits marquants & contexte de gestion :</label>
              <textarea id="txtExtraNotes" class="search" style="width:100%; height:120px; resize:vertical; font-size:12.5px; padding:12px; border-radius:8px; border:1px solid var(--line); line-height:1.45;" placeholder="Ex: La hausse du BFR est liée à un stock de sécurité constitué pour un marché public de 180M FCFA signé en fin d'exercice ; un accord de rééchelonnement bancaire a été obtenu..."></textarea>
              <button type="button" class="btn sm" id="btnRunRefinement" style="background:#123a32; border:1.5px solid #0f766e; color:#ffffff; align-self:flex-start; display:inline-flex; align-items:center; gap:8px; font-weight:800; font-size:13px; padding:10px 22px; border-radius:6px; cursor:pointer; box-shadow:0 3px 10px rgba(18,58,50,0.25);">
                <span>🚀</span> Affiner l'analyse financière avec Finsmart
              </button>
            </div>
          </div>

          <!-- ZONE DU RÉSULTAT AFFINÉ -->
          <div id="boxRefinementResult" style="display:none; margin-top:22px; background:#f0fdf4; border:1.5px solid #86efac; border-radius:10px; padding:22px; box-shadow:0 4px 14px rgba(22,101,52,0.08);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px; border-bottom:1px solid #bbf7d0; padding-bottom:12px;">
              <div>
                <strong style="color:#166534; font-size:16px; display:flex; align-items:center; gap:6px;">
                  <span>✅</span> Note de Synthèse Approfondie & Recommandations Personnalisées
                </strong>
                <span id="refinementTimestamp" class="small muted" style="margin-top:2px; display:block;"></span>
              </div>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <button type="button" class="btn sm" id="btnDownloadRefinementDoc" style="background:#166534; border:1px solid #15803d; color:#ffffff; font-weight:800; font-size:12px; padding:8px 16px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(22,101,52,0.25);">
                  <span>📥</span> <span>Télécharger la Note (.doc / Word)</span>
                </button>
                <button type="button" class="btn sm" id="btnPrintRefinementDoc" style="background:#ffffff; border:1.5px solid #166534; color:#166534; font-weight:800; font-size:12px; padding:8px 16px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                  <span>🖨️</span> <span>Imprimer la Note (A4)</span>
                </button>
                <button type="button" class="btn sm" id="btnCopyRefinementText" style="background:#f1f5f9; border:1.5px solid #94a3b8; color:#0f172a; font-weight:700; font-size:12px; padding:8px 12px; border-radius:6px; cursor:pointer;">
                  <span>📋</span> <span>Copier</span>
                </button>
              </div>
            </div>
            <div id="refinementContent" style="font-size:13.5px; line-height:1.65; color:#1e293b; white-space:pre-wrap; background:#ffffff; padding:16px; border-radius:8px; border:1px solid #dcfce7;"></div>
          </div>
        </div>
      </div>

      <!-- 3. SOLDES INTERMÉDIAIRES DE GESTION -->
      <div class="analysis-tab-pane" id="pane-sig" hidden>
        <div class="card" style="margin-bottom:20px;">
          <h2>Formation du Résultat et Soldes Intermédiaires (SYSCOHADA)</h2>
          <p class="muted small">${esc(narrativeResult.sections.sig.commentaire)}</p>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Poste SIG SYSCOHADA</th>
                  <th style="text-align:right;">Exercice N (FCFA)</th>
                  <th style="text-align:right;">Exercice N-1 (FCFA)</th>
                  <th style="text-align:right;">Variation (FCFA)</th>
                  <th style="text-align:right;">Variation %</th>
                  <th style="text-align:right;">% sur CA N</th>
                </tr>
              </thead>
              <tbody>
                ${renderSigRow('Chiffre d\'affaires total', ca.valN, ca.valN1, true)}
                ${renderSigRow('Marge commerciale brute', metricsMap.get('IND_11')?.valN, metricsMap.get('IND_11')?.valN1)}
                ${renderSigRow('Valeur Ajoutée (VA)', va.valN, va.valN1, true)}
                ${renderSigRow('Excédent Brut d\'Exploitation (EBE)', ebe.valN, ebe.valN1, true)}
                ${renderSigRow('Résultat d\'exploitation (RE)', re.valN, re.valN1, true)}
                ${renderSigRow('Résultat financier', metricsMap.get('IND_18')?.valN, metricsMap.get('IND_18')?.valN1)}
                ${renderSigRow('Résultat des activités ordinaires (RAO)', metricsMap.get('IND_19')?.valN, metricsMap.get('IND_19')?.valN1)}
                ${renderSigRow('Résultat Hors Activités Ordinaires (RHAO)', metricsMap.get('IND_20')?.valN, metricsMap.get('IND_20')?.valN1)}
                ${renderSigRow('Résultat Net de l\'exercice', rn.valN, rn.valN1, true, true)}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- 3. STRUCTURE FINANCIÈRE -->
      <div class="analysis-tab-pane" id="pane-structure" hidden>
        <div class="card" style="margin-bottom:20px;">
          <h2>Grandes Masses du Bilan & Structure de Financement</h2>
          <p class="muted small">${esc(narrativeResult.sections.structure.commentaire)}</p>
          <div class="grid2">
            <div>
              <h3>Actif du Bilan</h3>
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th>Masse d'Actif</th><th style="text-align:right;">Montant N</th><th style="text-align:right;">Poids %</th></tr></thead>
                  <tbody>
                    <tr><td>Actif immobilisé net</td><td style="text-align:right; font-weight:700;">${fmt(snapshot.bilan.totalActifImmobiliseNet.n)}</td><td style="text-align:right;">${metricsMap.get('IND_33')?.valN}%</td></tr>
                    <tr><td>Actif circulant (stocks + créances)</td><td style="text-align:right; font-weight:700;">${fmt(snapshot.bilan.totalActifCirculant.n)}</td><td style="text-align:right;">${Math.round(snapshot.bilan.totalActifCirculant.n * 100 / snapshot.bilan.totalGeneralActif.n)}%</td></tr>
                    <tr><td>Trésorerie Actif</td><td style="text-align:right; font-weight:700;">${fmt(snapshot.bilan.totalTresorerieActif.n)}</td><td style="text-align:right;">${Math.round(snapshot.bilan.totalTresorerieActif.n * 100 / snapshot.bilan.totalGeneralActif.n)}%</td></tr>
                    <tr style="background:#f9fafb; font-weight:800;"><td>TOTAL ACTIF</td><td style="text-align:right;">${fmt(snapshot.bilan.totalGeneralActif.n)}</td><td style="text-align:right;">100%</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h3>Passif du Bilan</h3>
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th>Masse de Financement</th><th style="text-align:right;">Montant N</th><th style="text-align:right;">Poids %</th></tr></thead>
                  <tbody>
                    <tr><td>Capitaux propres et réserves</td><td style="text-align:right; font-weight:700;">${fmt(snapshot.bilan.totalCapitauxPropres.n)}</td><td style="text-align:right;">${metricsMap.get('IND_36')?.valN}%</td></tr>
                    <tr><td>Dettes financières à terme</td><td style="text-align:right; font-weight:700;">${fmt(snapshot.bilan.totalDettesFinancieres.n)}</td><td style="text-align:right;">${Math.round(snapshot.bilan.totalDettesFinancieres.n * 100 / snapshot.bilan.totalGeneralPassif.n)}%</td></tr>
                    <tr><td>Passif circulant (dettes court terme)</td><td style="text-align:right; font-weight:700;">${fmt(snapshot.bilan.totalPassifCirculant.n)}</td><td style="text-align:right;">${Math.round(snapshot.bilan.totalPassifCirculant.n * 100 / snapshot.bilan.totalGeneralPassif.n)}%</td></tr>
                    <tr><td>Trésorerie Passif (découverts)</td><td style="text-align:right; font-weight:700;">${fmt(snapshot.bilan.totalTresoreriePassif.n)}</td><td style="text-align:right;">${Math.round(snapshot.bilan.totalTresoreriePassif.n * 100 / snapshot.bilan.totalGeneralPassif.n)}%</td></tr>
                    <tr style="background:#f9fafb; font-weight:800;"><td>TOTAL PASSIF</td><td style="text-align:right;">${fmt(snapshot.bilan.totalGeneralPassif.n)}</td><td style="text-align:right;">100%</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 4. ÉQUILIBRE FINANCIER & BFR -->
      <div class="analysis-tab-pane" id="pane-equilibre" hidden>
        <div class="card">
          <h2>Équilibre Financier Fondamental : FRNG - BFR = Trésorerie Nette</h2>
          <div class="grid3" style="margin:20px 0;">
            <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:18px; border-radius:8px; text-align:center;">
              <div style="font-size:12px; color:#166534; font-weight:700;">Fonds de Roulement (FRNG)</div>
              <div style="font-size:22px; font-weight:800; color:#15803d; margin:6px 0;">${fmt(frng.valN)} <small style="font-size:12px;">FCFA</small></div>
              <div style="font-size:12px; color:var(--muted);">Ressources stables - Immos nettes</div>
            </div>
            <div style="background:#fffbeb; border:1px solid #fde68a; padding:18px; border-radius:8px; text-align:center;">
              <div style="font-size:12px; color:#92400e; font-weight:700;">Besoin en Fonds de Roulement (BFR)</div>
              <div style="font-size:22px; font-weight:800; color:#b45309; margin:6px 0;">${fmt(bfre.valN)} <small style="font-size:12px;">FCFA</small></div>
              <div style="font-size:12px; color:var(--muted);">Actifs circulants - Dettes d'exploitation</div>
            </div>
            <div style="background:${tn.valN >= 0 ? '#f0fdf4' : '#fef2f2'}; border:1px solid ${tn.valN >= 0 ? '#bbf7d0' : '#fecaca'}; padding:18px; border-radius:8px; text-align:center;">
              <div style="font-size:12px; color:${tn.valN >= 0 ? '#166534' : '#991b1b'}; font-weight:700;">Trésorerie Nette (TN)</div>
              <div style="font-size:22px; font-weight:800; color:${tn.valN >= 0 ? '#15803d' : '#b91c1c'}; margin:6px 0;">${fmt(tn.valN)} <small style="font-size:12px;">FCFA</small></div>
              <div style="font-size:12px; color:var(--muted);">FRNG - BFR = Cash disponible</div>
            </div>
          </div>
          <p style="font-size:13px; line-height:1.6; color:var(--ink-2);">${esc(frng.interpretation)} ${esc(tn.interpretation)}</p>
        </div>
      </div>

      <!-- 5. RENTABILITÉ & DUPONT -->
      <div class="analysis-tab-pane" id="pane-rentabilite" hidden>
        <div class="card">
          <h2>Analyse de Rentabilité & Décomposition DuPont (ROE)</h2>
          <p class="muted small">${esc(narrativeResult.sections.rentabilite.commentaire)}</p>
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:18px; margin:16px 0;">
            <div style="font-size:16px; font-weight:700; color:var(--brand); text-align:center; margin-bottom:12px;">
              Formule DuPont : ROE = Marge Nette × Rotation de l'Actif × Levier Financier
            </div>
            <div style="display:flex; justify-content:center; align-items:center; gap:16px; flex-wrap:wrap; font-size:18px; font-weight:800;">
              <div style="background:#fff; padding:10px 18px; border-radius:6px; box-shadow:0 2px 6px rgba(0,0,0,0.05); text-align:center;">
                <div style="font-size:11px; color:var(--muted); font-weight:600;">Rentabilité Capitaux (ROE)</div>
                <div style="color:var(--brand);">${roe.valN ?? 'N/A'}%</div>
              </div>
              <span>=</span>
              <div style="background:#fff; padding:10px 18px; border-radius:6px; box-shadow:0 2px 6px rgba(0,0,0,0.05); text-align:center;">
                <div style="font-size:11px; color:var(--muted); font-weight:600;">Marge Nette (RN / CA)</div>
                <div style="color:#0284c7;">${margeNette.valN}%</div>
              </div>
              <span>×</span>
              <div style="background:#fff; padding:10px 18px; border-radius:6px; box-shadow:0 2px 6px rgba(0,0,0,0.05); text-align:center;">
                <div style="font-size:11px; color:var(--muted); font-weight:600;">Rotation Actif (CA / Actif)</div>
                <div style="color:#059669;">${metricsMap.get('IND_27')?.valN ?? 'N/A'}x</div>
              </div>
              <span>×</span>
              <div style="background:#fff; padding:10px 18px; border-radius:6px; box-shadow:0 2px 6px rgba(0,0,0,0.05); text-align:center;">
                <div style="font-size:11px; color:var(--muted); font-weight:600;">Levier (Actif / CP)</div>
                <div style="color:#d97706;">${metricsMap.get('IND_28')?.valN ?? 'N/A'}x</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 6. FLUX DE TRÉSORERIE (TFT) -->
      <div class="analysis-tab-pane" id="pane-flux" hidden>
        <div class="card">
          <h2>Tableau des Flux de Trésorerie (TFT SYSCOHADA)</h2>
          <p class="muted small">${esc(narrativeResult.sections.flux.commentaire)}</p>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Flux de trésorerie (TFT)</th><th style="text-align:right;">Montant N (FCFA)</th><th style="text-align:right;">Montant N-1 (FCFA)</th></tr></thead>
              <tbody>
                <tr><td>Trésorerie nette d'ouverture au 1er janvier</td><td style="text-align:right; font-weight:700;">${fmt(snapshot.tft.tresorerieOuverture.n)}</td><td style="text-align:right;">${fmt(snapshot.tft.tresorerieOuverture.n1)}</td></tr>
                <tr><td>Capacité d'Autofinancement Globale (CAFG)</td><td style="text-align:right; font-weight:700; color:#166534;">${fmt(snapshot.tft.cafg.n)}</td><td style="text-align:right;">${fmt(snapshot.tft.cafg.n1)}</td></tr>
                <tr style="background:#f0fdf4; font-weight:800;"><td>Flux de trésorerie provenant des activités opérationnelles</td><td style="text-align:right; color:#15803d;">${fmt(snapshot.tft.fluxTresorerieOperationnels.n)}</td><td style="text-align:right;">${fmt(snapshot.tft.fluxTresorerieOperationnels.n1)}</td></tr>
                <tr><td>Flux de trésorerie des activités d'investissement</td><td style="text-align:right; font-weight:700; color:#991b1b;">${fmt(snapshot.tft.fluxTresorerieInvestissement.n)}</td><td style="text-align:right;">${fmt(snapshot.tft.fluxTresorerieInvestissement.n1)}</td></tr>
                <tr><td>Flux de trésorerie des activités de financement</td><td style="text-align:right; font-weight:700;">${fmt(snapshot.tft.fluxTresorerieFinancement.n)}</td><td style="text-align:right;">${fmt(snapshot.tft.fluxTresorerieFinancement.n1)}</td></tr>
                <tr style="background:#f8fafc; font-weight:800;"><td>VARIATION NETTE DE TRÉSORERIE</td><td style="text-align:right; color:var(--brand);">${fmt(snapshot.tft.variationNetteTresorerie.n)}</td><td style="text-align:right;">${fmt(snapshot.tft.variationNetteTresorerie.n1)}</td></tr>
                <tr style="background:#eef2ff; font-weight:800;"><td>TRÉSORERIE NETTE DE CLÔTURE (31 DÉCEMBRE)</td><td style="text-align:right; color:#3730a3; font-size:15px;">${fmt(snapshot.tft.tresorerieCloture.n)}</td><td style="text-align:right;">${fmt(snapshot.tft.tresorerieCloture.n1)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- 7. CYCLE D'EXPLOITATION -->
      <div class="analysis-tab-pane" id="pane-cycle" hidden>
        <div class="card">
          <h2>Cycle d'Exploitation & Délais de Rotation (BFR)</h2>
          <div class="grid3" style="margin:20px 0;">
            <div style="background:#f8fafc; border:1px solid var(--line); padding:16px; border-radius:8px; text-align:center;">
              <div style="font-size:12px; color:var(--muted); font-weight:700;">Délai de Rotation des Stocks</div>
              <div style="font-size:24px; font-weight:800; color:var(--ink); margin:6px 0;">${metricsMap.get('IND_71')?.valN ?? 'N/A'} <small style="font-size:13px;">jours</small></div>
              <div style="font-size:12px; color:var(--muted);">Stocks moyens / Achats * 365</div>
            </div>
            <div style="background:#f8fafc; border:1px solid var(--line); padding:16px; border-radius:8px; text-align:center;">
              <div style="font-size:12px; color:var(--muted); font-weight:700;">Délai de Règlement Clients (DSO)</div>
              <div style="font-size:24px; font-weight:800; color:${(dso.valN || 0) > 90 ? '#dc2626' : 'var(--ink)'}; margin:6px 0;">${dso.valN ?? 'N/A'} <small style="font-size:13px;">jours</small></div>
              <div style="font-size:12px; color:var(--muted);">Créances clients / CA TTC * 365</div>
            </div>
            <div style="background:#f8fafc; border:1px solid var(--line); padding:16px; border-radius:8px; text-align:center;">
              <div style="font-size:12px; color:var(--muted); font-weight:700;">Délai Fournisseurs (DPO)</div>
              <div style="font-size:24px; font-weight:800; color:var(--ink); margin:6px 0;">${metricsMap.get('IND_73')?.valN ?? 'N/A'} <small style="font-size:13px;">jours</small></div>
              <div style="font-size:12px; color:var(--muted);">Dettes fournisseurs / Achats TTC * 365</div>
            </div>
          </div>
          <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:14px; border-radius:8px; text-align:center; font-size:15px; font-weight:700; color:#166534;">
            Cycle de conversion de trésorerie net (CCC) : ${metricsMap.get('IND_74')?.valN ?? 'N/A'} jours d'exploitation
          </div>
        </div>
      </div>

      <!-- 8. DIAGNOSTIC & RISQUES (20 CONTRÔLES) -->
      <div class="analysis-tab-pane" id="pane-risques" hidden>
        <div class="card">
          <h2>Journal d'Audit & Matrice des 20 Contrôles de Cohérence</h2>
          <div class="table-wrap" style="margin-top:14px;">
            <table class="table">
              <thead><tr><th>Code</th><th>Point de contrôle</th><th>Type</th><th>Statut</th><th>Explication & Constat</th></tr></thead>
              <tbody>
                ${controlsResult.controls.map(c => `
                  <tr>
                    <td><code>${esc(c.code)}</code></td>
                    <td style="font-weight:600;">${esc(c.label)}</td>
                    <td><span class="badge ${c.type === 'bloquant' ? 'bad' : 'neutral'}">${esc(c.type)}</span></td>
                    <td><span class="badge ${c.status === 'ok' ? 'ok' : 'bad'}">${c.status === 'ok' ? `<span style="display:inline-flex; align-items:center; gap:4px;">${ICONS.check} Conforme</span>` : `<span style="display:inline-flex; align-items:center; gap:4px;">${ICONS.alertBlock} Anomalie</span>`}</span></td>
                    <td style="font-size:12.5px; color:var(--ink-2);">${esc(c.explication)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- 9. AUDIT FISCAL DGID & RISQUES DE REDRESSEMENT (CGI SÉNÉGAL) -->
      <div class="analysis-tab-pane" id="pane-fiscalite" hidden>
        <div class="card" style="margin-bottom:20px; background:#fff; border-left:4px solid #b45309;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
            <div>
              <div style="display:inline-flex; align-items:center; gap:6px; background:#fef3c7; color:#92400e; font-size:11.5px; font-weight:800; padding:2px 8px; border-radius:4px; text-transform:uppercase; margin-bottom:6px;">
                CGI SÉNÉGAL (LOI N° 2012-31 MODIFIÉE)
              </div>
              <h2 style="margin:0 0 4px 0; color:#123a32;">Pré-Audit Fiscal & Détection des Risques de Redressement DGID</h2>
              <p class="muted small" style="margin:0;">
                Analyse automatisée des points critiques d'audit fiscal avant le télé-dépôt officiel sur <strong>Sen-etafi</strong>.
              </p>
            </div>
            
            <div style="display:flex; align-items:center; gap:14px; background:#f9fafb; padding:10px 16px; border-radius:8px; border:1px solid #e5e7eb;">
              <div style="font-size:24px; font-weight:800; color:${taxAuditResult.stats.scoreFiscal >= 75 ? '#166534' : '#b45309'};">
                ${taxAuditResult.stats.scoreFiscal}<small style="font-size:12px;">/100</small>
              </div>
              <div>
                <div style="font-size:12px; font-weight:700; color:#1f2937;">Indice de Sécurité Fiscale</div>
                <div style="font-size:11px; color:#4b5563;">${esc(taxAuditResult.stats.statutGlobal)}</div>
              </div>
            </div>
          </div>

          <div style="display:flex; gap:12px; margin-top:16px; flex-wrap:wrap;">
            <span class="badge ok" style="font-weight:700; display:inline-flex; align-items:center; gap:5px;">${ICONS.check} ${taxAuditResult.stats.nbConformes} contrôles conformes</span>
            <span class="badge warn" style="font-weight:700; display:inline-flex; align-items:center; gap:5px;">${ICONS.alertWarn} ${taxAuditResult.stats.nbVigilance} points de vigilance</span>
            ${taxAuditResult.stats.nbRisqueEleve > 0 ? `<span class="badge bad" style="font-weight:700; display:inline-flex; align-items:center; gap:5px;">${ICONS.alertBlock} ${taxAuditResult.stats.nbRisqueEleve} risque(s) élevé(s) de redressement</span>` : ''}
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:14px;">
          ${taxAuditResult.audits.map(a => `
            <div class="card" style="padding:16px 20px; border-left:4px solid ${a.severite === 'risque_eleve' ? '#ef4444' : (a.severite === 'vigilance' ? '#f59e0b' : '#10b981')};">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
                <div>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="badge ${a.severite === 'risque_eleve' ? 'bad' : (a.severite === 'vigilance' ? 'warn' : 'ok')}" style="font-weight:700; font-size:11px;">
                      ${a.severite === 'risque_eleve' ? `<span style="display:inline-flex; align-items:center; gap:4px;">${ICONS.alertBlock} Risque Élevé</span>` : (a.severite === 'vigilance' ? `<span style="display:inline-flex; align-items:center; gap:4px;">${ICONS.alertWarn} Vigilance Fiscale</span>` : `<span style="display:inline-flex; align-items:center; gap:4px;">${ICONS.check} Conforme</span>`)}
                    </span>
                    <strong style="font-size:15px; color:#111827;">${esc(a.titre)}</strong>
                  </div>
                  <div style="font-size:12px; color:#1e40af; font-weight:600; margin-top:3px; display:inline-flex; align-items:center; gap:5px;">
                    ${ICONS.book} Référence légale : ${esc(a.articleCGI)}
                  </div>
                </div>
                <span class="badge neutral" style="font-family:var(--mono); font-size:11px;">${esc(a.code)}</span>
              </div>

              <div style="margin-top:10px; font-size:13px; line-height:1.5; color:#374151;">
                <p style="margin:0 0 6px 0;"><strong>Constat financier :</strong> ${esc(a.constat)}</p>
                <div style="background:#f9fafb; padding:8px 12px; border-radius:6px; margin:6px 0; border:1px solid #f3f4f6;">
                  <strong style="color:#4b5563; font-size:12px;">Règle légale CGI :</strong> ${esc(a.regleLegale)}
                </div>
                ${a.severite !== 'ok' ? `
                  <div style="background:#fef2f2; color:#991b1b; padding:8px 12px; border-radius:6px; margin:6px 0; font-size:12.5px;">
                    <strong>Risque de redressement :</strong> ${esc(a.risqueEstime)}
                  </div>
                ` : ''}
                <div style="background:#f0fdf4; color:#166534; padding:8px 12px; border-radius:6px; margin-top:6px; font-size:12.5px;">
                  <strong style="display:inline-flex; align-items:center; gap:5px;">${ICONS.lightbulb} Recommandation fiscale FINSMART :</strong> ${esc(a.recommandation)}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 10. RAPPORT DE GESTION & RÉSOLUTIONS AGO (AUDSCGIE OHADA) -->
      <div class="analysis-tab-pane" id="pane-rapport-gestion" hidden>
        <div class="card" style="margin-bottom:20px; background:#fff;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px;">
            <div>
              <div style="display:inline-flex; align-items:center; gap:6px; background:#ecfdf5; color:#065f46; font-size:11.5px; font-weight:800; padding:2px 8px; border-radius:4px; text-transform:uppercase; margin-bottom:4px;">
                DROIT DES SOCIÉTÉS OHADA
              </div>
              <h2 style="margin:0; color:#123a32;">Rapport de Gestion & Résolutions de l'AGO</h2>
              <p class="muted small" style="margin:0;">Document juridique officiel conforme aux articles 138 à 144 et 346 de l'AUDSCGIE.</p>
            </div>
            <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
              <button type="button" class="btn sm" id="btnDownloadReportDocPane" style="background:#1e40af; border:1px solid #1d4ed8; color:#ffffff; font-weight:800; font-size:12.5px; padding:8px 18px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(30,64,175,0.25);">
                ${ICONS.word} <span>Télécharger le Rapport (.doc / Word)</span>
              </button>
              <button type="button" class="btn sm" id="btnPrintReportDocPane" style="background:#ffffff; border:1.5px solid #0f766e; color:#123a32; font-weight:800; font-size:12.5px; padding:8px 18px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                ${ICONS.printer} <span>Imprimer la liasse juridique (A4)</span>
              </button>
            </div>
          </div>
        </div>

        <!-- AFFICHAGE DIRECT DU DOCUMENT PRÉ-REMPLI -->
        <div style="border:1px solid var(--line); border-radius:8px; overflow:hidden; background:#e5e7eb; padding:20px 10px;">
          ${buildManagementReportHtml(managementReportData)}
        </div>
      </div>

      <!-- 11. SIMULATIONS & SCÉNARIOS N+1 -->
      <div class="analysis-tab-pane" id="pane-scenarios" hidden>
        <div class="card">
          <h2>Simulateur Financier & Projections N+1</h2>
          <p class="muted small">Ajustez les curseurs pour simuler l'impact instantané sur l'EBE, le résultat net, le BFR et la trésorerie nette.</p>
          <div class="grid3" style="margin:20px 0; background:#f9fafb; padding:18px; border-radius:8px;">
            <label>Variation Chiffre d'affaires (%) : <span id="valSimCA" style="font-weight:700; color:var(--brand);">+10%</span>
              <input type="range" id="sliderSimCA" min="-30" max="50" step="5" value="10">
            </label>
            <label>Gain de marge commerciale (%) : <span id="valSimMarge" style="font-weight:700; color:var(--brand);">+2 pts</span>
              <input type="range" id="sliderSimMarge" min="-5" max="10" step="1" value="2">
            </label>
            <label>Réduction délai clients DSO (jours) : <span id="valSimDSO" style="font-weight:700; color:var(--brand);">-15 j</span>
              <input type="range" id="sliderSimDSO" min="-45" max="30" step="5" value="-15">
            </label>
          </div>

          <div class="grid4" id="boxSimResults" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px;">
            <!-- Calculé dynamiquement -->
          </div>
        </div>
      </div>

      <!-- 12. FINSMART ANALYSTE (ASSISTANT CONVERSATIONNEL) -->
      <div class="analysis-tab-pane" id="pane-assistant" hidden>
        <div class="card" style="max-width:850px; margin:0 auto; margin-bottom:20px;">
          <h2 style="display:flex; align-items:center; gap:8px;">${ICONS.assistant} FINSMART Analyste – Votre copilote financier</h2>
          <p class="muted small">Interrogez Finsmart sur les états financiers réels de ${esc(snapshot.metadata.denomination)}.</p>

          <div id="aiChatBox" style="height:320px; overflow-y:auto; border:1px solid var(--line); border-radius:8px; padding:16px; background:#fbfcfb; display:flex; flex-direction:column; gap:12px; margin-bottom:14px;">
            <div style="background:#eef2f6; padding:10px 14px; border-radius:8px; font-size:13px; line-height:1.5; max-width:85%;">
              Bonjour ! Je suis <strong>FINSMART Analyste</strong>. J'ai analysé en détail les 100 indicateurs financiers de <strong>${esc(snapshot.metadata.denomination)}</strong> pour l'exercice ${esc(snapshot.metadata.anneeN)}. Quelle question souhaitez-vous me poser ?
            </div>
          </div>

          <div style="display:flex; gap:8px;">
            <input type="text" id="aiQuestionInput" class="search" placeholder="Ex: Pourquoi ma trésorerie a baissé ? Mon endettement est-il risqué ?" style="flex:1;">
            <button type="button" class="btn sm" id="btnSendAiQuestion" style="background:#123a32; border:1.5px solid #0f766e; color:#ffffff; font-weight:800; padding:8px 18px; border-radius:6px; cursor:pointer;">Envoyer</button>
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px; align-items:center;">
            <span class="small muted" style="font-weight:700;">Suggestions :</span>
            <button type="button" class="btn sm btn-suggest-q" data-q="Quels postes expliquent la trésorerie ?" style="background:#f1f5f9; border:1px solid #cbd5e1; color:#0f172a; font-weight:700; font-size:11.5px; padding:5px 12px; border-radius:999px; cursor:pointer;">Trésorerie & Cash</button>
            <button type="button" class="btn sm btn-suggest-q" data-q="Mon niveau d'endettement est-il soutenable ?" style="background:#f1f5f9; border:1px solid #cbd5e1; color:#0f172a; font-weight:700; font-size:11.5px; padding:5px 12px; border-radius:999px; cursor:pointer;">Dette & Risques</button>
            <button type="button" class="btn sm btn-suggest-q" data-q="Comment améliorer mon BFR ?" style="background:#f1f5f9; border:1px solid #cbd5e1; color:#0f172a; font-weight:700; font-size:11.5px; padding:5px 12px; border-radius:999px; cursor:pointer;">Optimisation BFR</button>
          </div>
        </div>

        <!-- INVITATION VERS LE COCKPIT DE RENFORCEMENT -->
        <div class="card" style="max-width:850px; margin:0 auto; padding:18px 22px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; text-align:center;">
          <p style="margin:0 0 10px 0; font-size:13.5px; color:#334155; line-height:1.5;">
            💡 <strong>Vous disposez de pièces de gestion ou de précisions qualitatives ?</strong><br>
            <span style="font-size:12px; color:#64748b;">(Grand livre, balance détaillée, inventaire, rééchelonnement bancaire, faits marquants de gestion)</span>
          </p>
          <button type="button" class="btn sm" id="btnSwitchToRefinementFromAssistant" style="background:#123a32; border:1.5px solid #0f766e; color:#ffffff; font-weight:800; font-size:13px; padding:10px 20px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 3px 10px rgba(18,58,50,0.25);">
            <span>🚀</span> <span>Accéder au Cockpit de Renforcement de l'Analyse</span>
          </button>
        </div>
      </div>

      <!-- 13. ÉTATS FINANCIERS OFFICIELS SYSCOHADA -->
      <div class="analysis-tab-pane" id="pane-etats-officiels" hidden>
        <div class="card" style="margin-bottom:20px;">
          ${buildFinancialStatementsHtml(snapshot)}
        </div>
      </div>

    </div>
  `;

  setupAnalysisTabs();
  setupSimulationSliders(data);
  setupAiAssistant(data);
  setupExportButtons(data);
}

function renderKpiCard(title, valN, valN1, varPct, unit, code) {
  const isPos = varPct !== null && varPct >= 0;
  const hasVar = varPct !== null && varPct !== undefined;
  return `
    <div class="analysis-kpi-tile">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="kpi-label">${esc(title)}</span>
        <span class="kpi-badge-code">${esc(code)}</span>
      </div>
      <div class="kpi-value">
        ${fmt(valN)} <small style="font-size:12px; font-weight:600; color:#64748b;">${esc(unit === 'FCFA' ? 'F' : (unit === '%' ? '%' : ''))}</small>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; font-size:11.5px;">
        <span style="color:#64748b;">${valN1 !== null && valN1 !== undefined ? `N-1 : ${fmt(valN1)}` : 'Exercice N'}</span>
        ${hasVar ? `
          <span class="trend-pill ${isPos ? 'up' : 'down'}">
            ${isPos ? ICONS.trendUp : ICONS.trendDown}
            ${isPos ? '+' : ''}${varPct}%
          </span>
        ` : ''}
      </div>
    </div>
  `;
}

function renderSigRow(label, n, n1, isBold = false, isHighlight = false) {
  const abs = (n !== null && n1 !== null) ? n - n1 : null;
  const pct = (n !== null && n1 !== null && Math.abs(n1) > 0) ? Math.round((abs / Math.abs(n1)) * 100) : null;
  const style = isHighlight ? 'background:#ecfdf5; font-weight:800;' : (isBold ? 'font-weight:700;' : '');
  return `
    <tr style="${style}">
      <td>${esc(label)}</td>
      <td style="text-align:right;">${fmt(n)}</td>
      <td style="text-align:right; color:var(--muted);">${fmt(n1)}</td>
      <td style="text-align:right;">${abs !== null ? (abs > 0 ? '+' : '') + fmt(abs) : '—'}</td>
      <td style="text-align:right;">${pct !== null ? (pct > 0 ? '+' : '') + pct + '%' : '—'}</td>
      <td style="text-align:right; color:var(--muted);">${currentAnalysisData?.metricsResult?.metricsMap?.get('IND_01')?.valN > 0 ? Math.round(n * 100 / currentAnalysisData.metricsResult.metricsMap.get('IND_01').valN) + '%' : '—'}</td>
    </tr>
  `;
}

function setupAnalysisTabs() {
  const tabs = document.querySelectorAll('#analysisTabsNav .analysis-tab-btn');
  const panes = document.querySelectorAll('.analysis-tab-pane');

  const switchTo = target => {
    tabs.forEach(x => x.classList.toggle('active', x.dataset.tab === target));
    panes.forEach(p => {
      p.hidden = p.id !== `pane-${target}`;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  tabs.forEach(t => t.addEventListener('click', () => {
    switchTo(t.dataset.tab);
  }));

  // Boutons stratégiques de redirection vers le renforcement de l'analyse
  document.getElementById('btnHeaderRefineAnalysis')?.addEventListener('click', () => {
    switchTo('renforcement');
  });

  document.getElementById('btnGoToRefinement')?.addEventListener('click', () => {
    switchTo('renforcement');
  });

  document.getElementById('btnSwitchToRefinementFromAssistant')?.addEventListener('click', () => {
    switchTo('renforcement');
  });
}

function setupSimulationSliders(data) {
  const sliderCA = document.getElementById('sliderSimCA');
  const sliderMarge = document.getElementById('sliderSimMarge');
  const sliderDSO = document.getElementById('sliderSimDSO');
  if (!sliderCA || !sliderMarge || !sliderDSO) return;

  function updateSim() {
    const dCA = Number(sliderCA.value);
    const dMarge = Number(sliderMarge.value);
    const dDSO = Number(sliderDSO.value);

    document.getElementById('valSimCA').textContent = `${dCA > 0 ? '+' : ''}${dCA}%`;
    document.getElementById('valSimMarge').textContent = `${dMarge > 0 ? '+' : ''}${dMarge} pts`;
    document.getElementById('valSimDSO').textContent = `${dDSO > 0 ? '+' : ''}${dDSO} j`;

    const baseCA = data.snapshot.cr.chiffreAffaires.n;
    const baseEBE = data.snapshot.cr.excedentBrutExploitation.n;
    const baseRN = data.snapshot.cr.resultatNet.n;
    const baseTN = data.snapshot.equilibre.tresorerieNette.n;

    const newCA = baseCA * (1 + dCA / 100);
    const deltaCA = newCA - baseCA;
    // Marge additionnelle
    const gainMarge = (deltaCA * 0.3) + (newCA * (dMarge / 100));
    const newEBE = baseEBE + gainMarge;
    const impactRN = gainMarge >= 0 ? gainMarge * 0.7 : gainMarge; // IS 30% Sénégal sur gain positif
    const newRN = baseRN + impactRN;
    const cashLibereDSO = (newCA * 1.18 / 365) * (-dDSO);
    const newTN = baseTN + impactRN + cashLibereDSO;

    const fmtDelta = v => `${v > 0 ? '+' : ''}${fmt(v)} F`;
    const colorDelta = v => (v >= 0 ? '#166534' : '#dc2626');

    const box = document.getElementById('boxSimResults');
    if (box) {
      box.innerHTML = `
        <div class="card" style="padding:12px; background:#fff; text-align:center;">
          <div style="font-size:11px; color:var(--muted);">Nouveau CA projeté</div>
          <div style="font-size:16px; font-weight:800; color:var(--brand);">${fmt(newCA)} F</div>
          <div style="font-size:11px; color:${colorDelta(deltaCA)};">${fmtDelta(deltaCA)}</div>
        </div>
        <div class="card" style="padding:12px; background:#fff; text-align:center;">
          <div style="font-size:11px; color:var(--muted);">Nouvel EBE estimé</div>
          <div style="font-size:16px; font-weight:800; color:${newEBE >= 0 ? '#15803d' : '#dc2626'};">${fmt(newEBE)} F</div>
          <div style="font-size:11px; color:${colorDelta(gainMarge)};">${fmtDelta(gainMarge)}</div>
        </div>
        <div class="card" style="padding:12px; background:#fff; text-align:center;">
          <div style="font-size:11px; color:var(--muted);">Nouveau Résultat Net</div>
          <div style="font-size:16px; font-weight:800; color:${newRN >= 0 ? '#0284c7' : '#dc2626'};">${fmt(newRN)} F</div>
          <div style="font-size:11px; color:${colorDelta(impactRN)};">${fmtDelta(impactRN)}</div>
        </div>
        <div class="card" style="padding:12px; background:#fff; text-align:center;">
          <div style="font-size:11px; color:var(--muted);">Impact Cash & Trésorerie</div>
          <div style="font-size:16px; font-weight:800; color:${newTN >= 0 ? '#166534' : '#dc2626'};">${fmt(newTN)} F</div>
          <div style="font-size:11px; color:${colorDelta(cashLibereDSO)};">Cash DSO : ${fmtDelta(cashLibereDSO)}</div>
        </div>
      `;
    }
  }

  sliderCA.addEventListener('input', updateSim);
  sliderMarge.addEventListener('input', updateSim);
  sliderDSO.addEventListener('input', updateSim);
  updateSim();
}

function setupAiAssistant(data) {
  const box = document.getElementById('aiChatBox');
  const input = document.getElementById('aiQuestionInput');
  const btn = document.getElementById('btnSendAiQuestion');
  if (!box || !input || !btn) return;

  const uploadedExtras = {
    notes: '',
    documents: []
  };

  async function ask(q) {
    if (!q || !q.trim()) return;
    const userMsg = document.createElement('div');
    userMsg.style.cssText = 'background:var(--brand); color:#fff; padding:10px 14px; border-radius:8px; font-size:13px; line-height:1.5; align-self:flex-end; max-width:85%;';
    userMsg.textContent = q;
    box.appendChild(userMsg);
    input.value = '';
    box.scrollTop = box.scrollHeight;

    const loadingId = 'ai-loading-' + Date.now();
    const aiMsg = document.createElement('div');
    aiMsg.style.cssText = 'background:#eef2f6; padding:10px 14px; border-radius:8px; font-size:13px; line-height:1.5; align-self:flex-start; max-width:85%;';
    aiMsg.innerHTML = `<strong style="display:flex; align-items:center; gap:6px;"><span>${ICONS.assistant}</span> FINSMART Analyste :</strong><div style="margin-top:6px; color:#64748b; font-style:italic;" id="${loadingId}">Analyse financière en cours...</div>`;
    box.appendChild(aiMsg);
    box.scrollTop = box.scrollHeight;

    try {
      const answer = await askFinancialAnalyst(q, data.snapshot, data.metricsResult, data.controlsResult, uploadedExtras);
      const targetDiv = document.getElementById(loadingId);
      if (targetDiv) {
        const formatted = esc(answer)
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/\n\n/g, '<br><br>')
          .replace(/\n/g, '<br>');
        targetDiv.outerHTML = `<div style="margin-top:6px; line-height:1.6;">${formatted}</div>`;
      }
    } catch (e) {
      const targetDiv = document.getElementById(loadingId);
      if (targetDiv) {
        targetDiv.outerHTML = `<div style="margin-top:6px; color:#dc2626;">Désolé, une erreur est survenue lors de l'analyse financière.</div>`;
      }
    }
    box.scrollTop = box.scrollHeight;
  }

  btn.addEventListener('click', () => ask(input.value));
  input.addEventListener('keydown', e => { if (e.key === 'Enter') ask(input.value); });
  document.querySelectorAll('.btn-suggest-q').forEach(b => b.addEventListener('click', () => ask(b.dataset.q)));

  // GESTION DES RECOMMANDATIONS DE FINSMART POUR PARFAIRE L'ANALYSE
  const btnNeeds = document.getElementById('btnRequestAiNeeds');
  const reqBox = document.getElementById('aiRequirementsList');
  const reqItems = document.getElementById('aiRequirementsItems');
  if (btnNeeds && reqBox && reqItems) {
    btnNeeds.addEventListener('click', async () => {
      btnNeeds.disabled = true;
      btnNeeds.innerHTML = '<span>⏳</span> Recherche des informations complémentaires...';
      try {
        const reqs = await generateMissingRequirements(data.snapshot, data.metricsResult, data.controlsResult);
        reqBox.style.display = 'block';
        reqItems.innerHTML = reqs.map((r, i) => `
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:10px 12px; display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
            <div>
              <div style="font-weight:700; color:var(--ink); font-size:12.5px;">${i + 1}. ${esc(r.titre)}</div>
              <div style="font-size:11.5px; color:#475569; margin-top:2px;"><strong>Constat :</strong> ${esc(r.motif)}</div>
              <div style="font-size:11px; color:#166534; margin-top:2px;"><strong>Intérêt :</strong> ${esc(r.interet)} <span class="badge neutral" style="font-size:10px; margin-left:4px;">${esc(r.formats)}</span></div>
            </div>
            <button type="button" class="btn sm btn-prefill-need" data-title="${esc(r.titre)}" style="white-space:nowrap; font-size:11.5px; background:#f1f5f9; border:1.5px solid #94a3b8; color:#0f172a; font-weight:700; border-radius:5px; padding:5px 12px; cursor:pointer;">
              Fournir ce point →
            </button>
          </div>
        `).join('');

        reqItems.querySelectorAll('.btn-prefill-need').forEach(btnNeed => {
          btnNeed.addEventListener('click', () => {
            const txt = document.getElementById('txtExtraNotes');
            if (txt) {
              txt.value = (txt.value ? txt.value + '\n\n' : '') + `[À propos de : ${btnNeed.dataset.title}] : `;
              txt.focus();
            }
          });
        });
      } catch (err) {
        console.error(err);
      } finally {
        btnNeeds.disabled = false;
        btnNeeds.innerHTML = '<span>📋</span> Informations complémentaires';
      }
    });
  }

  // GESTION DU DÉPÔT DE DOCUMENTS COMPLÉMENTAIRES
  const inputFiles = document.getElementById('inputExtraFiles');
  const filesList = document.getElementById('extraFilesList');
  const dropzone = document.getElementById('dropzoneExtras');

  function renderFileList() {
    if (!filesList) return;
    if (!uploadedExtras.documents.length) {
      filesList.innerHTML = '<span class="muted" style="font-size:11px;">Aucun document téléversé pour l\'instant.</span>';
      return;
    }
    filesList.innerHTML = uploadedExtras.documents.map((d, i) => `
      <div style="background:#f1f5f9; padding:4px 8px; border-radius:4px; display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:600; color:var(--brand); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:240px;">
          📄 ${esc(d.name)} <small style="color:#64748b;">(${esc(d.size)})</small>
        </span>
        <button type="button" class="link small btn-remove-doc" data-idx="${i}" style="color:#dc2626; font-weight:700;">✕</button>
      </div>
    `).join('');

    filesList.querySelectorAll('.btn-remove-doc').forEach(b => {
      b.addEventListener('click', () => {
        uploadedExtras.documents.splice(+b.dataset.idx, 1);
        renderFileList();
      });
    });
  }

  async function handleFiles(files) {
    if (!files || !files.length) return;
    for (const f of Array.from(files)) {
      const sizeStr = f.size < 1024 * 1024 ? `${Math.round(f.size / 1024)} Ko` : `${(f.size / (1024 * 1024)).toFixed(1)} Mo`;
      let content = '';
      try {
        if (f.name.endsWith('.csv') || f.name.endsWith('.txt')) {
          content = await f.text();
        } else if (f.name.endsWith('.xlsx') || f.name.endsWith('.xls')) {
          if (window.XLSX) {
            const buf = await f.arrayBuffer();
            const wb = window.XLSX.read(buf, { type: 'array' });
            content = wb.SheetNames.slice(0, 3).map(n => `Feuille: ${n}\n` + window.XLSX.utils.sheet_to_csv(wb.Sheets[n]).slice(0, 2000)).join('\n');
          } else {
            content = `Classeur Excel: ${f.name}`;
          }
        } else {
          content = `Fichier document annexé: ${f.name} (${f.type || 'format document'})`;
        }
      } catch (e) {
        content = `Fichier: ${f.name}`;
      }

      uploadedExtras.documents.push({
        name: f.name,
        size: sizeStr,
        content: content.slice(0, 3500)
      });
    }
    renderFileList();
  }

  if (inputFiles) {
    inputFiles.addEventListener('change', () => handleFiles(inputFiles.files));
  }
  if (dropzone) {
    dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.style.borderColor = 'var(--brand)'; });
    dropzone.addEventListener('dragleave', () => { dropzone.style.borderColor = '#cbd5e1'; });
    dropzone.addEventListener('drop', e => {
      e.preventDefault();
      dropzone.style.borderColor = '#cbd5e1';
      handleFiles(e.dataTransfer.files);
    });
  }

  // GESTION DU BOUTON D'AFFINEMENT AVEC FINSMART
  const btnRun = document.getElementById('btnRunRefinement');
  const txtNotes = document.getElementById('txtExtraNotes');
  const boxResult = document.getElementById('boxRefinementResult');
  const resContent = document.getElementById('refinementContent');
  const resTime = document.getElementById('refinementTimestamp');
  let lastRefinedText = '';

  if (btnRun && txtNotes && boxResult && resContent) {
    btnRun.addEventListener('click', async () => {
      uploadedExtras.notes = txtNotes.value.trim();
      if (!uploadedExtras.notes && !uploadedExtras.documents.length) {
        alert('Veuillez déposer au moins un document ou saisir des informations qualitatives dans le champ texte pour affiner l\'analyse.');
        return;
      }

      btnRun.disabled = true;
      btnRun.innerHTML = '<span>⏳</span> Affinement par Finsmart en cours...';

      try {
        const result = await refineFinancialAnalysisWithExtras(uploadedExtras, data.snapshot, data.metricsResult, data.controlsResult);
        lastRefinedText = result.content;
        boxResult.style.display = 'block';
        resTime.textContent = 'Affiné à l\'instant';
        const formatted = esc(result.content)
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/\n\n/g, '<br><br>')
          .replace(/\n/g, '<br>');
        resContent.innerHTML = formatted;
        boxResult.scrollIntoView({ behavior: 'smooth' });

        // Ajouter un message dans le chat pour signaler l'intégration
        const aiMsg = document.createElement('div');
        aiMsg.style.cssText = 'background:#f0fdf4; border:1px solid #86efac; padding:10px 14px; border-radius:8px; font-size:13px; line-height:1.5; align-self:flex-start; max-width:85%;';
        aiMsg.innerHTML = `<strong style="color:#166534;">FINSMART Analyste :</strong><br>J'ai bien intégré vos pièces complémentaires (${uploadedExtras.documents.length} document(s) et note d'éclairage). L'analyse financière et mes prochaines réponses tiendront pleinement compte de ces éléments !`;
        box.appendChild(aiMsg);
        box.scrollTop = box.scrollHeight;
      } catch (err) {
        console.error(err);
        alert('Erreur lors de l\'affinement : ' + err.message);
      } finally {
        btnRun.disabled = false;
        btnRun.innerHTML = '<span>🚀</span> Affiner l\'analyse financière avec Finsmart';
      }
    });

    document.getElementById('btnDownloadRefinementDoc')?.addEventListener('click', () => {
      const text = lastRefinedText || resContent?.innerText || '';
      if (!text) return;
      exportStrategicNoteDoc(data.snapshot, text, data.metricsResult);
    });

    document.getElementById('btnPrintRefinementDoc')?.addEventListener('click', () => {
      const text = resContent?.innerHTML || '';
      if (!text) return;
      printIsolatedHtml(`Note d'Orientation Stratégique - ${data.snapshot.metadata.denomination}`, `
        <div style="border-bottom:2px solid #166534; padding-bottom:8px; margin-bottom:14px;">
          <h2 style="color:#166534; margin:0;">${esc(data.snapshot.metadata.denomination)}</h2>
          <div style="font-size:12px; color:#4b5563; margin-top:2px;">
            Note d'Orientation Stratégique & Recommandations Décisionnelles · Exercice ${esc(data.snapshot.metadata.anneeN)} · Modèle SYSCOHADA Révisé
          </div>
        </div>
        <div style="line-height:1.6; font-size:10pt;">${text}</div>
      `, data.snapshot.metadata);
    });

    document.getElementById('btnCopyRefinementText')?.addEventListener('click', async () => {
      const text = lastRefinedText || resContent?.innerText || '';
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const b = document.getElementById('btnCopyRefinementText');
        if (b) {
          b.innerHTML = '<span>✓</span> <span>Copié !</span>';
          setTimeout(() => { b.innerHTML = '<span>📋</span> <span>Copier</span>'; }, 2000);
        }
      } catch (e) {
        console.warn('Erreur copie presse-papier:', e);
      }
    });
  }
}

function setupExportButtons(data) {
  // Impression du rapport d'analyse financière officiel A4 (formalise sans éléments superflus)
  document.getElementById('btnPrintAnalysisReport')?.addEventListener('click', () => {
    printOfficialA4FinancialReport(data);
  });

  // Export Excel du catalogue complet des 100 indicateurs financiers (avec fiche de synthèse)
  document.getElementById('btnExportAnalysisXlsx')?.addEventListener('click', () => {
    export100MetricsToExcel(data);
  });
  document.getElementById('btnExportMetricsCsv')?.addEventListener('click', () => {
    export100MetricsToExcel(data);
  });

  // Téléchargement du classeur Excel officiel de la liasse DGID (.xlsx)
  document.getElementById('btnHeaderDownloadLiasse')?.addEventListener('click', () => {
    const filename = `FINSMART_Etats_Financiers_DGID_${data.snapshot.metadata?.anneeN || 'N'}_${(data.snapshot.metadata?.denomination || 'Entreprise').replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`;
    downloadOfficialLiasseXlsx(data.snapshot?.wb || data.wb, filename);
  });

  // Téléchargement Synthèse Décisionnelle (.doc / Word)
  document.getElementById('btnDlExecSummaryDoc')?.addEventListener('click', () => {
    exportExecutiveSummaryDoc(data.snapshot, data.narrativeResult, data.metricsResult, data.controlsResult);
  });

  // Impression A4 officielle de la synthèse exécutive (document formel et épuré)
  document.getElementById('btnPrintExecSummary')?.addEventListener('click', () => {
    printOfficialA4FinancialReport(data);
  });

  // Téléchargement et impression du Rapport de Gestion & AGO
  document.getElementById('btnDownloadReportDoc')?.addEventListener('click', () => {
    downloadManagementReportDoc(data.managementReportData);
  });

  document.getElementById('btnDownloadReportDocPane')?.addEventListener('click', () => {
    downloadManagementReportDoc(data.managementReportData);
  });

  document.getElementById('btnPrintReportDocPane')?.addEventListener('click', () => {
    printManagementReport(data.managementReportData);
  });

  // Visualiseur des états officiels
  document.getElementById('btnHeaderViewEtats')?.addEventListener('click', () => {
    openFinancialStatementsModal(data.snapshot, { wb: data.snapshot?.wb || data.wb });
  });

  const paneEtats = document.getElementById('pane-etats-officiels');
  if (paneEtats) {
    setupFinancialStatementsTabs(paneEtats, data.snapshot);
  }
}

function exportAnalysisToCsvOrExcel(data) {
  export100MetricsToExcel(data);
}
