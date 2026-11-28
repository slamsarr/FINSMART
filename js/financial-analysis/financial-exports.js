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
 * @param {string} title
 * @param {string} htmlContent
 */
export function printIsolatedHtml(title, htmlContent) {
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
          margin: 15mm 15mm 15mm 15mm;
        }
        @page :left {
          @bottom-right { content: "Page " counter(page); }
        }
        @page :right {
          @bottom-right { content: "Page " counter(page); }
        }
        body {
          font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif;
          font-size: 10pt;
          line-height: 1.45;
          color: #111827;
          background: #ffffff;
          margin: 0;
          padding: 0;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        h1, h2, h3, h4 { color: #123a32; margin-top: 14pt; margin-bottom: 6pt; page-break-after: avoid; }
        p { margin: 0 0 8pt 0; text-align: justify; line-height: 1.45; }
        table {
          border-collapse: collapse;
          width: 100%;
          margin: 10pt 0;
          font-size: 9.5pt;
          page-break-inside: avoid;
        }
        th {
          background-color: #123a32 !important;
          color: #ffffff !important;
          font-weight: 700;
          text-align: left;
          padding: 6pt 8pt;
          border: 1pt solid #123a32;
        }
        td {
          padding: 5pt 8pt;
          border: 1pt solid #d1d5db;
        }
        tr.zebra { background-color: #f9fafb !important; }
        .num { text-align: right; font-variant-numeric: tabular-nums; }
        .page-break { page-break-before: always; }
        .no-print { display: none !important; }
        .signature-block {
          margin-top: 30pt;
          display: flex;
          justify-content: space-between;
          page-break-inside: avoid;
        }
      </style>
    </head>
    <body>
      ${htmlContent}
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
      setTimeout(() => { iframe.remove(); }, 1500);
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
        h1 { font-size: 17pt; color: #123a32; margin-top: 16pt; margin-bottom: 6pt; font-weight: bold; }
        h2 { font-size: 13.5pt; color: #123a32; margin-top: 14pt; margin-bottom: 5pt; font-weight: bold; border-bottom: 1.5pt solid #0f766e; padding-bottom: 3pt; }
        h3 { font-size: 12pt; color: #0f766e; margin-top: 10pt; margin-bottom: 4pt; font-weight: bold; }
        p { margin: 0 0 6pt 0; text-align: justify; line-height: 1.4; }
        table {
          border-collapse: collapse;
          width: 100%;
          margin: 10pt 0;
          font-size: 10pt;
        }
        th {
          background-color: #123a32;
          color: #ffffff;
          font-weight: bold;
          text-align: left;
          padding: 6pt 8pt;
          border: 1pt solid #123a32;
        }
        td {
          padding: 5pt 8pt;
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
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
}

/**
 * 1. Télécharge le Rapport de Gestion & Résolutions d'AGO (.doc / Word).
 * @param {object} data - Données générées par generateManagementReportData
 */
export function exportManagementReportDoc(data) {
  const { metadata, chiffresCles, allocation, isBenef } = data;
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

    <!-- SAUT DE PAGE POUR LE PROJET DE RÉSOLUTIONS -->
    <div class="page-break"></div>

    <div style="text-align:center; margin:14pt 0; background-color:#f8fafc; border:1pt solid #cbd5e1; padding:10pt;">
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
 * @param {object} wb - Objet Workbook SheetJS
 * @param {string} filename 
 */
export function downloadOfficialLiasseXlsx(wb, filename = 'FINSMART_Etats_Financiers_DGID.xlsx') {
  if (!wb) {
    alert('Le classeur Excel n\'a pas encore été généré ou est inaccessible.');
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
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  } catch (err) {
    console.error('Erreur export XLSX:', err);
    alert('Erreur lors de la génération du fichier Excel : ' + err.message);
  }
}
