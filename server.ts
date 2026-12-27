import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '10mb' }));

// Helper to get available API keys (supports GOOGLE_API_KEY or GEMINI_API_KEY)
const getApiKeys = (): string[] => {
  const keys: string[] = [];

  const addKey = (k?: string) => {
    if (!k) return;
    const trimmed = k.trim();
    if (trimmed && !keys.includes(trimmed)) {
      keys.push(trimmed);
    }
  };

  addKey(process.env.GEMINI_API_KEY);
  addKey(process.env.GOOGLE_API_KEY);

  return keys;
};

// Health check endpoint
app.get('/api/health', (_req, res) => {
  const keys = getApiKeys();
  res.json({
    status: 'ok',
    hasKey: keys.length > 0,
    timestamp: new Date().toISOString()
  });
});

// Helper to randomly shuffle MCQ options and reassign letters A, B, C, D
function shuffleAndReassignMcqs(mcqQuestions: any[]): any[] {
  if (!Array.isArray(mcqQuestions)) return [];
  const letters = ['A', 'B', 'C', 'D'];

  return mcqQuestions.map((q) => {
    if (!q || !Array.isArray(q.options) || q.options.length !== 4) return q;

    const originalCorrect = q.correctAnswer;
    const taggedOptions = q.options.map((opt: any) => ({
      text: opt.text,
      originalLetter: opt.letter,
    }));

    // Fisher-Yates shuffle
    for (let i = taggedOptions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [taggedOptions[i], taggedOptions[j]] = [taggedOptions[j], taggedOptions[i]];
    }

    // Build map: original letter -> new letter
    const letterMap = new Map<string, string>();
    const newOptions = taggedOptions.map((opt: any, idx: number) => {
      const newLetter = letters[idx];
      letterMap.set(opt.originalLetter, newLetter);
      return {
        letter: newLetter,
        text: opt.text,
      };
    });

    const newCorrectAnswer = letterMap.get(originalCorrect) || originalCorrect;

    // Update distractor rationales with new letters
    const newDistractorRationales = Array.isArray(q.distractorRationales)
      ? q.distractorRationales.map((d: any) => ({
          letter: letterMap.get(d.letter) || d.letter,
          rationale: d.rationale,
        }))
      : [];

    // Clean up explanation if it references the old letter specifically
    let updatedExplanation = q.explanation || '';
    if (originalCorrect && newCorrectAnswer && originalCorrect !== newCorrectAnswer) {
      updatedExplanation = updatedExplanation
        .replace(new RegExp(`Option ${originalCorrect}\\b`, 'g'), `Option ${newCorrectAnswer}`)
        .replace(new RegExp(`Choice ${originalCorrect}\\b`, 'g'), `Choice ${newCorrectAnswer}`)
        .replace(new RegExp(`\\(${originalCorrect}\\)`, 'g'), `(${newCorrectAnswer})`);
    }

    return {
      ...q,
      options: newOptions,
      correctAnswer: newCorrectAnswer,
      distractorRationales: newDistractorRationales,
      explanation: updatedExplanation,
    };
  });
}

