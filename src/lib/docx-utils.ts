import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  TableLayoutType,
} from "docx";
import { saveAs } from "file-saver";
import { PatientCase } from "@/types";

const TWIPS_PER_PT = 20;
const MIN_COLUMN_WIDTH_PT = 60;

// Matches docx default section page size (11906 x 16838 twips) and 1-inch margins (1440 twips)
const DEFAULT_PAGE_WIDTH_PT = 11906 / TWIPS_PER_PT; // 595.3 pt
const DEFAULT_MARGIN_LEFT_PT = 1440 / TWIPS_PER_PT; // 72 pt (1 in)
const DEFAULT_MARGIN_RIGHT_PT = 1440 / TWIPS_PER_PT; // 72 pt (1 in)

const VITAL_SIGNS_COLUMN_RATIOS = [0.18, 0.18, 0.24, 0.20, 0.20];
const LAB_RESULTS_COLUMN_RATIOS = [0.42, 0.20, 0.24, 0.14];

function getContentWidthPt(
  pageWidthPt: number = DEFAULT_PAGE_WIDTH_PT,
  marginLeftPt: number = DEFAULT_MARGIN_LEFT_PT,
  marginRightPt: number = DEFAULT_MARGIN_RIGHT_PT,
): number {
  return pageWidthPt - marginLeftPt - marginRightPt;
}

function calculateColumnWidthsDxa(
  columnCount: number,
  contentWidthPt: number,
  ratios?: number[],
): number[] {
  if (columnCount <= 0) return [];

  let widthsPt: number[];
  if (ratios && ratios.length === columnCount) {
    const ratioSum = ratios.reduce((sum, r) => sum + r, 0);
    widthsPt = ratios.map((r) => (contentWidthPt * r) / ratioSum);
  } else {
    const evenWidthPt = Math.max(contentWidthPt / columnCount, MIN_COLUMN_WIDTH_PT);
    widthsPt = Array.from({ length: columnCount }, () => evenWidthPt);
  }

  const totalDxa = Math.round(
    widthsPt.reduce((sum, pt) => sum + pt, 0) * TWIPS_PER_PT,
  );
  const widthsDxa = widthsPt.map((pt) => Math.round(pt * TWIPS_PER_PT));

  // Distribute any 1-2 twip rounding remainder onto the widest column so gridCol sums exactly to tblW
  const currentSum = widthsDxa.reduce((sum, w) => sum + w, 0);
  const diff = totalDxa - currentSum;
  if (diff !== 0) {
    let widestIdx = 0;
    for (let i = 1; i < widthsDxa.length; i++) {
      if (widthsDxa[i] > widthsDxa[widestIdx]) widestIdx = i;
    }
    widthsDxa[widestIdx] += diff;
  }

  return widthsDxa;
}

function createFixedWidthTable(
  rowCells: Paragraph[][],
  ratios?: number[],
  contentWidthPt: number = getContentWidthPt(),
): Table {
  const columnCount = rowCells[0]?.length || 0;
  const columnWidthsDxa = calculateColumnWidthsDxa(columnCount, contentWidthPt, ratios);
  const totalWidthDxa = columnWidthsDxa.reduce((sum, w) => sum + w, 0);

  return new Table({
    layout: TableLayoutType.FIXED,
    width: { size: totalWidthDxa, type: WidthType.DXA },
    columnWidths: columnWidthsDxa,
    rows: rowCells.map(
      (cells) =>
        new TableRow({
          children: cells.map(
            (paragraph, colIdx) =>
              new TableCell({
                width: { size: columnWidthsDxa[colIdx], type: WidthType.DXA },
                children: [paragraph],
              }),
          ),
        }),
    ),
  });
}

