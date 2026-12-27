export type DifficultyLevel = 'Basic' | 'Intermediate' | 'Advanced';
export type CareSetting = 'Outpatient' | 'Inpatient' | 'Emergency Department';
export type PresentationType = 'Classic' | 'Atypical';

export interface CaseInput {
  disease: string;
  age: string;
  gender: string;
  race: string;
  specialty: string;
  careSetting: CareSetting;
  difficulty: DifficultyLevel;
  presentationType: PresentationType;
  includeClinicalCourse: boolean;
  language?: string;
  additionalInstructions?: string;
}

export interface DifferentialDiagnosisItem {
  condition: string;
  likelihood: 'High' | 'Intermediate' | 'Low';
  supportingFeatures: string[];
  arguingAgainstFeatures: string[];
  ruleInOutStrategy: string;
}

export interface MCQQuestion {
  questionText: string;
  options: {
    letter: 'A' | 'B' | 'C' | 'D';
    text: string;
  }[];
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  distractorRationales: {
    letter: string;
    rationale: string;
  }[];
}

export interface RiskScoreItem {
  scoreName: string;
  scoreValue: string;
  interpretation: string;
  clinicalSignificance: string;
}

export interface ClinicalGuidelineItem {
  organization: string;
  guidelineTitle: string;
  recommendationSummary: string;
  evidenceLevel?: string;
}

export interface BillingCoding {
  primaryIcd10: {
    code: string;
    description: string;
  };
  secondaryIcd10: {
    code: string;
    description: string;
  }[];
  cptCodes: {
    code: string;
    description: string;
  }[];
  emCode: {
    code: string;
    serviceCategory: string;
    mdmLevel: string;
    mdmJustification: string;
  };
}

export interface ClinicalCourseTimelineItem {
  timeframe: string;
  clinicalStatus: string;
  interventionsPerformed: string[];
  laboratoryOrImagingEvolution: string;
  responseToTreatment: string;
}

export interface PatientCase {
  id: string;
  timestamp: number;
  input: CaseInput;
  demographics: {
    name: string;
    age: string;
    gender: string;
    race: string;
    occupation: string;
    location: string;
  };
  chiefComplaint: string;
  historyOfPresentIllness: string;
  pastMedicalHistory: string[];
  medications: string[];
  allergies: string[];
  familyHistory: string;
  socialHistory: string;
  socialDeterminantsOfHealth: {
    housingStability: string;
    economicStability: string;
    foodSecurity: string;
    transportationAccess: string;
    healthLiteracyAndLanguage: string;
    socialSupport: string;
  };
  reviewOfSystems: string;
  physicalExam: {
    vitals: {
      bp: string;
      hr: string;
      rr: string;
      temp: string;
      spo2: string;
    };
    general: string;
    heent: string;
    cardiovascular: string;
    respiratory: string;
    abdomen: string;
    neurological: string;
    musculoskeletal: string;
    skin: string;
  };
  labs: {
    testName: string;
    value: string;
    unit: string;
    referenceRange: string;
    flag?: string;
  }[];
  imaging: {
    modality: string;
    findings: string;
    impression: string;
  }[];
  finalDiagnosis: string;
  pathophysiology: string;
  diagnosticCriteriaMet: string[];
  differentialDiagnosesDetailed: DifferentialDiagnosisItem[];
  riskAndSeverityScores: RiskScoreItem[];
  clinicalPracticeGuidelines: ClinicalGuidelineItem[];
  codingAndBilling: BillingCoding;
  treatmentPlan: string;
  clinicalCourse?: ClinicalCourseTimelineItem[];
  mcqQuestions: MCQQuestion[];
  educationalSection: {
    teachingPoints: string[];
    redFlagsAndPitfalls: string[];
    keyTakeaways?: string[];
  };
  differentialDiagnosis?: string[];
}
