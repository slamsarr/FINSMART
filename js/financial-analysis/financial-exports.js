/**
 * FINSMART – Module Export & Formalisation Institutionnelle des Documents
 * Génère des documents à formalisme professionnel élevé :
 * 1. Rapport de Gestion & Résolutions d'AGO (.doc / Word & Impression A4)
 * 2. Note d'Orientation Financière Stratégique & Recommandations (.doc / Word & Impression A4)
 * 3. Synthèse Exécutive & Diagnostic Décisionnel de Direction (.doc / Word)
 * 4. Liasse Fiscale Officielle (.xlsx / Excel)
 * 5. Moteur d'impression isolée haute fidélité (A4 portrait)
 */

const fmt = n => (typeof n === 'number' && !isNaN(n) ? (Math.round(n) || 0).toLocaleString('fr-FR').replace(/ | /g, ' ') : String(n ?? '—'));
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Moteur d'impression dédié isolant le document pour une mise en page A4 parfaite.
 * Intègre un en-tête de page répété institutionnel (running header) et un pied de page normé
 * permettant d'identifier immédiatement tous les éléments sur chaque page imprimée.
 * @param {string} title
 * @param {string} htmlContent
 * @param {object} [metadata]
 */
export function printIsolatedHtml(title, htmlContent, metadata = null) {
  const meta = metadata || {
    denomination: (title.split(' - ')[1] || title.split(' - ')[0] || 'ENTREPRISE').trim(),
    anneeN: new Date().getFullYear(),
    ninea: '',
    rccm: ''
  };

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="utf-8">
      <title>${esc(title)}</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 10mm 14mm 12mm 14mm;
        }
        @page :left {
          @bottom-right { content: "Page " counter(page); }
        }
        @page :right {
          @bottom-right { content: "Page " counter(page); }
        }
        body {
          font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif;
          font-size: 9.5pt;
          line-height: 1.4;
          color: #111827;
          background: #ffffff;
          margin: 0;
          padding: 0;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        h1, h2, h3, h4 { color: #123a32; margin-top: 12pt; margin-bottom: 5pt; page-break-after: avoid; break-after: avoid; }
        p { margin: 0 0 6pt 0; text-align: justify; line-height: 1.4; }
        .doc-section {
          page-break-inside: avoid;
          break-inside: avoid;
          margin-bottom: 12pt;
        }
        table {
          border-collapse: collapse;
          width: 100%;
          margin: 8pt 0 10pt 0;
          font-size: 8.8pt;
          page-break-inside: auto;
        }
        thead {
          display: table-header-group;
        }
        tr {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        th {
          background-color: #123a32 !important;
          color: #ffffff !important;
          font-weight: 700;
          text-align: left;
          padding: 5pt 7pt;
          border: 1pt solid #123a32;
        }
        td {
          padding: 4.5pt 7pt;
          border: 1pt solid #d1d5db;
        }
        tr.zebra { background-color: #f9fafb !important; }
        .num { text-align: right; font-variant-numeric: tabular-nums; }
        .page-break { page-break-before: always; break-before: page; }
        .no-print, button, .btn, input, select, .fs-sheet-nav, .fs-search-box, .fs-toolbar, .analysis-tab-btn, .dashboard-actions {
          display: none !important;
        }
        .signature-block {
          margin-top: 24pt;
          display: flex;
          justify-content: space-between;
          page-break-inside: avoid;
          break-inside: avoid;
        }

        /* Structure d'en-tête et pied de page récurrents pour identification de chaque page */
        .report-print-container {
          border-collapse: collapse;
          width: 100%;
          margin: 0;
          border: none !important;
          background: transparent !important;
        }
        .print-running-th,
        .print-running-td {
          border: none !important;
          background: transparent !important;
          color: inherit !important;
          font-weight: normal;
          padding: 0 !important;
        }
        .report-print-container > thead {
          display: table-header-group;
        }
        .report-print-container > tfoot {
          display: table-footer-group;
        }
        .print-running-header {
          width: 100%;
          border-bottom: 1.5pt solid #123a32;
          padding-bottom: 4pt;
          margin-bottom: 8pt;
        }
        .print-running-table {
          width: 100%;
          border-collapse: collapse;
          border: none !important;
          margin: 0 !important;
          font-family: 'Segoe UI', Arial, sans-serif;
          font-size: 8pt;
          line-height: 1.25;
        }
        .print-running-table td {
          border: none !important;
          background: transparent !important;
          padding: 0 !important;
          vertical-align: bottom;
        }
        .print-running-footer {
          width: 100%;
          border-top: 1pt solid #cbd5e1;
          padding-top: 4pt;
          margin-top: 8pt;
        }
        .print-running-footer-table {
          width: 100%;
          border-collapse: collapse;
          border: none !important;
          margin: 0 !important;
          font-family: 'Segoe UI', Arial, sans-serif;
          font-size: 7.5pt;
          color: #6b7280;
          line-height: 1.2;
        }
        .print-running-footer-table td {
          border: none !important;
          background: transparent !important;
          padding: 0 !important;
        }
      </style>
    </head>
    <body>
      <table class="report-print-container">
        <thead>
          <tr>
            <th class="print-running-th">
              <div class="print-running-header">
                <table class="print-running-table">
                  <tr>
                    <td style="text-align:left; width:38%;">
                      <div style="font-weight:800; color:#123a32; text-transform:uppercase; font-size:8.5pt;">${esc(meta.denomination || 'ENTREPRISE')}</div>
                      <div style="font-size:7.5pt; color:#4b5563;">NINEA : ${esc(meta.ninea || 'Non renseigné')}${meta.rccm ? ` · RCCM : ${esc(meta.rccm)}` : ''}</div>
                    </td>
                    <td style="text-align:center; width:34%;">
                      <div style="font-weight:700; color:#0f766e; text-transform:uppercase; font-size:8pt; letter-spacing:0.3pt;">${esc(title)}</div>
                      <div style="font-size:7pt; color:#6b7280;">Système Comptable SYSCOHADA Révisé (AUDCIF)</div>
                    </td>
                    <td style="text-align:right; width:28%;">
                      <div style="font-weight:700; color:#123a32; font-size:8pt;">Exercice clos le 31/12/${esc(meta.anneeN || new Date().getFullYear())}</div>
                      <div style="font-size:7pt; color:#6b7280;">Édité le ${new Date().toLocaleDateString('fr-FR')}</div>
                    </td>
                  </tr>
                </table>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="print-running-td">
              ${htmlContent}
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td class="print-running-td">
              <div class="print-running-footer">
                <table class="print-running-footer-table">
                  <tr>
                    <td style="text-align:left;">FINSMART SaaS · Modèle Déclaratif DGID SEN-ETAFI</td>
                    <td style="text-align:center;">Document Officiel de Gouvernance & Diagnostic Financier</td>
                    <td style="text-align:right; color:#123a32; font-weight:600;">OHADA AUDCIF · Édition Certifiée</td>
                  </tr>
                </table>
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </body>
    </html>
  `);
  doc.close();

  iframe.contentWindow.focus();
  setTimeout(() => {
    try {
      iframe.contentWindow.print();
    } catch (e) {
      console.warn('Erreur impression iframe, repli:', e);
      window.print();
    } finally {
      setTimeout(() => {
        if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
        else iframe?.remove?.();
      }, 1500);
    }
  }, 400);
}

/**
 * Télécharge un fichier Microsoft Word (.doc) universel avec styles Office XML natifs.
 * @param {string} filename 
 * @param {string} title 
 * @param {string} bodyHtml 
 */
function downloadWordDocument(filename, title, bodyHtml) {
  const wordTemplate = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${esc(title)}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        @page Section1 {
          size: 595.3pt 841.9pt; /* A4 */
          margin: 45pt 45pt 45pt 45pt;
          mso-header-margin: 36pt;
          mso-footer-margin: 36pt;
          mso-paper-source: 0;
        }
        div.Section1 { page: Section1; }
        body {
          font-family: 'Calibri', 'Segoe UI', Arial, sans-serif;
          font-size: 11pt;
          line-height: 1.35;
          color: #1f2937;
          background: #ffffff;
        }
        h1 { font-size: 16pt; color: #123a32; margin-top: 14pt; margin-bottom: 6pt; font-weight: bold; page-break-after: avoid; }
        h2 { font-size: 13pt; color: #123a32; margin-top: 12pt; margin-bottom: 5pt; font-weight: bold; border-bottom: 1.5pt solid #0f766e; padding-bottom: 3pt; page-break-after: avoid; }
        h3 { font-size: 11.5pt; color: #0f766e; margin-top: 10pt; margin-bottom: 4pt; font-weight: bold; page-break-after: avoid; }
        p { margin: 0 0 6pt 0; text-align: justify; line-height: 1.35; }
        .doc-section {
          page-break-inside: avoid;
          margin-bottom: 12pt;
        }
        table {
          border-collapse: collapse;
          width: 100%;
          margin: 8pt 0 10pt 0;
          font-size: 9.5pt;
        }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th {
          background-color: #123a32;
          color: #ffffff;
          font-weight: bold;
          text-align: left;
          padding: 5.5pt 7.5pt;
          border: 1pt solid #123a32;
        }
        td {
          padding: 4.5pt 7.5pt;
          border: 1pt solid #cbd5e1;
        }
        tr.zebra { background-color: #f8fafc; }
        .num { text-align: right; }
        .header-memo {
          border-bottom: 2pt solid #123a32;
          padding-bottom: 10pt;
          margin-bottom: 15pt;
        }
        .header-badge {
          background-color: #123a32;
          color: #ffffff;
          font-size: 9pt;
          font-weight: bold;
          padding: 3pt 6pt;
          display: inline-block;
          text-transform: uppercase;
        }
        .box-highlight {
          background-color: #f8fafc;
          border-left: 3.5pt solid #0f766e;
          padding: 8pt 12pt;
          margin: 10pt 0;
        }
        .box-resolution {
          background-color: #f9fafb;
          border-left: 3.5pt solid #123a32;
          padding: 8pt 12pt;
          margin: 8pt 0;
        }
        .signature-table {
          margin-top: 30pt;
          width: 100%;
          border: none;
        }
        .signature-table td {
          border: none;
          vertical-align: top;
        }
        .page-break {
          page-break-before: always;
          mso-special-character: line-break;
        }
      </style>
    </head>
    <body>
      <div class="Section1">
        ${bodyHtml}
      </div>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', wordTemplate], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    if (a && a.parentNode) a.parentNode.removeChild(a);
    else a?.remove?.();
  }, 1500);
}

/**
 * 1. Télécharge le Rapport de Gestion & Résolutions d'AGO (.doc / Word).
 * @param {object} data - Données générées par generateManagementReportData
 */
export function exportManagementReportDoc(data) {
  const { metadata, chiffresCles, allocation } = data;
  const isBenef = data.isBenef ?? !!allocation?.isBeneficiaire;
  const filename = `FINSMART_Rapport_Gestion_AGO_${metadata.anneeN}_${metadata.denomination.replace(/[^a-zA-Z0-9]/g, '_')}.doc`;

  const html = `
    <!-- EN-TÊTE INSTITUTIONNEL -->
    <div class="header-memo">
      <table style="width:100%; border:none; margin:0;">
        <tr>
          <td style="border:none; width:65%; vertical-align:top;">
            <div style="font-size:16pt; font-weight:bold; color:#123a32;">${esc(metadata.denomination)}</div>
            <div style="font-size:10pt; color:#4b5563; margin-top:2pt;">
              ${esc(metadata.formeJuridique || 'Société Commerciale')} ${metadata.capitalSocial ? `au capital de ${fmt(metadata.capitalSocial)} FCFA` : ''}
            </div>
            <div style="font-size:9pt; color:#6b7280; margin-top:2pt;">
              Siège social : ${esc(metadata.adresse || 'Dakar, Sénégal')} · NINEA : ${esc(metadata.ninea || 'Non renseigné')} · RCCM : ${esc(metadata.rccm || 'Non renseigné')}
            </div>
          </td>
          <td style="border:none; width:35%; text-align:right; vertical-align:top;">
            <div style="font-size:9pt; font-weight:bold; color:#123a32; text-transform:uppercase;">RÉFÉRENTIEL JURIDIQUE OHADA</div>
            <div style="font-size:8.5pt; color:#0f766e; margin-top:2pt;">AUDSCGIE Arts. 138-144 & 346</div>
            <div style="font-size:8.5pt; color:#6b7280; margin-top:2pt;">Système Comptable SYSCOHADA</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- TITRE OFFICIEL -->
    <div style="text-align:center; margin:16pt 0; background-color:#f8fafc; border:1pt solid #cbd5e1; padding:12pt;">
      <h1 style="margin:0; font-size:16pt; color:#123a32; letter-spacing:0.5pt;">
        RAPPORT DE GESTION À L'ASSEMBLÉE GÉNÉRALE ORDINAIRE
      </h1>
      <div style="font-size:11pt; font-weight:bold; color:#0f766e; margin-top:4pt;">
        EXERCICE SOCIAL CLOS LE 31 DÉCEMBRE ${esc(metadata.anneeN)}
      </div>
    </div>

    <p><strong>Mesdames, Messieurs les Associés / Actionnaires,</strong></p>
    
    <p>
      Conformément aux dispositions de l'Acte Uniforme de l'OHADA relatif au droit des sociétés commerciales et du GIE (AUDSCGIE), nous avons l'honneur de vous soumettre pour approbation le rapport de gestion sur les opérations de la société <strong>${esc(metadata.denomination)}</strong> au titre de l'exercice social clos le 31 décembre ${esc(metadata.anneeN)}, ainsi que les états financiers de synthèse y afférents.
    </p>

    <h2>1. Situation et activité générale de la société au cours de l'exercice</h2>
    <p>
      Au cours de l'exercice clos le 31 décembre ${esc(metadata.anneeN)}, le chiffre d'affaires hors taxes de la société s'est établi à <strong>${fmt(chiffresCles.caN)} FCFA</strong>, contre <strong>${fmt(chiffresCles.caN1)} FCFA</strong> au titre de l'exercice antérieur, représentant une variation de <strong>${chiffresCles.varCaPct}%</strong>.
    </p>
    <p>
      La Valeur Ajoutée (VA) créée au cours de la période ressort à <strong>${fmt(chiffresCles.vaN)} FCFA</strong>, témoignant de la contribution économique directe de l'entreprise. L'Excédent Brut d'Exploitation (EBE) s'élève à <strong>${fmt(chiffresCles.ebeN)} FCFA</strong>.
    </p>

    <h2>2. Présentation des résultats financiers et des états de synthèse</h2>
    <p>
      L'exercice social ${esc(metadata.anneeN)} se clôture par un <strong>résultat net ${isBenef ? 'bénéficiaire' : 'déficitaire'}</strong> de <strong>${fmt(chiffresCles.rnN)} FCFA</strong>, contre ${fmt(chiffresCles.rnN1)} FCFA pour l'exercice précédent.
    </p>

    <!-- TABLEAU DE SYNTHÈSE DES COMPTES -->
    <table>
      <thead>
        <tr>
          <th>Rubrique Financière (SYSCOHADA Révisé)</th>
          <th style="text-align:right;">Exercice N (${esc(metadata.anneeN)})</th>
          <th style="text-align:right;">Exercice N-1 (${esc(metadata.anneeN1)})</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Chiffre d'affaires hors taxes</td>
          <td class="num" style="font-weight:bold;">${fmt(chiffresCles.caN)} FCFA</td>
          <td class="num">${fmt(chiffresCles.caN1)} FCFA</td>
        </tr>
        <tr class="zebra">
          <td>Valeur Ajoutée (VA)</td>
          <td class="num" style="font-weight:bold;">${fmt(chiffresCles.vaN)} FCFA</td>
          <td class="num">—</td>
        </tr>
        <tr>
          <td>Excédent Brut d'Exploitation (EBE)</td>
          <td class="num" style="font-weight:bold;">${fmt(chiffresCles.ebeN)} FCFA</td>
          <td class="num">—</td>
        </tr>
        <tr class="zebra">
          <td>Fonds de Roulement Net Global (FRNG)</td>
          <td class="num" style="font-weight:bold;">${fmt(chiffresCles.frngN)} FCFA</td>
          <td class="num">—</td>
        </tr>
        <tr>
          <td>Trésorerie Nette à la clôture</td>
          <td class="num" style="font-weight:bold;">${fmt(chiffresCles.tnN)} FCFA</td>
          <td class="num">—</td>
        </tr>
        <tr style="background-color:#eef2f6; font-weight:bold;">
          <td style="color:#123a32;">RÉSULTAT NET DE L'EXERCICE</td>
          <td class="num" style="color:#123a32;">${fmt(chiffresCles.rnN)} FCFA</td>
          <td class="num" style="color:#123a32;">${fmt(chiffresCles.rnN1)} FCFA</td>
        </tr>
      </tbody>
    </table>

    <h2>3. Proposition d'affectation du résultat (Conforme AUDSCGIE Art. 346)</h2>
    ${isBenef ? `
      <p>
        Nous vous proposons d'affecter le bénéfice net de l'exercice s'élevant à <strong>${fmt(allocation.resultatNet)} FCFA</strong> comme suit :
      </p>
      <ul>
        <li><strong>Dotation à la Réserve Légale (10%) :</strong> <strong>${fmt(allocation.reserveLegaleDotation)} FCFA</strong> (conformément à l'article 346 de l'AUDSCGIE).</li>
        <li><strong>Distribution aux associés / actionnaires à titre de dividendes :</strong> <strong>${fmt(allocation.dividendesProposes)} FCFA</strong>.</li>
        <li><strong>Affectation en Report à Nouveau créditeur :</strong> <strong>${fmt(allocation.reportANouveauNouveau)} FCFA</strong>.</li>
      </ul>
    ` : `
      <p>
        L'exercice s'étant achevé sur une perte nette de <strong>${fmt(Math.abs(allocation.resultatNet))} FCFA</strong>, nous vous proposons d'affecter l'intégralité de ce montant au compte <strong>« Report à Nouveau débiteur »</strong>.
      </p>
    `}

    <h2>4. Événements importants survenus depuis la clôture & Perspectives</h2>
    <p>
      Aucun événement postérieur de nature à altérer significativement la structure financière ou l'activité de la société n'est survenu depuis la clôture de l'exercice au 31 décembre ${esc(metadata.anneeN)}.
    </p>

    <h2>5. Conventions réglementées (AUDSCGIE Article 438)</h2>
    <p>
      Nous vous confirmons qu'aucune convention nouvelle réglementée au sens de l'article 438 de l'Acte Uniforme OHADA n'a été conclue au cours de l'exercice écoulé.
    </p>

    <!-- SECTION PROJET DES RÉSOLUTIONS D'AGO -->
    <div style="margin-top:24pt; border-top:2.5pt solid #123a32; padding-top:14pt; page-break-inside:avoid;">
      <div style="text-align:center; margin-bottom:12pt; background-color:#f8fafc; border:1pt solid #cbd5e1; padding:10pt;">
        <h1 style="margin:0; font-size:15pt; color:#123a32;">
          PROJET DES RÉSOLUTIONS SOUMISES À L'ASSEMBLÉE GÉNÉRALE ORDINAIRE
        </h1>
        <div style="font-size:10pt; color:#6b7280; margin-top:3pt;">Statuant sur les comptes clos au 31 décembre ${esc(metadata.anneeN)}</div>
      </div>

    <div class="box-resolution">
      <strong>PREMIÈRE RÉSOLUTION — Approbation des comptes annuels de synthèse</strong>
      <p style="margin-top:4pt;">
        L'Assemblée Générale Ordinaire, après avoir entendu la lecture du rapport de gestion, approuve dans toutes leurs parties les états financiers de synthèse (Bilan, Compte de résultat, TFT et Notes annexes) de l'exercice clos le 31 décembre ${esc(metadata.anneeN)} faisant ressortir un résultat net de ${fmt(chiffresCles.rnN)} FCFA.
      </p>
    </div>

    <div class="box-resolution">
      <strong>DEUXIÈME RÉSOLUTION — Quitus à la Gérance / Direction</strong>
      <p style="margin-top:4pt;">
        En conséquence de l'adoption de la résolution précédente, l'Assemblée Générale donne quitus entier, définitif et sans réserve à la Gérance pour l'accomplissement de sa mission au cours de l'exercice écoulé.
      </p>
    </div>

    <div class="box-resolution">
      <strong>TROISIÈME RÉSOLUTION — Affectation du résultat</strong>
      <p style="margin-top:4pt;">
        ${isBenef ? `
          L'Assemblée Générale approuve l'affectation du bénéfice net de ${fmt(allocation.resultatNet)} FCFA proposée par la Gérance :
          <br>• Réserve légale : ${fmt(allocation.reserveLegaleDotation)} FCFA
          <br>• Dividendes aux associés : ${fmt(allocation.dividendesProposes)} FCFA
          <br>• Report à nouveau : ${fmt(allocation.reportANouveauNouveau)} FCFA
        ` : `
          L'Assemblée Générale constate la perte de ${fmt(Math.abs(allocation.resultatNet))} FCFA et décide son affectation au compte Report à Nouveau débiteur.
        `}
      </p>
    </div>

    <div class="box-resolution">
      <strong>QUATRIÈME RÉSOLUTION — Conventions réglementées</strong>
      <p style="margin-top:4pt;">
        L'Assemblée Générale prend acte de l'absence de toute nouvelle convention réglementée visée à l'article 438 de l'AUDSCGIE.
      </p>
    </div>

    <div class="box-resolution">
      <strong>CINQUIÈME RÉSOLUTION — Pouvoirs pour formalités légales</strong>
      <p style="margin-top:4pt;">
        L'Assemblée Générale donne tous pouvoirs au porteur d'une copie ou d'un extrait du procès-verbal pour effectuer tous dépôts, publications et formalités prévues par la réglementation en vigueur.
      </p>
    </div>
  </div>

  <!-- BLOC DE SIGNATURE -->
    <table class="signature-table">
      <tr>
        <td style="width:50%;">
          <p>Fait à Dakar, le .........................................</p>
        </td>
        <td style="width:50%; text-align:center;">
          <strong>La Gérance / Le Conseil d'Administration</strong>
          <div style="height:45pt;"></div>
          <div style="border-top:1pt dashed #9ca3af; font-size:9pt; color:#6b7280; padding-top:3pt;">
            Signature précédée de la mention « Bon pour approbation »
          </div>
        </td>
      </tr>
    </table>
  `;

  downloadWordDocument(filename, `Rapport de Gestion & AGO - ${metadata.denomination}`, html);
}

/**
 * 2. Télécharge la Note d'Orientation Stratégique & Recommandations (.doc / Word).
 * Émise depuis le Cockpit de renforcement Finsmart.
 * @param {object} snapshot
 * @param {string} refinementContent
 * @param {object} metricsResult
 */
export function exportStrategicNoteDoc(snapshot, refinementContent, metricsResult = null) {
  const { metadata, cr, equilibre } = snapshot;
  const metricsMap = metricsResult?.metricsMap;
  const filename = `FINSMART_Note_Orientation_Strategique_${metadata.anneeN}_${metadata.denomination.replace(/[^a-zA-Z0-9]/g, '_')}.doc`;

  const formattedNote = esc(refinementContent)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');

  const html = `
    <!-- EN-TÊTE DE LA NOTE STRATÉGIQUE -->
    <div class="header-memo">
      <table style="width:100%; border:none; margin:0;">
        <tr>
          <td style="border:none; width:65%; vertical-align:top;">
            <div style="font-size:16pt; font-weight:bold; color:#123a32;">${esc(metadata.denomination)}</div>
            <div style="font-size:10pt; color:#4b5563; margin-top:2pt;">
              Direction Générale & Direction Financière
            </div>
            <div style="font-size:9pt; color:#6b7280; margin-top:2pt;">
              NINEA : ${esc(metadata.ninea || 'Non renseigné')} · Exercice comptable ${esc(metadata.anneeN)}
            </div>
          </td>
          <td style="border:none; width:35%; text-align:right; vertical-align:top;">
            <div class="header-badge">DOCUMENT DE DIRECTION</div>
            <div style="font-size:8.5pt; color:#0f766e; margin-top:3pt; font-weight:bold;">FINSMART ANALYSE PREMIUM</div>
            <div style="font-size:8.5pt; color:#6b7280; margin-top:2pt;">Émis le ${new Date().toLocaleDateString('fr-FR')}</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- TITRE OFFICIEL -->
    <div style="text-align:center; margin:16pt 0; background-color:#f0fdf4; border:1.5pt solid #86efac; padding:12pt;">
      <h1 style="margin:0; font-size:15pt; color:#166534;">
        NOTE D'ORIENTATION FINANCIÈRE STRATÉGIQUE & PLAN D'ACTION DÉCISIONNEL
      </h1>
      <div style="font-size:10pt; color:#15803d; margin-top:3pt; font-weight:bold;">
        Diagnostic approfondi et personnalisé sur la base des états financiers réels et pièces de gestion
      </div>
    </div>

    <!-- TABLEAU DES REPAIRES CLÉS -->
    <table style="margin-bottom:14pt;">
      <thead>
        <tr>
          <th>Indicateur Clé</th>
          <th style="text-align:right;">Exercice N (${esc(metadata.anneeN)})</th>
          <th style="text-align:right;">Exercice N-1 (${esc(metadata.anneeN1)})</th>
          <th>Repère & Norme</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Chiffre d'affaires hors taxes</td>
          <td class="num" style="font-weight:bold;">${fmt(cr?.chiffreAffaires?.n)} FCFA</td>
          <td class="num">${fmt(cr?.chiffreAffaires?.n1)} FCFA</td>
          <td>${metricsMap?.get('IND_02')?.valN ? `Var: ${metricsMap.get('IND_02').valN}%` : 'Activité'}</td>
        </tr>
        <tr class="zebra">
          <td>Excédent Brut d'Exploitation (EBE)</td>
          <td class="num" style="font-weight:bold;">${fmt(cr?.excedentBrutExploitation?.n)} FCFA</td>
          <td class="num">${fmt(cr?.excedentBrutExploitation?.n1)} FCFA</td>
          <td>Rentabilité brute opérationnelle</td>
        </tr>
        <tr>
          <td>Résultat Net de l'exercice</td>
          <td class="num" style="font-weight:bold;">${fmt(cr?.resultatNet?.n)} FCFA</td>
          <td class="num">${fmt(cr?.resultatNet?.n1)} FCFA</td>
          <td>Marge nette: ${metricsMap?.get('IND_22')?.valN ?? 'N/A'}%</td>
        </tr>
        <tr class="zebra">
          <td>Fonds de Roulement Net Global (FRNG)</td>
          <td class="num" style="font-weight:bold;">${fmt(equilibre?.frng?.n)} FCFA</td>
          <td class="num">—</td>
          <td>Ressources stables d'exploitation</td>
        </tr>
        <tr>
          <td>Besoin en Fonds de Roulement (BFR)</td>
          <td class="num" style="font-weight:bold;">${fmt(equilibre?.bfrGlobal?.n)} FCFA</td>
          <td class="num">—</td>
          <td>Besoin de financement du cycle</td>
        </tr>
        <tr class="zebra" style="font-weight:bold;">
          <td style="color:#123a32;">Trésorerie Nette à la clôture</td>
          <td class="num" style="color:#123a32;">${fmt(equilibre?.tresorerieNette?.n)} FCFA</td>
          <td class="num">—</td>
          <td>Arbitrage FRNG - BFR</td>
        </tr>
      </tbody>
    </table>

    <!-- CONTENU DÉTAILLÉ DE L'AFFINEMENT STRATÉGIQUE -->
    <div style="font-size:11pt; line-height:1.55; text-align:justify;">
      <p>${formattedNote}</p>
    </div>

    <!-- MENTION LÉGALE & SIGNATURES -->
    <div class="box-highlight" style="margin-top:20pt;">
      <strong>Cadre méthodologique :</strong> Cette note d'orientation est établie selon les dispositions du Système Comptable OHADA (SYSCOHADA Révisé AUDCIF). Elle constitue un outil d'aide à la décision stratégique pour la Direction Générale, les actionnaires et les comités de direction.
    </div>

    <table class="signature-table">
      <tr>
        <td style="width:50%;">
          <p>Émis à Dakar, le ${new Date().toLocaleDateString('fr-FR')}</p>
        </td>
        <td style="width:50%; text-align:center;">
          <strong>Direction Financière / Direction Générale</strong>
          <div style="height:40pt;"></div>
          <div style="border-top:1pt dashed #9ca3af; font-size:9pt; color:#6b7280; padding-top:3pt;">
            Visa & Approbation
          </div>
        </td>
      </tr>
    </table>
  `;

  downloadWordDocument(filename, `Note d'Orientation Financière - ${metadata.denomination}`, html);
}

/**
 * 3. Télécharge la Synthèse Décisionnelle Complète de Direction (.doc / Word).
 * Émise depuis l'onglet Vue d'ensemble.
 * @param {object} snapshot
 * @param {object} narrativeResult
 * @param {object} metricsResult
 * @param {object} controlsResult
 */
export function exportExecutiveSummaryDoc(snapshot, narrativeResult, metricsResult, controlsResult) {
  const { metadata, cr, equilibre } = snapshot;
  const { syntheseExecutive, recommandations } = narrativeResult;
  const score = controlsResult?.healthScore || {};
  const filename = `FINSMART_Synthese_Executive_Direction_${metadata.anneeN}_${metadata.denomination.replace(/[^a-zA-Z0-9]/g, '_')}.doc`;

  const html = `
    <!-- EN-TÊTE -->
    <div class="header-memo">
      <table style="width:100%; border:none; margin:0;">
        <tr>
          <td style="border:none; width:65%; vertical-align:top;">
            <div style="font-size:16pt; font-weight:bold; color:#123a32;">${esc(metadata.denomination)}</div>
            <div style="font-size:10pt; color:#4b5563; margin-top:2pt;">
              Rapport Décisionnel de Diagnostic Financier & Performance
            </div>
            <div style="font-size:9pt; color:#6b7280; margin-top:2pt;">
              NINEA : ${esc(metadata.ninea || 'Non renseigné')} · Exercice clos le ${esc(metadata.anneeN)}
            </div>
          </td>
          <td style="border:none; width:35%; text-align:right; vertical-align:top;">
            <div class="header-badge">RAPPORT EXÉCUTIF</div>
            <div style="font-size:8.5pt; color:#0f766e; margin-top:3pt; font-weight:bold;">SCORE : ${score.total ?? 'N/A'}/100</div>
            <div style="font-size:8.5pt; color:#6b7280; margin-top:2pt;">${esc(score.mention ?? '')}</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- TITRE OFFICIEL -->
    <div style="text-align:center; margin:16pt 0; background-color:#f8fafc; border:1pt solid #cbd5e1; padding:12pt;">
      <h1 style="margin:0; font-size:16pt; color:#123a32;">
        DIAGNOSTIC FINANCIER & PERFORMANCE GLOBALE
      </h1>
      <div style="font-size:10.5pt; color:#0f766e; margin-top:3pt; font-weight:bold;">
        100 indicateurs analysés · 20 contrôles de cohérence SYSCOHADA vérifiés
      </div>
    </div>

    <h2>1. Synthèse Exécutive de Direction</h2>
    <p style="font-size:11pt; line-height:1.5;">${esc(syntheseExecutive.constatGlobal)}</p>

    <!-- POINTS FORTS ET POINTS DE VIGILANCE -->
    <div style="margin:12pt 0;">
      <div style="color:#166534; font-weight:bold; font-size:11pt; margin-bottom:4pt;">
        ✓ Principaux Points Forts :
      </div>
      <ul>
        ${syntheseExecutive.pointsForts.map(p => `<li>${esc(p)}</li>`).join('')}
      </ul>

      <div style="color:#991b1b; font-weight:bold; font-size:11pt; margin-top:8pt; margin-bottom:4pt;">
        ⚠ Points de Vigilance Majeurs :
      </div>
      <ul>
        ${syntheseExecutive.pointsVigilance.map(p => `<li>${esc(p)}</li>`).join('')}
      </ul>
    </div>

    <h2>2. Équilibre Financier & Soldes Fondamentaux</h2>
    <table>
      <thead>
        <tr>
          <th>Agrégat Financier</th>
          <th style="text-align:right;">Exercice N (${esc(metadata.anneeN)})</th>
          <th style="text-align:right;">Exercice N-1 (${esc(metadata.anneeN1)})</th>
          <th>Interprétation Financière</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Chiffre d'affaires hors taxes</td>
          <td class="num" style="font-weight:bold;">${fmt(cr?.chiffreAffaires?.n)} FCFA</td>
          <td class="num">${fmt(cr?.chiffreAffaires?.n1)} FCFA</td>
          <td>Activité globale</td>
        </tr>
        <tr class="zebra">
          <td>Excédent Brut d'Exploitation (EBE)</td>
          <td class="num" style="font-weight:bold;">${fmt(cr?.excedentBrutExploitation?.n)} FCFA</td>
          <td class="num">—</td>
          <td>Génération de cash d'exploitation</td>
        </tr>
        <tr>
          <td>Résultat Net de l'exercice</td>
          <td class="num" style="font-weight:bold;">${fmt(cr?.resultatNet?.n)} FCFA</td>
          <td class="num">${fmt(cr?.resultatNet?.n1)} FCFA</td>
          <td>Rentabilité finale</td>
        </tr>
        <tr class="zebra">
          <td>Fonds de Roulement Net Global (FRNG)</td>
          <td class="num" style="font-weight:bold;">${fmt(equilibre?.frng?.n)} FCFA</td>
          <td class="num">—</td>
          <td>Marge de sécurité long terme</td>
        </tr>
        <tr>
          <td>Besoin en Fonds de Roulement (BFR)</td>
          <td class="num" style="font-weight:bold;">${fmt(equilibre?.bfrGlobal?.n)} FCFA</td>
          <td class="num">—</td>
          <td>Poids des créances et stocks nets</td>
        </tr>
        <tr class="zebra" style="font-weight:bold;">
          <td style="color:#123a32;">Trésorerie Nette</td>
          <td class="num" style="color:#123a32;">${fmt(equilibre?.tresorerieNette?.n)} FCFA</td>
          <td class="num">—</td>
          <td>Trésorerie Actif - Découverts</td>
        </tr>
      </tbody>
    </table>

    <h2>3. Plan d'Action & Recommandations Prioritaires</h2>
    ${recommandations.map(r => `
      <div class="box-highlight" style="margin-bottom:8pt;">
        <strong>${esc(r.action)}</strong> (Priorité : ${esc(r.priorite)})
        <p style="margin:4pt 0 2pt 0; font-size:10pt;">${esc(r.justification)}</p>
        <div style="font-size:9pt; color:#6b7280; font-style:italic;">Indicateur à suivre : ${esc(r.indicateurSuivi)}</div>
      </div>
    `).join('')}

    <table class="signature-table">
      <tr>
        <td style="width:50%;">
          <p>Établi à Dakar, le ${new Date().toLocaleDateString('fr-FR')}</p>
        </td>
        <td style="width:50%; text-align:center;">
          <strong>Direction Générale</strong>
          <div style="height:40pt;"></div>
          <div style="border-top:1pt dashed #9ca3af; font-size:9pt; color:#6b7280; padding-top:3pt;">
            Validation & Suivi
          </div>
        </td>
      </tr>
    </table>
  `;

  downloadWordDocument(filename, `Synthèse Décisionnelle - ${metadata.denomination}`, html);
}

/**
 * 4. Télécharge le classeur Excel (.xlsx) officiel de la liasse financière.
 * Conserve STRICTEMENT la forme et la maquette officielle prédéfinie de la DGID (55 feuilles).
 * @param {object} wb - Objet Workbook SheetJS
 * @param {string} filename 
 */
export function downloadOfficialLiasseXlsx(wb, filename = 'FINSMART_Etats_Financiers_DGID.xlsx') {
  if (!wb) {
    alert('Le classeur Excel officiel de la liasse n\'a pas encore été généré ou est inaccessible.');
    return;
  }
  if (!window.XLSX) {
    alert('Bibliothèque SheetJS non disponible.');
    return;
  }

  try {
    const out = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
    URL.revokeObjectURL(url);
    if (a && a.parentNode) a.parentNode.removeChild(a);
    else a?.remove?.();
  }, 1500);
  } catch (err) {
    console.error('Erreur export XLSX:', err);
    alert('Erreur lors de la génération du fichier Excel : ' + err.message);
  }
}

/**
 * 4bis. Exporte le Catalogue complet des 100 Indicateurs Financiers sous format Excel (.xlsx) professionnel.
 * Comprend une Fiche de Synthèse Exécutive + les 100 indicateurs formatés avec largeurs de colonnes.
 * @param {object} data
 */
export function export100MetricsToExcel(data) {
  const { metricsResult, snapshot, controlsResult } = data;
  const score = controlsResult?.healthScore || { total: 0, mention: 'Non calculé' };
  const filename = `FINSMART_Analyse_100_Indicateurs_${snapshot.metadata.anneeN}_${(snapshot.metadata.denomination || 'Entreprise').replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`;

  if (!window.XLSX) {
    // Repli CSV avec BOM UTF-8 pour ouverture propre dans Excel
    let csv = '\ufeffFamille;N°;Code;Indicateur;Valeur N;Valeur N-1;Variation Absolue;Variation %;Unité;Statut;Formule\n';
    metricsResult.metrics.forEach(m => {
      csv += `"${m.family}";${m.num};"${m.code}";"${m.label}";${m.valN ?? ''};${m.valN1 ?? ''};${m.varAbs ?? ''};${m.varPct ?? ''};"${m.unit}";"${m.status}";"${m.formula}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.replace('.xlsx', '.csv');
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      if (a && a.parentNode) a.parentNode.removeChild(a);
      else a?.remove?.();
    }, 1500);
    return;
  }

  const wb = window.XLSX.utils.book_new();

  // FEUILLE 1 : FICHE SYNTHÈSE EXÉCUTIVE
  const numOrZero = v => (typeof v === 'number' && !isNaN(v)) ? v : (Number(v) || 0);
  const numOrDash = v => (typeof v === 'number' && !isNaN(v)) ? v : (v !== null && v !== undefined && v !== '' && !isNaN(Number(v))) ? Number(v) : '—';
  const ctrlOk = controlsResult?.stats?.ok ?? controlsResult?.controls?.filter(c => c.status === 'ok').length ?? 0;
  const ctrlTotal = controlsResult?.stats?.totalControls ?? controlsResult?.controls?.length ?? 20;

  const summaryRows = [
    ['FINSMART ANALYSE FINANCIÈRE PREMIUM V1.0'],
    ['RÉFÉRENTIEL : SYSCOHADA RÉVISÉ (AUDCIF) · DIRECTION GÉNÉRALE DES IMPÔTS ET DES DOMAINES'],
    [''],
    ['IDENTITÉ SOCIALE', ''],
    ['Dénomination de l\'Entreprise', snapshot.metadata.denomination || '—'],
    ['Forme Juridique', snapshot.metadata.formeJuridique || 'Société'],
    ['Numéro NINEA', snapshot.metadata.ninea || 'Non renseigné'],
    ['Numéro RCCM', snapshot.metadata.rccm || 'Non renseigné'],
    ['Exercice Comptable Clos', `31 décembre ${snapshot.metadata.anneeN}`],
    ['Date d\'Émission du Dossier', new Date().toLocaleDateString('fr-FR')],
    [''],
    ['SANTÉ FINANCIÈRE GLOBALE', ''],
    ['Score de Santé Financière', `${score.total} / 100`],
    ['Mention d\'Appréciation', score.mention || '—'],
    ['Contrôles de Cohérence SYSCOHADA', `${ctrlOk} conformes sur ${ctrlTotal} contrôles`],
    [''],
    ['AGRÉGATS FONDAMENTAUX', 'EXERCICE N (FCFA)', 'EXERCICE N-1 (FCFA)', 'VARIATION %'],
    ['Chiffre d\'Affaires Hors Taxes', numOrZero(snapshot.cr?.chiffreAffaires?.n), numOrZero(snapshot.cr?.chiffreAffaires?.n1), numOrDash(metricsResult.metricsMap.get('IND_02')?.valN)],
    ['Marge Commerciale', numOrZero(snapshot.cr?.margeCommerciale?.n), numOrZero(snapshot.cr?.margeCommerciale?.n1), numOrDash(metricsResult.metricsMap.get('IND_11')?.varPct)],
    ['Valeur Ajoutée (VA)', numOrZero(snapshot.cr?.valeurAjoutee?.n), numOrZero(snapshot.cr?.valeurAjoutee?.n1), numOrDash(metricsResult.metricsMap.get('IND_13')?.varPct)],
    ['Excédent Brut d\'Exploitation (EBE)', numOrZero(snapshot.cr?.excedentBrutExploitation?.n), numOrZero(snapshot.cr?.excedentBrutExploitation?.n1), numOrDash(metricsResult.metricsMap.get('IND_15')?.varPct)],
    ['Résultat d\'Exploitation', numOrZero(snapshot.cr?.resultatExploitation?.n), numOrZero(snapshot.cr?.resultatExploitation?.n1), numOrDash(metricsResult.metricsMap.get('IND_17')?.varPct)],
    ['Résultat Net de l\'Exercice', numOrZero(snapshot.cr?.resultatNet?.n), numOrZero(snapshot.cr?.resultatNet?.n1), numOrDash(metricsResult.metricsMap.get('IND_21')?.varPct)],
    ['Fonds de Roulement Net Global (FRNG)', numOrZero(snapshot.equilibre?.frng?.n), numOrZero(snapshot.equilibre?.frng?.n1), numOrDash(metricsResult.metricsMap.get('IND_41')?.varPct)],
    ['Besoin en Fonds de Roulement (BFR)', numOrZero(snapshot.equilibre?.bfrGlobal?.n), numOrZero(snapshot.equilibre?.bfrGlobal?.n1), numOrDash(metricsResult.metricsMap.get('IND_44')?.varPct)],
    ['Trésorerie Nette à la Clôture', numOrZero(snapshot.equilibre?.tresorerieNette?.n), numOrZero(snapshot.equilibre?.tresorerieNette?.n1), numOrDash(metricsResult.metricsMap.get('IND_45')?.varPct)],
    ['Capacité d\'Autofinancement Globale (CAFG)', numOrZero(metricsResult.metricsMap.get('IND_62')?.valN), numOrZero(metricsResult.metricsMap.get('IND_62')?.valN1), numOrDash(metricsResult.metricsMap.get('IND_62')?.varPct)],
    ['Free Cash Flow', numOrZero(metricsResult.metricsMap.get('IND_68')?.valN), '—', '—']
  ];

  const wsSummary = window.XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 40 }, { wch: 25 }, { wch: 25 }, { wch: 18 }];
  window.XLSX.utils.book_append_sheet(wb, wsSummary, 'Fiche Synthèse');

  // FEUILLE 2 : CATALOGUE COMPLET DES 100 INDICATEURS
  const metricsHeader = [
    'Famille Financière',
    'N°',
    'Code',
    'Indicateur Financier',
    'Exercice N',
    'Exercice N-1',
    'Variation Absolue',
    'Variation %',
    'Unité',
    'Évaluation Statut',
    'Formule SYSCOHADA'
  ];

  const parseNumOrStr = v => {
    if (typeof v === 'number' && !isNaN(v)) return v;
    if (v !== null && v !== undefined && v !== '' && !isNaN(Number(v))) return Number(v);
    return v ?? '';
  };

  const metricsData = [
    metricsHeader,
    ...metricsResult.metrics.map(m => [
      m.family,
      m.num,
      m.code,
      m.label,
      parseNumOrStr(m.valN),
      parseNumOrStr(m.valN1),
      parseNumOrStr(m.varAbs),
      parseNumOrStr(m.varPct),
      m.unit,
      m.status,
      m.formula
    ])
  ];

  const wsMetrics = window.XLSX.utils.aoa_to_sheet(metricsData);
  wsMetrics['!autofilter'] = { ref: `A1:K${metricsResult.metrics.length + 1}` };
  wsMetrics['!cols'] = [
    { wch: 28 }, // Famille
    { wch: 6 },  // N°
    { wch: 10 }, // Code
    { wch: 44 }, // Libellé
    { wch: 18 }, // Valeur N
    { wch: 18 }, // Valeur N-1
    { wch: 18 }, // Var Abs
    { wch: 12 }, // Var %
    { wch: 10 }, // Unité
    { wch: 14 }, // Statut
    { wch: 65 }  // Formule
  ];
  window.XLSX.utils.book_append_sheet(wb, wsMetrics, '100 Indicateurs SYSCOHADA');

  const out = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    if (a && a.parentNode) a.parentNode.removeChild(a);
    else a?.remove?.();
  }, 1500);
}

/**
 * 5. Moteur d'impression institutionnelle du Rapport d'Analyse Financière A4.
 * Produit un document exécutif épuré de tout élément superflu (aucun bouton,
 * aucun curseur, aucune zone d'upload, aucun chat), prêt pour le Conseil d'Administration,
 * la Banque ou l'Administration fiscale.
 * @param {object} data - Données consolidées de l'analyse
 */
export function printOfficialA4FinancialReport(data) {
  const { snapshot, metricsResult, controlsResult, narrativeResult } = data;
  const { metadata, cr, bilan, equilibre } = snapshot;
  const { metricsMap } = metricsResult;
  const score = controlsResult.healthScore || { total: 0, mention: 'Non calculé', piliers: {} };
  const { syntheseExecutive, recommandations } = narrativeResult;

  // Calculs & Métriques Clés
  const ca = metricsMap.get('IND_01');
  const croissCa = metricsMap.get('IND_02');
  const va = metricsMap.get('IND_13');
  const ebe = metricsMap.get('IND_15');
  const re = metricsMap.get('IND_17');
  const rn = metricsMap.get('IND_21');
  const margeNette = metricsMap.get('IND_22');
  const roe = metricsMap.get('IND_24');
  const roa = metricsMap.get('IND_25');
  const frng = metricsMap.get('IND_41');
  const bfr = metricsMap.get('IND_44');
  const tn = metricsMap.get('IND_45');
  const caf = metricsMap.get('IND_62');
  const fcf = metricsMap.get('IND_68');
  const autFin = metricsMap.get('IND_36');
  const liqGen = metricsMap.get('IND_51');
  const dso = metricsMap.get('IND_72');
  const dpo = metricsMap.get('IND_73');
  const stocksRot = metricsMap.get('IND_71');
  const ccc = metricsMap.get('IND_74');

  const reportHtml = `
    <!-- ================= PAGE 1 : IDENTITÉ, SCORE & SYNTHÈSE EXÉCUTIVE ================= -->
    <div style="border-bottom:2.5pt solid #123a32; padding-bottom:10pt; margin-bottom:14pt;">
      <table style="width:100%; border:none; margin:0;">
        <tr>
          <td style="border:none; width:70%; vertical-align:top; padding:0;">
            <div style="font-size:8pt; font-weight:800; color:#0f766e; text-transform:uppercase; letter-spacing:0.5pt;">
              RÉPUBLIQUE DU SÉNÉGAL · DIRECTION GÉNÉRALE DES IMPÔTS ET DES DOMAINES
            </div>
            <div style="font-size:16pt; font-weight:bold; color:#123a32; margin-top:2pt;">${esc(metadata.denomination)}</div>
            <div style="font-size:9pt; color:#4b5563; margin-top:2pt;">
              ${esc(metadata.formeJuridique || 'Société Commerciale')} ${metadata.capitalSocial ? `· Capital : ${fmt(metadata.capitalSocial)} FCFA` : ''} · NINEA : ${esc(metadata.ninea || 'Non renseigné')} · RCCM : ${esc(metadata.rccm || 'Non renseigné')}
            </div>
            <div style="font-size:8.5pt; color:#6b7280; margin-top:1pt;">
              Activité déclarée : ${esc(metadata.activitePrincipale || 'Non spécifiée')}
            </div>
          </td>
          <td style="border:none; width:30%; text-align:right; vertical-align:top; padding:0;">
            <div style="display:inline-block; background-color:#123a32; color:#fff; font-size:8pt; font-weight:bold; padding:2pt 6pt; border-radius:3pt; text-transform:uppercase;">
              LIVRABLE DÉCISIONNEL
            </div>
            <div style="font-size:8.5pt; color:#123a32; font-weight:bold; margin-top:3pt;">Exercice clos le 31/12/${esc(metadata.anneeN)}</div>
            <div style="font-size:8pt; color:#6b7280;">Émis le ${new Date().toLocaleDateString('fr-FR')}</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- TITRE OFFICIEL DU RAPPORT -->
    <div style="text-align:center; background-color:#f8fafc; border:1pt solid #cbd5e1; padding:8pt 12pt; margin-bottom:14pt; border-radius:4pt;">
      <h1 style="margin:0; font-size:14pt; color:#123a32; letter-spacing:0.3pt; text-transform:uppercase;">
        Rapport d'Analyse Financière & Diagnostic Stratégique
      </h1>
      <div style="font-size:9pt; color:#0f766e; font-weight:600; margin-top:2pt;">
        Système Comptable SYSCOHADA Révisé (AUDCIF) · Modèle officiel DGID SEN-ETAFI
      </div>
    </div>

    <!-- ENCART SCORE DE SANTÉ FINANCIÈRE GLOBALE -->
    <div class="doc-section">
      <table style="width:100%; border:1pt solid #cbd5e1; margin-bottom:12pt; background-color:#ffffff;">
        <tr>
          <td style="width:28%; background-color:#f0fdf4; border:none; text-align:center; padding:10pt 8pt; vertical-align:middle; border-right:1pt solid #cbd5e1;">
            <div style="font-size:9pt; font-weight:bold; color:#166534; text-transform:uppercase;">Score de Santé Globale</div>
            <div style="font-size:26pt; font-weight:900; color:#123a32; margin:2pt 0; line-height:1;">
              ${score.total}<span style="font-size:12pt; font-weight:600; color:#6b7280;">/100</span>
            </div>
            <div style="font-size:9pt; font-weight:700; color:#15803d;">${esc(score.mention)}</div>
          </td>
          <td style="width:72%; border:none; padding:8pt 12pt; vertical-align:middle;">
            <div style="font-size:8.5pt; font-weight:bold; color:#123a32; margin-bottom:4pt; text-transform:uppercase;">
              Évaluation par les 5 Piliers Stratégiques :
            </div>
            <table style="width:100%; border:none; margin:0; font-size:8.5pt;">
              ${Object.entries(score.piliers || {}).map(([k, p]) => `
                <tr>
                  <td style="border:none; padding:2pt 4pt; color:#374151;">${esc(p.label)}</td>
                  <td style="border:none; padding:2pt 4pt; text-align:right; font-weight:bold; color:#123a32;">
                    ${p.score} <span style="font-size:7.5pt; color:#6b7280;">/ ${p.max} pts</span>
                  </td>
                </tr>
              `).join('')}
            </table>
          </td>
        </tr>
      </table>
    </div>

    <!-- 1. SYNTHÈSE EXÉCUTIVE -->
    <div class="doc-section">
      <h2 style="font-size:11.5pt; color:#123a32; border-bottom:1pt solid #cbd5e1; padding-bottom:3pt; margin:0 0 6pt 0;">
        1. Synthèse Exécutive de Direction
      </h2>
      <p style="font-size:9.5pt; line-height:1.45; text-align:justify; margin:0 0 8pt 0;">
        ${esc(syntheseExecutive.constatGlobal)}
      </p>

      <table style="width:100%; border:none; margin:0;">
        <tr>
          <td style="width:50%; vertical-align:top; border:1pt solid #bbf7d0; background-color:#f0fdf4; padding:8pt 10pt; border-radius:4pt;">
            <div style="font-size:9pt; font-weight:bold; color:#166534; margin-bottom:4pt;">
              ✓ Principaux Points Forts
            </div>
            <ul style="margin:0; padding-left:14pt; font-size:8.5pt; color:#1f2937; line-height:1.4;">
              ${syntheseExecutive.pointsForts.map(p => `<li>${esc(p)}</li>`).join('')}
            </ul>
          </td>
          <td style="width:4%; border:none;"></td>
          <td style="width:46%; vertical-align:top; border:1pt solid #fecaca; background-color:#fef2f2; padding:8pt 10pt; border-radius:4pt;">
            <div style="font-size:9pt; font-weight:bold; color:#991b1b; margin-bottom:4pt;">
              ⚠ Points de Vigilance Majeurs
            </div>
            <ul style="margin:0; padding-left:14pt; font-size:8.5pt; color:#1f2937; line-height:1.4;">
              ${syntheseExecutive.pointsVigilance.map(p => `<li>${esc(p)}</li>`).join('')}
            </ul>
          </td>
        </tr>
      </table>
    </div>

    <!-- 2. SOLDES INTERMÉDIAIRES DE GESTION -->
    <div class="doc-section">
      <h2 style="font-size:11.5pt; color:#123a32; border-bottom:1pt solid #cbd5e1; padding-bottom:3pt; margin:10pt 0 6pt 0;">
        2. Formation du Résultat & Soldes Intermédiaires de Gestion (SYSCOHADA)
      </h2>

      <table style="width:100%; border-collapse:collapse; margin-bottom:10pt; font-size:8.5pt;">
        <thead>
          <tr style="background-color:#123a32; color:#ffffff;">
            <th style="padding:5pt 8pt; text-align:left;">Poste SIG (SYSCOHADA Révisé)</th>
            <th style="padding:5pt 8pt; text-align:right;">Exercice N (${esc(metadata.anneeN)}) (FCFA)</th>
            <th style="padding:5pt 8pt; text-align:right;">Exercice N-1 (${esc(metadata.anneeN1 || (metadata.anneeN - 1))}) (FCFA)</th>
            <th style="padding:5pt 8pt; text-align:right;">Variation %</th>
            <th style="padding:5pt 8pt; text-align:right;">% sur CA N</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Chiffre d'affaires hors taxes</strong></td>
            <td class="num" style="font-weight:bold;">${fmt(ca.valN)}</td>
            <td class="num">${fmt(ca.valN1)}</td>
            <td class="num">${croissCa.valN !== null ? `${croissCa.valN > 0 ? '+' : ''}${croissCa.valN}%` : '—'}</td>
            <td class="num">100.0%</td>
          </tr>
          <tr class="zebra">
            <td>Marge Commerciale</td>
            <td class="num">${fmt(cr?.margeCommerciale?.n)}</td>
            <td class="num">${fmt(cr?.margeCommerciale?.n1)}</td>
            <td class="num">—</td>
            <td class="num">${ca.valN ? Math.round(((cr?.margeCommerciale?.n || 0) / ca.valN) * 1000) / 10 : 0}%</td>
          </tr>
          <tr>
            <td>Valeur Ajoutée (VA)</td>
            <td class="num" style="font-weight:bold;">${fmt(va?.valN)}</td>
            <td class="num">${fmt(va?.valN1)}</td>
            <td class="num">—</td>
            <td class="num">${ca.valN ? Math.round(((va?.valN || 0) / ca.valN) * 1000) / 10 : 0}%</td>
          </tr>
          <tr class="zebra">
            <td><strong>Excédent Brut d'Exploitation (EBE)</strong></td>
            <td class="num" style="font-weight:bold; color:#166534;">${fmt(ebe?.valN)}</td>
            <td class="num">${fmt(ebe?.valN1)}</td>
            <td class="num">${ebe?.varPct !== null ? `${ebe.varPct > 0 ? '+' : ''}${ebe.varPct}%` : '—'}</td>
            <td class="num">${ca.valN ? Math.round(((ebe?.valN || 0) / ca.valN) * 1000) / 10 : 0}%</td>
          </tr>
          <tr>
            <td>Résultat d'Exploitation</td>
            <td class="num">${fmt(re?.valN)}</td>
            <td class="num">${fmt(re?.valN1)}</td>
            <td class="num">—</td>
            <td class="num">${ca.valN ? Math.round(((re?.valN || 0) / ca.valN) * 1000) / 10 : 0}%</td>
          </tr>
          <tr class="zebra">
            <td>Résultat Financier</td>
            <td class="num">${fmt(cr?.resultatFinancier?.n)}</td>
            <td class="num">${fmt(cr?.resultatFinancier?.n1)}</td>
            <td class="num">—</td>
            <td class="num">—</td>
          </tr>
          <tr>
            <td>Résultat des Activités Ordinaires (RAO)</td>
            <td class="num">${fmt(cr?.resultatActivitesOrdinaires?.n)}</td>
            <td class="num">${fmt(cr?.resultatActivitesOrdinaires?.n1)}</td>
            <td class="num">—</td>
            <td class="num">—</td>
          </tr>
          <tr class="zebra">
            <td>Impôt sur le résultat</td>
            <td class="num">${fmt(cr?.impotsResultat?.n)}</td>
            <td class="num">${fmt(cr?.impotsResultat?.n1)}</td>
            <td class="num">—</td>
            <td class="num">—</td>
          </tr>
          <tr style="background-color:#eef2f6; font-weight:bold; border-top:1.5pt solid #123a32;">
            <td style="color:#123a32; font-size:9pt;">RÉSULTAT NET DE L'EXERCICE</td>
            <td class="num" style="color:#123a32; font-size:9pt;">${fmt(rn?.valN)}</td>
            <td class="num" style="color:#123a32; font-size:9pt;">${fmt(rn?.valN1)}</td>
            <td class="num" style="color:#123a32; font-size:9pt;">${rn?.varPct !== null ? `${rn.varPct > 0 ? '+' : ''}${rn.varPct}%` : '—'}</td>
            <td class="num" style="color:#123a32; font-size:9pt;">${margeNette?.valN ?? 0}%</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 3. STRUCTURE DE BILAN & ÉQUILIBRE FINANCIER -->
    <div class="doc-section">
      <h2 style="font-size:11.5pt; color:#123a32; border-bottom:1pt solid #cbd5e1; padding-bottom:3pt; margin:10pt 0 6pt 0;">
        3. Structure de Bilan & Équilibre Financier Fonctionnel
      </h2>

      <table style="width:100%; border-collapse:collapse; margin-bottom:10pt; font-size:8.5pt;">
        <thead>
          <tr style="background-color:#123a32; color:#ffffff;">
            <th style="padding:5pt 8pt; text-align:left;">Grande Masse Fonctionnelle</th>
            <th style="padding:5pt 8pt; text-align:right;">Exercice N (${esc(metadata.anneeN)}) (FCFA)</th>
            <th style="padding:5pt 8pt; text-align:right;">Exercice N-1 (${esc(metadata.anneeN1 || (metadata.anneeN - 1))}) (FCFA)</th>
            <th style="padding:5pt 8pt; text-align:left;">Appréciation & Couverture de l'Actif</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Fonds de Roulement Net Global (FRNG)</strong></td>
            <td class="num" style="font-weight:bold; color:${(frng?.valN || 0) >= 0 ? '#166534' : '#dc2626'};">${fmt(frng?.valN)}</td>
            <td class="num">${fmt(frng?.valN1)}</td>
            <td>${(frng?.valN || 0) >= 0 ? 'Excédent de ressources stables pérennisant les immobilisations' : 'Insuffisance de ressources stables (fragilité structurelle)'}</td>
          </tr>
          <tr class="zebra">
            <td><strong>Besoin en Fonds de Roulement Global (BFR)</strong></td>
            <td class="num" style="font-weight:bold;">${fmt(bfr?.valN)}</td>
            <td class="num">${fmt(bfr?.valN1)}</td>
            <td>Besoin né de l'exploitation (Créances clients + Stocks - Dettes fournisseurs)</td>
          </tr>
          <tr style="background-color:#f0fdf4; font-weight:bold;">
            <td style="color:#123a32;">TRÉSORERIE NETTE (TN = FRNG - BFR)</td>
            <td class="num" style="color:${(tn?.valN || 0) >= 0 ? '#166534' : '#dc2626'}; font-size:9pt;">${fmt(tn?.valN)}</td>
            <td class="num" style="font-size:9pt;">${fmt(tn?.valN1)}</td>
            <td style="color:#123a32;">${(tn?.valN || 0) >= 0 ? 'Trésorerie nette positive assurant la solvabilité immédiate' : 'Dépendance aux concours et découverts bancaires'}</td>
          </tr>
          <tr>
            <td>Capacité d'Autofinancement (CAF)</td>
            <td class="num" style="font-weight:bold;">${fmt(caf?.valN)}</td>
            <td class="num">—</td>
            <td>Ressource interne dégagée par l'activité pour financer la croissance</td>
          </tr>
          <tr class="zebra">
            <td>Free Cash Flow (Flux net de trésorerie disponible)</td>
            <td class="num" style="font-weight:bold;">${fmt(fcf?.valN)}</td>
            <td class="num">—</td>
            <td>Cash résiduel après investissements opérationnels</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 4. RATIOS DÉCISIONNELS -->
    <div class="doc-section">
      <h2 style="font-size:11.5pt; color:#123a32; border-bottom:1pt solid #cbd5e1; padding-bottom:3pt; margin:10pt 0 6pt 0;">
        4. Ratios Stratégiques Décisionnels (10 Familles Clés SYSCOHADA)
      </h2>

      <table style="width:100%; border-collapse:collapse; margin-bottom:10pt; font-size:8.5pt;">
        <thead>
          <tr style="background-color:#123a32; color:#ffffff;">
            <th style="padding:5pt 8pt; text-align:left;">Famille / Indicateur Stratégique</th>
            <th style="padding:5pt 8pt; text-align:right;">Valeur N (${esc(metadata.anneeN)})</th>
            <th style="padding:5pt 8pt; text-align:right;">Valeur N-1 (${esc(metadata.anneeN1 || (metadata.anneeN - 1))})</th>
            <th style="padding:5pt 8pt; text-align:left;">Norme de Référence SYSCOHADA</th>
            <th style="padding:5pt 8pt; text-align:center;">Appréciation & Statut</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Rentabilité des Fonds Propres (ROE)</strong></td>
            <td class="num" style="font-weight:bold;">${roe?.valN ?? 'N/A'}%</td>
            <td class="num">${roe?.valN1 ? `${roe.valN1}%` : '—'}</td>
            <td>Seuil standard : > 15.0%</td>
            <td style="text-align:center; font-weight:bold; color:${(roe?.valN || 0) >= 15 ? '#166534' : '#b45309'};">${(roe?.valN || 0) >= 15 ? 'Excellent' : 'Moyen'}</td>
          </tr>
          <tr class="zebra">
            <td><strong>Rentabilité Économique de l'Actif (ROA)</strong></td>
            <td class="num" style="font-weight:bold;">${roa?.valN ?? 'N/A'}%</td>
            <td class="num">${roa?.valN1 ? `${roa.valN1}%` : '—'}</td>
            <td>Seuil standard : > 7.0%</td>
            <td style="text-align:center; font-weight:bold; color:${(roa?.valN || 0) >= 7 ? '#166534' : '#b45309'};">${(roa?.valN || 0) >= 7 ? 'Solide' : 'À surveiller'}</td>
          </tr>
          <tr>
            <td><strong>Ratio d'Autonomie Financière</strong></td>
            <td class="num" style="font-weight:bold;">${autFin?.valN ?? 'N/A'}%</td>
            <td class="num">${autFin?.valN1 ? `${autFin.valN1}%` : '—'}</td>
            <td>Capitaux propres / Total bilan (Norme > 30%)</td>
            <td style="text-align:center; font-weight:bold; color:${(autFin?.valN || 0) >= 30 ? '#166534' : '#dc2626'};">${(autFin?.valN || 0) >= 30 ? 'Conforme' : 'Vigilance'}</td>
          </tr>
          <tr class="zebra">
            <td><strong>Liquidité Générale</strong></td>
            <td class="num" style="font-weight:bold;">${liqGen?.valN ?? 'N/A'}</td>
            <td class="num">${liqGen?.valN1 ?? '—'}</td>
            <td>Actif circulant / Dettes circulantes (> 1.2x)</td>
            <td style="text-align:center; font-weight:bold; color:${(liqGen?.valN || 0) >= 1.2 ? '#166534' : '#b45309'};">${(liqGen?.valN || 0) >= 1.2 ? 'Sécurisé' : 'Tendu'}</td>
          </tr>
          <tr>
            <td><strong>Délai Moyen de Règlement Clients (DSO)</strong></td>
            <td class="num" style="font-weight:bold;">${dso?.valN ?? 'N/A'} j</td>
            <td class="num">${dso?.valN1 ? `${dso.valN1} j` : '—'}</td>
            <td>Standard commercial : < 60 à 90 jours</td>
            <td style="text-align:center; font-weight:bold; color:${(dso?.valN || 0) <= 90 ? '#166534' : '#dc2626'};">${(dso?.valN || 0) <= 90 ? 'Maîtrisé' : 'Allongé'}</td>
          </tr>
          <tr class="zebra">
            <td><strong>Délai Moyen Règlement Fournisseurs (DPO)</strong></td>
            <td class="num" style="font-weight:bold;">${dpo?.valN ?? 'N/A'} j</td>
            <td class="num">${dpo?.valN1 ? `${dpo.valN1} j` : '—'}</td>
            <td>Équilibre souhaité avec le crédit clients</td>
            <td style="text-align:center;">Neutre</td>
          </tr>
          <tr>
            <td><strong>Cycle de Conversion de Cash (CCC)</strong></td>
            <td class="num" style="font-weight:bold;">${ccc?.valN ?? 'N/A'} j</td>
            <td class="num">${ccc?.valN1 ? `${ccc.valN1} j` : '—'}</td>
            <td>Délai total de rotation de la trésorerie opérationnelle</td>
            <td style="text-align:center; font-weight:bold; color:${(ccc?.valN || 0) <= 60 ? '#166534' : '#b45309'};">${(ccc?.valN || 0) <= 60 ? 'Performant' : 'Modéré'}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 5. PLAN D'ACTION ET RECOMMANDATIONS -->
    <div class="doc-section">
      <h2 style="font-size:11.5pt; color:#123a32; border-bottom:1pt solid #cbd5e1; padding-bottom:3pt; margin:10pt 0 6pt 0;">
        5. Plan d'Action & Recommandations Stratégiques Prioritaires
      </h2>

      <table style="width:100%; border-collapse:collapse; margin-bottom:12pt; font-size:8.5pt;">
        <thead>
          <tr style="background-color:#123a32; color:#ffffff;">
            <th style="padding:4pt 6pt; width:12%;">Urgence / Priorité</th>
            <th style="padding:4pt 6pt; width:38%;">Action Stratégique Recommandée</th>
            <th style="padding:4pt 6pt; width:35%;">Justification Économique & Risque</th>
            <th style="padding:4pt 6pt; width:15%;">Indicateur de Suivi</th>
          </tr>
        </thead>
        <tbody>
          ${recommandations.slice(0, 4).map((r, i) => `
            <tr class="${i % 2 === 1 ? 'zebra' : ''}">
              <td style="font-weight:bold; color:${r.priorite === 'Haute' ? '#dc2626' : '#d97706'};">${esc(r.priorite)}</td>
              <td><strong>${esc(r.action)}</strong></td>
              <td style="font-size:8pt; color:#374151;">${esc(r.justification)}</td>
              <td style="font-size:8pt; font-style:italic; color:#0f766e;">${esc(r.indicateurSuivi)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <!-- ATTESTATION ET BLOC DE SIGNATURE -->
    <div class="doc-section" style="border-top:1.5pt solid #cbd5e1; padding-top:8pt; margin-top:10pt;">
      <div style="font-size:7.5pt; color:#6b7280; text-align:justify; line-height:1.35; margin-bottom:8pt;">
        <strong>Attestation de conformité méthodologique :</strong> Le présent rapport d'analyse financière est établi conformément aux prescriptions de l'Acte Uniforme de l'OHADA relatif au droit comptable et à l'information financière (AUDCIF - SYSCOHADA Révisé) et du modèle déclaratif officiel de la DGID du Sénégal (SEN-ETAFI). Les indicateurs et ratios sont rigoureusement calculés à partir des comptes réels de l'entreprise sans extrapolation.
      </div>

      <table style="width:100%; border:none; margin:0; font-size:8.5pt;">
        <tr>
          <td style="width:50%; border:none; vertical-align:top; padding:0;">
            <p style="margin:0 0 3pt 0;">Fait à Dakar, le ${new Date().toLocaleDateString('fr-FR')}</p>
            <div style="font-weight:bold; color:#123a32; margin-top:8pt;">Pour la Direction Financière / L'Analyste</div>
            <div style="height:35pt;"></div>
            <div style="border-top:1pt dashed #9ca3af; width:80%; font-size:7.5pt; color:#6b7280; padding-top:2pt;">
              Visa & Cachet
            </div>
          </td>
          <td style="width:50%; border:none; vertical-align:top; text-align:right; padding:0;">
            <div style="font-weight:bold; color:#123a32; margin-top:11pt;">Pour la Direction Générale</div>
            <div style="height:35pt;"></div>
            <div style="border-top:1pt dashed #9ca3af; width:80%; margin-left:auto; font-size:7.5pt; color:#6b7280; padding-top:2pt; text-align:center;">
              Signature & Approbation
            </div>
          </td>
        </tr>
      </table>
    </div>
  `;

  printIsolatedHtml(`Rapport Financier A4 - ${metadata.denomination}`, reportHtml, metadata);
}