export async function buildCaseDocxDocument(patientCase: PatientCase): Promise<Document> {
  const contentWidthPt = getContentWidthPt();
  const sdoh = patientCase.socialDeterminantsOfHealth;
  const guidelines = patientCase.clinicalPracticeGuidelines || [];
  const riskScores = patientCase.riskAndSeverityScores || [];
  const billing = patientCase.codingAndBilling;
  const differentials = patientCase.differentialDiagnosesDetailed || [];
  const course = patientCase.clinicalCourse || [];
  const mcqs = patientCase.mcqQuestions || [];
  const teachingPoints = patientCase.educationalSection?.teachingPoints || patientCase.educationalSection?.keyTakeaways || [];
  const redFlags = patientCase.educationalSection?.redFlagsAndPitfalls || [];

  const children: any[] = [
    new Paragraph({
      text: "ClinicalCase AI - Synthetic Patient Case Report",
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Generated on: ", bold: true }),
        new TextRun(new Date(patientCase.timestamp).toLocaleString()),
        new TextRun({ text: " | Care Setting: ", bold: true }),
        new TextRun(patientCase.input.careSetting || "Outpatient"),
        new TextRun({ text: " | Presentation: ", bold: true }),
        new TextRun(patientCase.input.presentationType || "Classic"),
        new TextRun({ text: " | Language: ", bold: true }),
        new TextRun(patientCase.input.language || "English"),
      ],
      spacing: { after: 400 },
    }),

    // Patient Profile
    new Paragraph({
      text: "1. Patient Demographics & Profile",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Name: ", bold: true }),
        new TextRun(patientCase.demographics.name),
        new TextRun({ text: " | Age: ", bold: true }),
        new TextRun(patientCase.demographics.age),
        new TextRun({ text: " | Gender: ", bold: true }),
        new TextRun(patientCase.demographics.gender),
        new TextRun({ text: " | Race/Ethnicity: ", bold: true }),
        new TextRun(patientCase.demographics.race),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Occupation: ", bold: true }),
        new TextRun(patientCase.demographics.occupation),
        new TextRun({ text: " | Clinical Location: ", bold: true }),
        new TextRun(patientCase.demographics.location),
      ],
      spacing: { after: 200 },
    }),

    // Vital Signs
    new Paragraph({
      text: "Vital Signs",
      heading: HeadingLevel.HEADING_3,
      spacing: { before: 150, after: 100 },
    }),
    createFixedWidthTable(
      [
        [
          new Paragraph({ children: [new TextRun({ text: "BP", bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: "HR", bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: "RR", bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: "Temp", bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: "SpO2", bold: true })] }),
        ],
        [
          new Paragraph(patientCase.physicalExam.vitals.bp),
          new Paragraph(patientCase.physicalExam.vitals.hr),
          new Paragraph(patientCase.physicalExam.vitals.rr),
          new Paragraph(patientCase.physicalExam.vitals.temp),
          new Paragraph(patientCase.physicalExam.vitals.spo2),
        ],
      ],
      VITAL_SIGNS_COLUMN_RATIOS,
      contentWidthPt,
    ),

    // Clinical History
    new Paragraph({
      text: "2. Clinical History",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Chief Complaint: ", bold: true }),
        new TextRun(`"${patientCase.chiefComplaint}"`),
      ],
      spacing: { after: 150 },
    }),
    new Paragraph({ text: "History of Present Illness (HPI)", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    new Paragraph(patientCase.historyOfPresentIllness),

    new Paragraph({ text: "Past Medical History", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    new Paragraph(patientCase.pastMedicalHistory.join(", ") || "None reported"),

    new Paragraph({ text: "Current Medications", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    new Paragraph(patientCase.medications.join(", ") || "None"),

    new Paragraph({ text: "Allergies", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    new Paragraph(patientCase.allergies.join(", ") || "No Known Drug Allergies (NKDA)"),

    new Paragraph({ text: "Family History", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    new Paragraph(patientCase.familyHistory),

    new Paragraph({ text: "Social History", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    new Paragraph(patientCase.socialHistory),

    // Social Determinants of Health
    new Paragraph({
      text: "Social Determinants of Health (SDOH)",
      heading: HeadingLevel.HEADING_3,
      spacing: { before: 200, after: 100 },
    }),
  ];

  if (sdoh) {
    children.push(
      new Paragraph({ children: [new TextRun({ text: "• Housing Stability: ", bold: true }), new TextRun(sdoh.housingStability || "Stable")] }),
      new Paragraph({ children: [new TextRun({ text: "• Economic Stability: ", bold: true }), new TextRun(sdoh.economicStability || "Employed")] }),
      new Paragraph({ children: [new TextRun({ text: "• Food Security: ", bold: true }), new TextRun(sdoh.foodSecurity || "Secure")] }),
      new Paragraph({ children: [new TextRun({ text: "• Transportation Access: ", bold: true }), new TextRun(sdoh.transportationAccess || "Accessible")] }),
      new Paragraph({ children: [new TextRun({ text: "• Health Literacy & Language: ", bold: true }), new TextRun(sdoh.healthLiteracyAndLanguage || "Proficient")] }),
      new Paragraph({ children: [new TextRun({ text: "• Social Support: ", bold: true }), new TextRun(sdoh.socialSupport || "Family present")] })
    );
  }

  children.push(
    new Paragraph({ text: "Review of Systems", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    new Paragraph(patientCase.reviewOfSystems),

    // Physical Examination
    new Paragraph({
      text: "3. Physical Examination",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    }),
    ...Object.entries(patientCase.physicalExam).filter(([k]) => k !== 'vitals').map(([system, findings]) => (
      new Paragraph({
        children: [
          new TextRun({ text: `${system.charAt(0).toUpperCase() + system.slice(1)}: `, bold: true }),
          new TextRun(findings as string),
        ],
        spacing: { after: 50 },
      })
    )),

    // Diagnostic Workup: Labs
    new Paragraph({
      text: "4. Diagnostic Workup",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    }),
    new Paragraph({ text: "Laboratory Findings", heading: HeadingLevel.HEADING_3, spacing: { before: 100, after: 100 } }),
    createFixedWidthTable(
      [
        [
          new Paragraph({ children: [new TextRun({ text: "Test Name", bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: "Value", bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: "Reference Range", bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: "Flag", bold: true })] }),
        ],
        ...patientCase.labs.map((lab) => [
          new Paragraph(lab.testName),
          new Paragraph(`${lab.value} ${lab.unit}`),
          new Paragraph(lab.referenceRange),
          new Paragraph(lab.flag || "-"),
        ]),
      ],
      LAB_RESULTS_COLUMN_RATIOS,
      contentWidthPt,
    ),

    // Imaging
    new Paragraph({ text: "Imaging Studies", heading: HeadingLevel.HEADING_3, spacing: { before: 200, after: 100 } }),
    ...patientCase.imaging.map(img => (
      new Paragraph({
        children: [
          new TextRun({ text: `${img.modality}: `, bold: true }),
          new TextRun(`${img.findings} - `),
          new TextRun({ text: `Impression: ${img.impression}`, italics: true }),
        ],
        spacing: { after: 100 },
      })
    )),

    // Differential Diagnosis with Rationale
    new Paragraph({
      text: "5. Differential Diagnosis & Clinical Rationale",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    })
  );

  if (differentials.length > 0) {
    differentials.forEach((d, idx) => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${idx + 1}. ${d.condition} `, bold: true }),
            new TextRun({ text: `[Likelihood: ${d.likelihood}]`, italics: true }),
          ],
          spacing: { before: 100 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "• Supporting Features: ", bold: true }),
            new TextRun(d.supportingFeatures.join("; ")),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "• Arguing Against: ", bold: true }),
            new TextRun(d.arguingAgainstFeatures.join("; ")),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "• Rule In/Out Strategy: ", bold: true }),
            new TextRun(d.ruleInOutStrategy),
          ],
          spacing: { after: 150 },
        })
      );
    });
  } else if (patientCase.differentialDiagnosis) {
    patientCase.differentialDiagnosis.forEach(d => {
      children.push(new Paragraph({ text: `• ${d}` }));
    });
  }

  // Final Diagnosis & Diagnostic Synthesis
  children.push(
    new Paragraph({
      text: "6. Final Diagnosis & Clinical Decision Making",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Final Diagnosis: ", bold: true, size: 28 }),
        new TextRun({ text: patientCase.finalDiagnosis, bold: true, size: 28 }),
      ],
      spacing: { after: 150 },
    }),
    new Paragraph({ text: "Pathophysiology & Mechanism", heading: HeadingLevel.HEADING_3, spacing: { before: 100 } }),
    new Paragraph(patientCase.pathophysiology || "Pathophysiologic mechanism underlying patient condition."),

    new Paragraph({ text: "Diagnostic Criteria Met", heading: HeadingLevel.HEADING_3, spacing: { before: 100 } }),
    ...(patientCase.diagnosticCriteriaMet || []).map(crit => new Paragraph({ text: `• ${crit}` })),

    // Clinical Practice Guidelines
    new Paragraph({ text: "Relevant Clinical Practice Guidelines", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    ...guidelines.map(g => new Paragraph({
      children: [
        new TextRun({ text: `• ${g.organization} - ${g.guidelineTitle}`, bold: true }),
        new TextRun(`: ${g.recommendationSummary}`),
        g.evidenceLevel ? new TextRun({ text: ` (Evidence: ${g.evidenceLevel})`, italics: true }) : new TextRun(""),
      ],
      spacing: { after: 50 },
    })),

    // Risk and Severity Scores
    new Paragraph({ text: "Risk & Severity Scores", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    ...riskScores.map(r => new Paragraph({
      children: [
        new TextRun({ text: `• ${r.scoreName}: `, bold: true }),
        new TextRun(`${r.scoreValue} - ${r.interpretation}. (${r.clinicalSignificance})`),
      ],
      spacing: { after: 50 },
    })),

    // Coding and Billing
    new Paragraph({
      text: "7. Medical Coding & Evaluation & Management (E&M)",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Coder Advisory Notice: ", bold: true, italics: true }),
        new TextRun({
          text: "Billing codes (ICD-10-CM, CPT, and E&M levels) are generated for academic simulation and clinical education. In active medical practice, verify all codes with a certified medical coder (CPC / CCS) adhering to official CMS and AMA combination coding rules and modifiers.",
          italics: true,
        }),
      ],
      spacing: { after: 150 },
    })
  );

  if (billing) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: "Primary ICD-10-CM: ", bold: true }),
          new TextRun(`${billing.primaryIcd10.code} - ${billing.primaryIcd10.description}`),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "Secondary ICD-10-CM: ", bold: true }),
          new TextRun(billing.secondaryIcd10.map(s => `${s.code} (${s.description})`).join(", ") || "None"),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "Relevant CPT Codes: ", bold: true }),
          new TextRun(billing.cptCodes.map(c => `${c.code} (${c.description})`).join("; ") || "None"),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "E&M Code Level: ", bold: true }),
          new TextRun(`${billing.emCode.code} [${billing.emCode.serviceCategory}] - ${billing.emCode.mdmLevel}`),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "MDM Justification: ", bold: true }),
          new TextRun(billing.emCode.mdmJustification),
        ],
        spacing: { after: 200 },
      })
    );
  }

  // Longitudinal Clinical Course (if present)
  if (course.length > 0) {
    children.push(
      new Paragraph({
        text: "8. Longitudinal Clinical Course",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 300, after: 150 },
      }),
      ...course.map(c => [
        new Paragraph({
          children: [new TextRun({ text: `Timeframe: ${c.timeframe}`, bold: true })],
          spacing: { before: 100 },
        }),
        new Paragraph({ children: [new TextRun({ text: "Status: ", bold: true }), new TextRun(c.clinicalStatus)] }),
        new Paragraph({ children: [new TextRun({ text: "Interventions: ", bold: true }), new TextRun(c.interventionsPerformed.join("; "))] }),
        new Paragraph({ children: [new TextRun({ text: "Lab/Imaging Evolution: ", bold: true }), new TextRun(c.laboratoryOrImagingEvolution)] }),
        new Paragraph({ children: [new TextRun({ text: "Response to Treatment: ", bold: true }), new TextRun(c.responseToTreatment)], spacing: { after: 150 } }),
      ]).flat()
    );
  }

  // Treatment Plan
  children.push(
    new Paragraph({
      text: "9. Comprehensive Management & Treatment Plan",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    }),
    new Paragraph(patientCase.treatmentPlan),

    // High-yield Teaching Points & Red Flags
    new Paragraph({
      text: "10. Teaching Points & Urgent Red Flags",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    }),
    new Paragraph({ text: "High-Yield Clinical Teaching Pearls", heading: HeadingLevel.HEADING_3, spacing: { before: 100 } }),
    ...teachingPoints.map(p => new Paragraph({ text: `• ${p}`, spacing: { after: 50 } })),

    new Paragraph({ text: "Critical 'Don't Miss' Red Flags & Pitfalls", heading: HeadingLevel.HEADING_3, spacing: { before: 150 } }),
    ...redFlags.map(rf => new Paragraph({ text: `⚠ ${rf}`, spacing: { after: 50 } })),

    // Multiple Choice Questions (MCQs)
    new Paragraph({
      text: "11. Board-Style Multiple Choice Questions (MCQs)",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 150 },
    })
  );

  mcqs.forEach((mcq, idx) => {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: `Question ${idx + 1}: ${mcq.questionText}`, bold: true })],
        spacing: { before: 150, after: 100 },
      }),
      ...mcq.options.map(opt => new Paragraph({ text: `  [${opt.letter}] ${opt.text}` })),
      new Paragraph({
        children: [
          new TextRun({ text: `Correct Answer: Option ${mcq.correctAnswer}`, bold: true, color: "008000" }),
        ],
        spacing: { before: 100 },
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "Explanation: ", bold: true }),
          new TextRun(mcq.explanation),
        ],
      }),
      ...mcq.distractorRationales.map(d => new Paragraph({
        children: [
          new TextRun({ text: `  • Option ${d.letter} Rationale: `, italics: true }),
          new TextRun(d.rationale),
        ],
      }))
    );
  });

  return new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });
}

export async function downloadCaseAsDocx(patientCase: PatientCase) {
  const doc = await buildCaseDocxDocument(patientCase);
  const blob = await Packer.toBlob(doc);
  saveAs(blob, `ClinicalCase_${patientCase.demographics.name.replace(/\s+/g, '_')}.docx`);
}