// Patient case generation endpoint
app.post('/api/generate-case', async (req, res) => {
  const input = req.body?.params || req.body;
  if (!input || !input.disease) {
    return res.status(400).json({ error: 'Disease/Condition parameter is required.' });
  }

  const keys = getApiKeys();
  if (keys.length === 0) {
    return res.status(500).json({
      error: 'Gemini API key is not configured. Please set GEMINI_API_KEY or GOOGLE_API_KEY in your environment variables.'
    });
  }

  const careSetting = input.careSetting || 'Outpatient';
  const presentationType = input.presentationType || 'Classic';
  const includeCourse = Boolean(input.includeClinicalCourse);
  const language = input.language || 'English';

  const prompt = `You are a distinguished academic clinician and medical educator. Generate an exceptionally comprehensive, authentic synthetic patient case for medical students and resident physicians.

CASE GENERATION PARAMETERS:
- Language: ${language} (${language !== 'English' ? `All narrative clinical text, chief complaint, HPI, physical exam, differential diagnoses, MCQs, and teaching points MUST be written fluently in ${language}. Keep standard international medical codes like ICD-10 and conventional drug names recognizable.` : 'English'})
- Disease/Condition: ${input.disease}
- Age: ${input.age || 'Appropriate for disease'}
- Gender: ${input.gender || 'Any'}
- Race/Ethnicity: ${input.race || 'Any'}
- Medical Specialty: ${input.specialty || 'Internal Medicine'}
- Care Setting: ${careSetting} (Reflect real workflows for: ${careSetting === 'Emergency Department' ? 'Emergency Department acute stabilization and triage' : careSetting === 'Inpatient' ? 'Inpatient hospital admission and ward management' : 'Outpatient ambulatory clinic encounter'})
- Difficulty Level: ${input.difficulty || 'Intermediate'} (Basic, Intermediate, or Advanced)
- Presentation Type: ${presentationType} (${presentationType === 'Atypical' ? 'Create an atypical, subtle, or complex presentation with occult features, confounding comorbidities, or atypical demographics to test diagnostic acumen' : 'Create a classic, hallmark presentation with textbook clinical findings'})
- Longitudinal Clinical Course: ${includeCourse ? 'YES - Generate a realistic multi-stage clinical timeline (e.g. Day 1 presentation/admission, Day 2-3 clinical evolution/complications, and Discharge/follow-up response to therapy)' : 'NO'}
- Additional Instructions: ${input.additionalInstructions || 'None'}

MANDATORY MEDICAL COMPONENTS:
1. Clinical Practice Guidelines: Include 1 to 3 authoritative, newest national practice guidelines (e.g., 2025 ACC/AHA/ACEP Guidelines for Acute Coronary Syndromes, 2025 ACC/AHA High Blood Pressure Guidelines, 2024 KDIGO CKD Guidelines, 2024/2025 GOLD COPD Guidelines, 2024/2025 GINA Asthma Guidelines, ADA Standards of Care, IDSA Guidelines, Surviving Sepsis Campaign). Always cite the newest available guideline edition, organization name, guideline title, concise recommendation summary, and evidence level.
2. Risk & Severity Scores: Calculate and include applicable clinical prediction rules / risk scores (e.g., CURB-65, Wells score, HEART score, CHA2DS2-VASc, NIHSS, GCS, Child-Pugh, Centor, MELD, etc.) with exact score value, interpretation, and management significance.
3. Social Determinants of Health (SDOH): Explicitly document: housing stability, economic stability/income, food security, transportation access, health literacy/language barriers, and social support network.
4. Billing & Coding: Strictly adhere to official ICD-10-CM and CPT coding conventions:
   - Combination ICD-10-CM Coding: Use proper combination codes (e.g., use I13.0 or I13.2 for hypertensive heart and chronic kidney disease with heart failure instead of separate I10 and I50.9; use E11.22 for Type 2 diabetes with diabetic chronic kidney disease alongside N18.-; use I25.10 for CAD).
   - Setting-Appropriate CPT Coding: In Emergency Department or hospital inpatient encounters, bill physician interpretation only CPT 93010 for 12-lead ECG (never global 93000 which includes the facility technical component). For point-of-care ultrasound (POCUS) / bedside echo, bill limited echocardiography CPT 93308 (never comprehensive 93306). For chest imaging, specify either portable single-view AP (CPT 71045) OR 2-view PA and lateral (CPT 71046) without contradictory labels.
   - Evaluation & Management (E&M): Provide code appropriate for setting (99281-99285 for ED, 99202-99215 for Outpatient, 99221-99223 for Inpatient Admission) with complete Medical Decision Making (MDM) complexity justification.
5. Differential Diagnosis with Detailed Rationale: Provide 3 to 5 ranked differential diagnoses. For each condition, specify likelihood (High, Intermediate, Low), supporting features, arguing/counter features, and diagnostic strategy to rule in/out.
6. Three Multiple-Choice Questions (MCQs): Provide exactly 3 high-yield USMLE/Board-style multiple-choice questions (e.g. diagnostic workup, next best step in management, pathophysiology, pharmacotherapy) with 4 options (A, B, C, D). CRITICAL: Ensure the correct answer positions are uniformly varied across A, B, C, and D across the 3 questions (never default to B). Provide detailed clinical explanations and distractor rationales.
7. Teaching Points & Red Flags: Provide 3 to 5 high-yield clinical teaching pearls and 3 to 5 critical "Don't Miss" red flags/pitfalls.
${includeCourse ? '8. Longitudinal Clinical Course: Provide 3 to 4 sequential timeframes illustrating the clinical course, interventions, lab/imaging evolution, and response to treatment.' : ''}

Strictly follow the JSON schema provided.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      demographics: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          age: { type: Type.STRING },
          gender: { type: Type.STRING },
          race: { type: Type.STRING },
          occupation: { type: Type.STRING },
          location: { type: Type.STRING },
        },
        required: ['name', 'age', 'gender', 'race', 'occupation', 'location'],
      },
      chiefComplaint: { type: Type.STRING },
      historyOfPresentIllness: { type: Type.STRING },
      pastMedicalHistory: { type: Type.ARRAY, items: { type: Type.STRING } },
      medications: { type: Type.ARRAY, items: { type: Type.STRING } },
      allergies: { type: Type.ARRAY, items: { type: Type.STRING } },
      familyHistory: { type: Type.STRING },
      socialHistory: { type: Type.STRING },
      socialDeterminantsOfHealth: {
        type: Type.OBJECT,
        properties: {
          housingStability: { type: Type.STRING },
          economicStability: { type: Type.STRING },
          foodSecurity: { type: Type.STRING },
          transportationAccess: { type: Type.STRING },
          healthLiteracyAndLanguage: { type: Type.STRING },
          socialSupport: { type: Type.STRING },
        },
        required: [
          'housingStability',
          'economicStability',
          'foodSecurity',
          'transportationAccess',
          'healthLiteracyAndLanguage',
          'socialSupport',
        ],
      },
      reviewOfSystems: { type: Type.STRING },
      physicalExam: {
        type: Type.OBJECT,
        properties: {
          vitals: {
            type: Type.OBJECT,
            properties: {
              bp: { type: Type.STRING },
              hr: { type: Type.STRING },
              rr: { type: Type.STRING },
              temp: { type: Type.STRING },
              spo2: { type: Type.STRING },
            },
            required: ['bp', 'hr', 'rr', 'temp', 'spo2'],
          },
          general: { type: Type.STRING },
          heent: { type: Type.STRING },
          cardiovascular: { type: Type.STRING },
          respiratory: { type: Type.STRING },
          abdomen: { type: Type.STRING },
          neurological: { type: Type.STRING },
          musculoskeletal: { type: Type.STRING },
          skin: { type: Type.STRING },
        },
        required: [
          'vitals',
          'general',
          'heent',
          'cardiovascular',
          'respiratory',
          'abdomen',
          'neurological',
          'musculoskeletal',
          'skin',
        ],
      },
      labs: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            testName: { type: Type.STRING },
            value: { type: Type.STRING },
            unit: { type: Type.STRING },
            referenceRange: { type: Type.STRING },
            flag: { type: Type.STRING },
          },
          required: ['testName', 'value', 'unit', 'referenceRange'],
        },
      },
      imaging: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            modality: { type: Type.STRING },
            findings: { type: Type.STRING },
            impression: { type: Type.STRING },
          },
          required: ['modality', 'findings', 'impression'],
        },
      },
      finalDiagnosis: { type: Type.STRING },
      pathophysiology: { type: Type.STRING },
      diagnosticCriteriaMet: { type: Type.ARRAY, items: { type: Type.STRING } },
      differentialDiagnosesDetailed: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            condition: { type: Type.STRING },
            likelihood: { type: Type.STRING },
            supportingFeatures: { type: Type.ARRAY, items: { type: Type.STRING } },
            arguingAgainstFeatures: { type: Type.ARRAY, items: { type: Type.STRING } },
            ruleInOutStrategy: { type: Type.STRING },
          },
          required: ['condition', 'likelihood', 'supportingFeatures', 'arguingAgainstFeatures', 'ruleInOutStrategy'],
        },
      },
      riskAndSeverityScores: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            scoreName: { type: Type.STRING },
            scoreValue: { type: Type.STRING },
            interpretation: { type: Type.STRING },
            clinicalSignificance: { type: Type.STRING },
          },
          required: ['scoreName', 'scoreValue', 'interpretation', 'clinicalSignificance'],
        },
      },
      clinicalPracticeGuidelines: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            organization: { type: Type.STRING },
            guidelineTitle: { type: Type.STRING },
            recommendationSummary: { type: Type.STRING },
            evidenceLevel: { type: Type.STRING },
          },
          required: ['organization', 'guidelineTitle', 'recommendationSummary'],
        },
      },
      codingAndBilling: {
        type: Type.OBJECT,
        properties: {
          primaryIcd10: {
            type: Type.OBJECT,
            properties: {
              code: { type: Type.STRING },
              description: { type: Type.STRING },
            },
            required: ['code', 'description'],
          },
          secondaryIcd10: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['code', 'description'],
            },
          },
          cptCodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['code', 'description'],
            },
          },
          emCode: {
            type: Type.OBJECT,
            properties: {
              code: { type: Type.STRING },
              serviceCategory: { type: Type.STRING },
              mdmLevel: { type: Type.STRING },
              mdmJustification: { type: Type.STRING },
            },
            required: ['code', 'serviceCategory', 'mdmLevel', 'mdmJustification'],
          },
        },
        required: ['primaryIcd10', 'secondaryIcd10', 'cptCodes', 'emCode'],
      },
      treatmentPlan: { type: Type.STRING },
      clinicalCourse: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            timeframe: { type: Type.STRING },
            clinicalStatus: { type: Type.STRING },
            interventionsPerformed: { type: Type.ARRAY, items: { type: Type.STRING } },
            laboratoryOrImagingEvolution: { type: Type.STRING },
            responseToTreatment: { type: Type.STRING },
          },
          required: ['timeframe', 'clinicalStatus', 'interventionsPerformed', 'laboratoryOrImagingEvolution', 'responseToTreatment'],
        },
      },
      mcqQuestions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            questionText: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  letter: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ['letter', 'text'],
              },
            },
            correctAnswer: { type: Type.STRING },
            explanation: { type: Type.STRING },
            distractorRationales: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  letter: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                },
                required: ['letter', 'rationale'],
              },
            },
          },
          required: ['questionText', 'options', 'correctAnswer', 'explanation', 'distractorRationales'],
        },
      },
      educationalSection: {
        type: Type.OBJECT,
        properties: {
          teachingPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          redFlagsAndPitfalls: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['teachingPoints', 'redFlagsAndPitfalls'],
      },
    },
    required: [
      'demographics',
      'chiefComplaint',
      'historyOfPresentIllness',
      'pastMedicalHistory',
      'medications',
      'allergies',
      'familyHistory',
      'socialHistory',
      'socialDeterminantsOfHealth',
      'reviewOfSystems',
      'physicalExam',
      'labs',
      'imaging',
      'finalDiagnosis',
      'pathophysiology',
      'diagnosticCriteriaMet',
      'differentialDiagnosesDetailed',
      'riskAndSeverityScores',
      'clinicalPracticeGuidelines',
      'codingAndBilling',
      'treatmentPlan',
      'mcqQuestions',
      'educationalSection',
    ],
  };

  let lastError: any = null;

  for (const apiKey of keys) {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema,
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error('Empty response received from Gemini model.');
      }

      const parsed = JSON.parse(text);
      const randomizedMcqs = shuffleAndReassignMcqs(parsed.mcqQuestions);
      const patientCase = {
        ...parsed,
        mcqQuestions: randomizedMcqs,
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        input,
        // Compatibility fallbacks
        differentialDiagnosis: parsed.differentialDiagnosesDetailed
          ? parsed.differentialDiagnosesDetailed.map((d: any) => d.condition)
          : (parsed.differentialDiagnosis || []),
        educationalSection: {
          ...parsed.educationalSection,
          keyTakeaways: parsed.educationalSection?.teachingPoints || parsed.educationalSection?.keyTakeaways || [],
        },
      };

      return res.json(patientCase);
    } catch (err: any) {
      lastError = err;
      console.warn(`[Gemini API] Request failed with key ending in ...${apiKey.slice(-4)}:`, err.message);
      // If error indicates invalid API key, continue to next available key if any
      const errMsg = err?.message || '';
      if (errMsg.includes('API key not valid') || errMsg.includes('API_KEY_INVALID')) {
        continue;
      }
      break;
    }
  }

  const detailedMsg = lastError?.message || 'Failed to generate patient case.';
  return res.status(500).json({ error: detailedMsg });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[ClinicalCase AI] Server is running on http://0.0.0.0:${port} (${process.env.NODE_ENV || 'development'})`);
  });
}

startServer();
