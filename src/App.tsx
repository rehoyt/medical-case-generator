import { useState, useEffect } from 'react';
import { 
  PatientCase, 
  CaseInput, 
  DifficultyLevel, 
  CareSetting, 
  PresentationType 
} from './types';
import { generatePatientCase } from './services/geminiService';
import { downloadCaseAsDocx } from './lib/docx-utils';
import { 
  Stethoscope, 
  Plus, 
  History as HistoryIcon, 
  AlertCircle, 
  Loader2, 
  FileText, 
  User, 
  Activity, 
  ClipboardList, 
  FlaskConical, 
  ImageIcon, 
  CheckCircle2, 
  Download, 
  RotateCcw, 
  RefreshCw,
  HelpCircle,
  ShieldAlert,
  AlertTriangle,
  Lightbulb,
  GraduationCap,
  Receipt,
  Clock,
  ChevronRight,
  Sparkles,
  Home,
  DollarSign,
  Car,
  BookOpen,
  Users,
  Check,
  X,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from './components/ui/card';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Textarea } from './components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { Separator } from './components/ui/separator';

const SPECIALTIES = [
  "Internal Medicine", "Emergency Medicine", "Pediatrics", "Cardiology", 
  "Pulmonology", "Neurology", "Gastroenterology", "Infectious Disease", 
  "Endocrinology", "Rheumatology", "Nephrology", "Oncology", 
  "Psychiatry", "Dermatology", "Obstetrics & Gynecology", "General Surgery"
];

const GENDERS = ["Male", "Female", "Non-binary", "Other"];

const RACES_ETHNICITIES = [
  "White / Caucasian",
  "Black / African American",
  "Hispanic / Latino",
  "Asian",
  "Native American / Alaska Native",
  "Native Hawaiian / Pacific Islander",
  "Middle Eastern / North African",
  "Multiracial",
  "Other"
];

const LANGUAGES = [
  { value: "English", label: "English (Default)", isRtl: false },
  { value: "Persian (Farsi)", label: "Persian / Farsi (فارسی)", isRtl: true },
  { value: "Arabic", label: "Arabic (العربية)", isRtl: true },
  { value: "Spanish", label: "Spanish (Español)", isRtl: false },
  { value: "French", label: "French (Français)", isRtl: false },
  { value: "German", label: "German (Deutsch)", isRtl: false },
  { value: "Portuguese", label: "Portuguese (Português)", isRtl: false },
  { value: "Turkish", label: "Turkish (Türkçe)", isRtl: false },
  { value: "Russian", label: "Russian (Русский)", isRtl: false },
  { value: "Chinese", label: "Chinese (中文)", isRtl: false },
  { value: "Japanese", label: "Japanese (日本語)", isRtl: false },
  { value: "Hindi", label: "Hindi (हिन्दी)", isRtl: false },
  { value: "Italian", label: "Italian (Italiano)", isRtl: false },
];

const PRESETS = [
  {
    label: "Farsi / Persian (فارسی) - Asthma (Outpatient)",
    disease: "Asthma Exacerbation (حمله آسم)",
    age: "32",
    gender: "Female",
    race: "Middle Eastern / North African",
    specialty: "Pulmonology",
    careSetting: "Outpatient" as CareSetting,
    difficulty: "Intermediate" as DifficultyLevel,
    presentationType: "Classic" as PresentationType,
    includeClinicalCourse: true,
    language: "Persian (Farsi)",
  },
  {
    label: "Atypical ACS in Elderly Female (ER)",
    disease: "Non-ST Elevation Myocardial Infarction (NSTEMI)",
    age: "74",
    gender: "Female",
    race: "White / Caucasian",
    specialty: "Emergency Medicine",
    careSetting: "Emergency Department" as CareSetting,
    difficulty: "Advanced" as DifficultyLevel,
    presentationType: "Atypical" as PresentationType,
    includeClinicalCourse: true,
    language: "English",
  },
  {
    label: "Classic Severe Asthma Exacerbation (ER)",
    disease: "Severe Acute Asthma Exacerbation",
    age: "24",
    gender: "Male",
    race: "Black / African American",
    specialty: "Pulmonology",
    careSetting: "Emergency Department" as CareSetting,
    difficulty: "Intermediate" as DifficultyLevel,
    presentationType: "Classic" as PresentationType,
    includeClinicalCourse: true,
    language: "English",
  },
  {
    label: "Inpatient Community-Acquired Pneumonia",
    disease: "Severe Community-Acquired Pneumonia with Sepsis",
    age: "68",
    gender: "Male",
    race: "Hispanic / Latino",
    specialty: "Internal Medicine",
    careSetting: "Inpatient" as CareSetting,
    difficulty: "Intermediate" as DifficultyLevel,
    presentationType: "Classic" as PresentationType,
    includeClinicalCourse: true,
    language: "English",
  },
  {
    label: "Outpatient New Type 2 Diabetes & HTN",
    disease: "Type 2 Diabetes Mellitus with Essential Hypertension",
    age: "52",
    gender: "Female",
    race: "Asian",
    specialty: "Internal Medicine",
    careSetting: "Outpatient" as CareSetting,
    difficulty: "Basic" as DifficultyLevel,
    presentationType: "Classic" as PresentationType,
    includeClinicalCourse: false,
    language: "English",
  },
];

export default function App() {
  const [currentCase, setCurrentCase] = useState<PatientCase | null>(null);
  const [history, setHistory] = useState<PatientCase[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'generator' | 'case' | 'history'>('generator');
  const [caseViewSubTab, setCaseViewSubTab] = useState<string>('history');
  const [error, setError] = useState<string | null>(null);

  // MCQ Interactive Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});

  // Form State
  const [formData, setFormData] = useState<CaseInput>({
    disease: '',
    age: '',
    gender: 'Male',
    race: 'White / Caucasian',
    specialty: 'Internal Medicine',
    careSetting: 'Outpatient',
    difficulty: 'Intermediate',
    presentationType: 'Classic',
    includeClinicalCourse: true,
    language: 'English',
    additionalInstructions: ''
  });

  useEffect(() => {
    const saved = localStorage.getItem('clinical_cases_v2');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem('clinical_cases_v2', JSON.stringify(history));
    }
  }, [history]);

  const handleGenerate = async () => {
    setIsLoading(true);
    setError(null);
    setSelectedAnswers({});
    setRevealedAnswers({});
    try {
      const newCase = await generatePatientCase(formData);
      setCurrentCase(newCase);
      setHistory(prev => [newCase, ...prev.slice(0, 19)]);
      setActiveTab('case');
      setCaseViewSubTab('history');
    } catch (err: any) {
      setError(err.message || 'Failed to generate case');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAnswer = (qIndex: number, optionLetter: string) => {
    setSelectedAnswers(prev => ({ ...prev, [qIndex]: optionLetter }));
    setRevealedAnswers(prev => ({ ...prev, [qIndex]: true }));
  };

  const calculateQuizScore = () => {
    if (!currentCase?.mcqQuestions) return { correct: 0, total: 0 };
    let correct = 0;
    currentCase.mcqQuestions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswer) {
        correct++;
      }
    });
    return { correct, total: currentCase.mcqQuestions.length };
  };

  const isRtl = currentCase?.input.language === 'Persian (Farsi)' || 
                currentCase?.input.language === 'Arabic' || 
                Boolean(currentCase?.chiefComplaint && /[\u0600-\u06FF]/.test(currentCase.chiefComplaint));

  const isAbnormalLab = (flag?: string) => {
    if (!flag) return false;
    const clean = flag.trim().toLowerCase();
    if (['normal', 'wnl', 'none', '-', 'negative', 'within normal limits', 'n/a', 'standard'].includes(clean)) {
      return false;
    }
    return true;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="border-b bg-white dark:bg-slate-900 sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight flex items-center gap-1.5">
                ClinicalCase <span className="text-blue-600 dark:text-blue-400">AI</span>
                <Badge variant="secondary" className="text-[10px] py-0 px-1.5 bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                  Pro Ed
                </Badge>
              </h1>
              <p className="text-[11px] text-muted-foreground font-medium">Advanced Medical Education & Case Synthesis</p>
            </div>
          </div>
          
          <nav className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <Button 
              variant={activeTab === 'generator' ? 'default' : 'ghost'} 
              size="sm" 
              onClick={() => setActiveTab('generator')}
              className="gap-2 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Generator
            </Button>
            <Button 
              variant={activeTab === 'case' ? 'default' : 'ghost'} 
              size="sm" 
              onClick={() => currentCase && setActiveTab('case')}
              disabled={!currentCase}
              className="gap-2 text-xs font-semibold"
            >
              <FileText className="w-3.5 h-3.5" /> Case Report
            </Button>
            <Button 
              variant={activeTab === 'history' ? 'default' : 'ghost'} 
              size="sm" 
              onClick={() => setActiveTab('history')}
              className="gap-2 text-xs font-semibold"
            >
              <HistoryIcon className="w-3.5 h-3.5" /> History ({history.length})
            </Button>
          </nav>

          <div className="hidden sm:flex items-center gap-2">
            <Badge variant="outline" className="gap-1.5 py-1 px-2.5 border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 text-xs">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Gemini 3.8 Flash Active
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
        <AnimatePresence mode="wait">
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} 
              animate={{ opacity: 1, y: 0 }} 
              className="mb-6 p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-800 dark:text-rose-200 flex items-start gap-3 text-sm shadow-xs"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div className="flex-1">
                <p className="font-semibold mb-1">Case Generation Error</p>
                <p className="text-xs leading-relaxed">{error}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setError(null)} className="text-rose-700 hover:bg-rose-100 dark:hover:bg-rose-900/50">
                Dismiss
              </Button>
            </motion.div>
          )}

          {/* GENERATOR TAB */}
          {activeTab === 'generator' && (
            <motion.div
              key="generator"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-4xl mx-auto space-y-6"
            >
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Medical Case Synthesizer
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Configure clinical parameters to generate a comprehensive, realistic patient case including SDOH, risk scores, practice guidelines, coding, and board-style MCQs.
                </p>
              </div>

              {/* Quick Presets */}
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border shadow-xs space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Quick Teaching Presets:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFormData({
                        disease: preset.disease,
                        age: preset.age,
                        gender: preset.gender,
                        race: preset.race,
                        specialty: preset.specialty,
                        careSetting: preset.careSetting,
                        difficulty: preset.difficulty,
                        presentationType: preset.presentationType,
                        includeClinicalCourse: preset.includeClinicalCourse,
                        additionalInstructions: '',
                      })}
                      className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 hover:border-blue-300 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-300 font-medium transition-all"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Configuration Form Card */}
              <Card className="border shadow-xs bg-white dark:bg-slate-900">
                <CardHeader>
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <ClipboardList className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    Case Parameters
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Tailor demographics, clinical setting, complexity, and educational targets.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Primary Condition */}
                  <div className="space-y-2">
                    <Label htmlFor="disease" className="text-sm font-semibold flex items-center justify-between">
                      <span>Condition / Disease Name <span className="text-rose-500">*</span></span>
                      <span className="text-[11px] font-normal text-muted-foreground">e.g., Pulmonary Embolism, Diabetic Ketoacidosis, Acute Appendicitis</span>
                    </Label>
                    <Input 
                      id="disease" 
                      placeholder="e.g. Acute Decompensated Heart Failure, Sepsis secondary to Pyelonephritis" 
                      value={formData.disease}
                      onChange={e => setFormData({ ...formData, disease: e.target.value })}
                      className="text-base"
                    />
                  </div>

                  {/* Presentation Type (Classic vs Atypical) - Requirement 8 */}
                  <div className="space-y-2 p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40">
                    <Label className="text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Presentation Style
                    </Label>
                    <p className="text-xs text-muted-foreground mb-3">
                      Choose whether the patient exhibits a classic textbook picture or a subtle/atypical clinical presentation.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, presentationType: 'Classic' })}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          formData.presentationType === 'Classic'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-semibold text-sm">Classic Presentation</div>
                        <div className={`text-xs mt-0.5 ${formData.presentationType === 'Classic' ? 'text-blue-100' : 'text-muted-foreground'}`}>
                          Textbook signs, hallmark symptoms, high pattern recognition.
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, presentationType: 'Atypical' })}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          formData.presentationType === 'Atypical'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-semibold text-sm">Atypical / Complex Presentation</div>
                        <div className={`text-xs mt-0.5 ${formData.presentationType === 'Atypical' ? 'text-blue-100' : 'text-muted-foreground'}`}>
                          Subtle features, occult presentation, confounding comorbidities.
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Care Setting, Specialty, Difficulty & Language */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Care Setting <span className="text-rose-500">*</span></Label>
                      <Select 
                        value={formData.careSetting} 
                        onValueChange={(val: CareSetting) => setFormData({ ...formData, careSetting: val })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select setting" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Outpatient">Outpatient (Ambulatory Clinic)</SelectItem>
                          <SelectItem value="Inpatient">Inpatient (Hospital Ward / ICU)</SelectItem>
                          <SelectItem value="Emergency Department">Emergency Department (ER)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Medical Specialty</Label>
                      <Select 
                        value={formData.specialty} 
                        onValueChange={(val: string) => setFormData({ ...formData, specialty: val })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select specialty" />
                        </SelectTrigger>
                        <SelectContent>
                          {SPECIALTIES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Learner Difficulty</Label>
                      <Select 
                        value={formData.difficulty} 
                        onValueChange={(val: DifficultyLevel) => setFormData({ ...formData, difficulty: val })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select difficulty" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Basic">Basic (Pre-clinical / MS1-MS2)</SelectItem>
                          <SelectItem value="Intermediate">Intermediate (Clinical Clerk / MS3-MS4)</SelectItem>
                          <SelectItem value="Advanced">Advanced (Resident / Fellow)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Globe className="w-3.5 h-3.5 text-blue-600" /> Case Language
                        </span>
                        {formData.language === 'Persian (Farsi)' && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">فارسی (RTL)</span>
                        )}
                      </Label>
                      <Select 
                        value={formData.language || 'English'} 
                        onValueChange={(val: string) => setFormData({ ...formData, language: val })}
                      >
                        <SelectTrigger className={formData.language === 'Persian (Farsi)' ? 'border-blue-400 bg-blue-50/40 dark:bg-blue-950/30' : ''}>
                          <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                        <SelectContent>
                          {LANGUAGES.map(lang => (
                            <SelectItem key={lang.value} value={lang.value}>
                              {lang.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Demographics Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="age" className="text-xs font-semibold">Patient Age (or range)</Label>
                      <Input 
                        id="age" 
                        placeholder="e.g. 58 or Mid-50s" 
                        value={formData.age}
                        onChange={e => setFormData({ ...formData, age: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Gender</Label>
                      <Select 
                        value={formData.gender} 
                        onValueChange={(val: string) => setFormData({ ...formData, gender: val })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          {GENDERS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Race / Ethnicity</Label>
                      <Select 
                        value={formData.race} 
                        onValueChange={(val: string) => setFormData({ ...formData, race: val })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select race/ethnicity" />
                        </SelectTrigger>
                        <SelectContent>
                          {RACES_ETHNICITIES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Longitudinal Clinical Course Option - Requirement 7 */}
                  <div className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                    <input
                      type="checkbox"
                      id="clinicalCourseCheck"
                      checked={formData.includeClinicalCourse}
                      onChange={e => setFormData({ ...formData, includeClinicalCourse: e.target.checked })}
                      className="w-4 h-4 mt-1 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div className="cursor-pointer" onClick={() => setFormData({ ...formData, includeClinicalCourse: !formData.includeClinicalCourse })}>
                      <label htmlFor="clinicalCourseCheck" className="text-sm font-semibold cursor-pointer flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-blue-600" />
                        Include Longitudinal Clinical Course (Multi-Stage Trajectory)
                      </label>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Generates a multi-step timeline showing initial presentation, acute interventions, subsequent hospital/clinic evolution, complications, and treatment response.
                      </p>
                    </div>
                  </div>

                  {/* Additional Instructions */}
                  <div className="space-y-1.5">
                    <Label htmlFor="additional" className="text-xs font-semibold">
                      Custom Clinical Instructions & Specifics (Optional)
                    </Label>
                    <Textarea 
                      id="additional"
                      placeholder="e.g. Include severe penicillin allergy, add specific chest CT finding, frame around rural health literacy barrier..." 
                      className="h-20 text-sm"
                      value={formData.additionalInstructions}
                      onChange={e => setFormData({ ...formData, additionalInstructions: e.target.value })}
                    />
                  </div>
                </CardContent>
                <CardFooter className="pt-2 gap-3">
                  <Button 
                    variant="outline"
                    className="py-5 px-4 font-semibold text-xs gap-1.5"
                    onClick={() => setFormData({
                      disease: '',
                      age: '',
                      gender: 'Male',
                      race: 'White / Caucasian',
                      specialty: 'Internal Medicine',
                      careSetting: 'Outpatient',
                      difficulty: 'Intermediate',
                      presentationType: 'Classic',
                      includeClinicalCourse: true,
                      language: 'English',
                      additionalInstructions: ''
                    })}
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </Button>
                  <Button 
                    className="flex-1 py-5 text-base font-bold gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20"
                    disabled={isLoading || !formData.disease.trim()}
                    onClick={handleGenerate}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Synthesizing Comprehensive Case & MCQs...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        Generate Clinical Patient Case
                      </>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          )}

          {/* CASE VIEW TAB */}
          {activeTab === 'case' && currentCase && (
            <motion.div
              key="case"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              className="space-y-6"
            >
              {/* Case Action Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border shadow-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                      {currentCase.demographics.name}
                    </h2>
                    <Badge variant="outline" className="text-xs bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200">
                      {currentCase.input.careSetting || 'Outpatient'}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {currentCase.input.presentationType || 'Classic'} Presentation
                    </Badge>
                    {currentCase.input.language && currentCase.input.language !== 'English' && (
                      <Badge className="text-xs bg-emerald-600 text-white hover:bg-emerald-600 gap-1">
                        <Globe className="w-3 h-3" />
                        {currentCase.input.language}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {currentCase.demographics.age} • {currentCase.demographics.gender} • {currentCase.demographics.race} • {currentCase.demographics.occupation} ({currentCase.demographics.location})
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="gap-1.5 text-xs font-semibold"
                    onClick={() => setActiveTab('generator')}
                  >
                    <Plus className="w-3.5 h-3.5" /> New Case
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="gap-1.5 text-xs font-semibold"
                    onClick={handleGenerate}
                    disabled={isLoading}
                  >
                    {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Regenerate
                  </Button>
                  <Button 
                    variant="default"
                    size="sm" 
                    className="gap-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                    onClick={() => downloadCaseAsDocx(currentCase)}
                  >
                    <Download className="w-3.5 h-3.5" /> Download (.docx)
                  </Button>
                </div>
              </div>

              {/* Patient Quick Vitals Header */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                <Card className="border shadow-xs p-3 bg-white dark:bg-slate-900 text-center">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Blood Pressure</div>
                  <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100 mt-0.5">
                    {currentCase.physicalExam.vitals.bp}
                  </div>
                </Card>
                <Card className="border shadow-xs p-3 bg-white dark:bg-slate-900 text-center">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Heart Rate</div>
                  <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100 mt-0.5">
                    {currentCase.physicalExam.vitals.hr}
                  </div>
                </Card>
                <Card className="border shadow-xs p-3 bg-white dark:bg-slate-900 text-center">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Resp Rate</div>
                  <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100 mt-0.5">
                    {currentCase.physicalExam.vitals.rr}
                  </div>
                </Card>
                <Card className="border shadow-xs p-3 bg-white dark:bg-slate-900 text-center">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Temperature</div>
                  <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100 mt-0.5">
                    {currentCase.physicalExam.vitals.temp}
                  </div>
                </Card>
                <Card className="border shadow-xs p-3 bg-white dark:bg-slate-900 text-center">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">SpO2</div>
                  <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100 mt-0.5">
                    {currentCase.physicalExam.vitals.spo2}
                  </div>
                </Card>
                <Card className="border shadow-xs p-3 bg-white dark:bg-slate-900 text-center">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Allergies</div>
                  <div className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1 truncate">
                    {currentCase.allergies.join(", ") || "NKDA"}
                  </div>
                </Card>
              </div>

              {/* Case Tabs (All 8 Core Sections) */}
              <Tabs value={caseViewSubTab} onValueChange={setCaseViewSubTab} className="w-full space-y-6">
                <TabsList className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 w-full h-auto p-1.5 bg-slate-200/80 dark:bg-slate-800/80 rounded-xl gap-1">
                  <TabsTrigger value="history" className="text-xs font-semibold py-2">
                    <User className="w-3.5 h-3.5 mr-1" /> History & SDOH
                  </TabsTrigger>
                  <TabsTrigger value="exam" className="text-xs font-semibold py-2">
                    <Activity className="w-3.5 h-3.5 mr-1" /> Physical Exam
                  </TabsTrigger>
                  <TabsTrigger value="investigations" className="text-xs font-semibold py-2">
                    <FlaskConical className="w-3.5 h-3.5 mr-1" /> Labs & Imaging
                  </TabsTrigger>
                  <TabsTrigger value="differential" className="text-xs font-semibold py-2">
                    <ClipboardList className="w-3.5 h-3.5 mr-1" /> Differentials
                  </TabsTrigger>
                  <TabsTrigger value="diagnosis" className="text-xs font-semibold py-2">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Diagnosis & Billing
                  </TabsTrigger>
                  {currentCase.clinicalCourse && currentCase.clinicalCourse.length > 0 && (
                    <TabsTrigger value="course" className="text-xs font-semibold py-2">
                      <Clock className="w-3.5 h-3.5 mr-1" /> Clinical Course
                    </TabsTrigger>
                  )}
                  <TabsTrigger value="quiz" className="text-xs font-semibold py-2 bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200">
                    <HelpCircle className="w-3.5 h-3.5 mr-1 text-amber-600" /> MCQs ({currentCase.mcqQuestions?.length || 3})
                  </TabsTrigger>
                  <TabsTrigger value="teaching" className="text-xs font-semibold py-2">
                    <GraduationCap className="w-3.5 h-3.5 mr-1" /> Teaching & Red Flags
                  </TabsTrigger>
                </TabsList>

                {/* TAB 1: HISTORY & SDOH (Requirement 3) */}
                <TabsContent value="history" className="space-y-6">
                  {/* Chief Complaint */}
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-blue-600" /> Chief Complaint
                      </CardTitle>
                    </CardHeader>
                    <CardContent dir={isRtl ? "rtl" : "ltr"}>
                      <p className={`text-base font-medium italic ${isRtl ? 'border-r-4 pr-4 rounded-l-lg' : 'border-l-4 pl-4 rounded-r-lg'} border-blue-600 py-1.5 bg-blue-50/50 dark:bg-blue-950/20 text-slate-800 dark:text-slate-200`}>
                        "{currentCase.chiefComplaint}"
                      </p>
                    </CardContent>
                  </Card>

                  {/* HPI */}
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold">History of Present Illness (HPI)</CardTitle>
                    </CardHeader>
                    <CardContent dir={isRtl ? "rtl" : "ltr"}>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {currentCase.historyOfPresentIllness}
                      </p>
                    </CardContent>
                  </Card>

                  {/* PMH & Medications Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="border shadow-xs bg-white dark:bg-slate-900">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-bold">Past Medical & Surgical History</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1.5">
                          {currentCase.pastMedicalHistory.map((h, i) => (
                            <li key={i} className="text-xs flex items-start gap-2 text-slate-700 dark:text-slate-300">
                              <ChevronRight className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>

                    <Card className="border shadow-xs bg-white dark:bg-slate-900">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-bold">Current Medications</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1.5">
                          {currentCase.medications.map((m, i) => (
                            <li key={i} className="text-xs flex items-start gap-2 text-slate-700 dark:text-slate-300">
                              <ChevronRight className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                              <span>{m}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Social Determinants of Health (SDOH) - Requirement 3 */}
                  <Card className="border-2 border-indigo-100 dark:border-indigo-900/50 shadow-xs bg-indigo-50/20 dark:bg-indigo-950/10">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                          <Home className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          Social Determinants of Health (SDOH)
                        </CardTitle>
                        <Badge variant="outline" className="text-[10px] bg-indigo-100/50 dark:bg-indigo-900/40 text-indigo-800 dark:text-indigo-300 border-indigo-300">
                          Health Equity & Context
                        </Badge>
                      </div>
                      <CardDescription className="text-xs">
                        Environmental, socioeconomic, and systemic factors impacting this patient's presentation and treatment adherence.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border shadow-xs space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          <Home className="w-3.5 h-3.5" /> Housing Stability
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {currentCase.socialDeterminantsOfHealth?.housingStability || "Stable permanent residence."}
                        </p>
                      </div>

                      <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border shadow-xs space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          <DollarSign className="w-3.5 h-3.5" /> Economic Stability
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {currentCase.socialDeterminantsOfHealth?.economicStability || "Employed; commercial insurance."}
                        </p>
                      </div>

                      <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border shadow-xs space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          <BookOpen className="w-3.5 h-3.5" /> Food Security
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {currentCase.socialDeterminantsOfHealth?.foodSecurity || "Secure access to adequate nutritious food."}
                        </p>
                      </div>

                      <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border shadow-xs space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          <Car className="w-3.5 h-3.5" /> Transportation Access
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {currentCase.socialDeterminantsOfHealth?.transportationAccess || "Reliable personal transportation."}
                        </p>
                      </div>

                      <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border shadow-xs space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          <GraduationCap className="w-3.5 h-3.5" /> Health Literacy & Language
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {currentCase.socialDeterminantsOfHealth?.healthLiteracyAndLanguage || "High health literacy; English proficient."}
                        </p>
                      </div>

                      <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border shadow-xs space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          <Users className="w-3.5 h-3.5" /> Social Support
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {currentCase.socialDeterminantsOfHealth?.socialSupport || "Strong family and community support."}
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Family & Social History & ROS */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="border shadow-xs bg-white dark:bg-slate-900">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-bold">Family & Social History</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase">Family History</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">{currentCase.familyHistory}</p>
                        </div>
                        <Separator />
                        <div>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase">Social Habits & History</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">{currentCase.socialHistory}</p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border shadow-xs bg-white dark:bg-slate-900">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-bold">Review of Systems (ROS)</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border">
                          {currentCase.reviewOfSystems}
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                {/* TAB 2: PHYSICAL EXAM */}
                <TabsContent value="exam" className="space-y-6">
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <Activity className="w-4 h-4 text-blue-600" /> Physical Examination Findings
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border">
                          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">General Appearance</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{currentCase.physicalExam.general}</p>
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border">
                          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">HEENT & Neck</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{currentCase.physicalExam.heent}</p>
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border">
                          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Cardiovascular</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{currentCase.physicalExam.cardiovascular}</p>
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border">
                          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Pulmonary / Respiratory</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{currentCase.physicalExam.respiratory}</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border">
                          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Abdominal</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{currentCase.physicalExam.abdomen}</p>
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border">
                          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Neurological</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{currentCase.physicalExam.neurological}</p>
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border">
                          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Musculoskeletal</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{currentCase.physicalExam.musculoskeletal}</p>
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border">
                          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Integumentary (Skin)</span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{currentCase.physicalExam.skin}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* TAB 3: LABS & IMAGING */}
                <TabsContent value="investigations" className="space-y-6">
                  {/* Labs Table */}
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <FlaskConical className="w-4 h-4 text-blue-600" /> Laboratory Evaluations
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="rounded-lg border overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-100 dark:bg-slate-800 border-b">
                            <tr>
                              <th className="text-left p-2.5 font-bold">Assay / Test Name</th>
                              <th className="text-left p-2.5 font-bold">Patient Value</th>
                              <th className="text-left p-2.5 font-bold">Unit</th>
                              <th className="text-left p-2.5 font-bold">Reference Range</th>
                              <th className="text-left p-2.5 font-bold">Status Flag</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {currentCase.labs.map((lab, i) => {
                              const abnormal = isAbnormalLab(lab.flag);
                              const isHigh = Boolean(lab.flag && /high|elevated|^h$/i.test(lab.flag));
                              return (
                                <tr key={i} className={abnormal ? (isHigh ? 'bg-rose-50/50 dark:bg-rose-950/20' : 'bg-amber-50/40 dark:bg-amber-950/20') : ''}>
                                  <td className="p-2.5 font-semibold text-slate-800 dark:text-slate-200">{lab.testName}</td>
                                  <td className={`p-2.5 font-mono font-bold ${abnormal ? (isHigh ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400') : 'text-slate-800 dark:text-slate-200'}`}>
                                    {lab.value}
                                  </td>
                                  <td className="p-2.5 text-muted-foreground">{lab.unit}</td>
                                  <td className="p-2.5 text-muted-foreground">{lab.referenceRange}</td>
                                  <td className="p-2.5">
                                    {abnormal ? (
                                      <Badge 
                                        variant={isHigh ? "destructive" : "secondary"} 
                                        className={`text-[10px] py-0 px-1.5 uppercase font-mono ${!isHigh ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300' : ''}`}
                                      >
                                        {lab.flag}
                                      </Badge>
                                    ) : (
                                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono flex items-center gap-1 font-medium">
                                        <Check className="w-3 h-3 text-emerald-500" /> Normal
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Imaging Studies */}
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-blue-600" /> Diagnostic Imaging & Modalities
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {currentCase.imaging.map((img, i) => (
                        <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-2">
                          <div className="flex items-center gap-2">
                            <Badge className="bg-blue-600 hover:bg-blue-600 text-white text-xs">{img.modality}</Badge>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-muted-foreground">Radiologist Findings</span>
                              <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{img.findings}</p>
                            </div>
                            <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900">
                              <span className="text-[10px] uppercase font-bold text-blue-800 dark:text-blue-300">Impression</span>
                              <p className="text-xs font-semibold text-blue-950 dark:text-blue-100 mt-0.5">{img.impression}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* TAB 4: DIFFERENTIAL DIAGNOSIS WITH RATIONALE (Requirement 9.3) */}
                <TabsContent value="differential" className="space-y-6">
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-blue-600" /> Differential Diagnosis & Clinical Reasoning
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Prioritized list of plausible conditions, supporting evidence, counter-arguments, and strategic rule-in / rule-out approach.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {(currentCase.differentialDiagnosesDetailed || []).map((diff, i) => (
                        <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center justify-center">
                                {i + 1}
                              </span>
                              <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">{diff.condition}</h4>
                            </div>
                            <Badge 
                              variant={diff.likelihood === 'High' ? 'default' : diff.likelihood === 'Intermediate' ? 'secondary' : 'outline'}
                              className={
                                diff.likelihood === 'High' 
                                  ? 'bg-rose-600 text-white hover:bg-rose-600' 
                                  : diff.likelihood === 'Intermediate' 
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' 
                                  : 'text-slate-600'
                              }
                            >
                              {diff.likelihood} Likelihood
                            </Badge>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 rounded-lg">
                              <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold mb-1">
                                <Check className="w-3.5 h-3.5" /> Supporting Clinical Features
                              </div>
                              <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                                {diff.supportingFeatures.map((sf, idx) => (
                                  <li key={idx} className="flex items-start gap-1.5">
                                    <span className="text-emerald-500">•</span>
                                    <span>{sf}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-3 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 rounded-lg">
                              <div className="flex items-center gap-1 text-rose-700 dark:text-rose-400 font-bold mb-1">
                                <X className="w-3.5 h-3.5" /> Arguing Against / Discordant Features
                              </div>
                              <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                                {diff.arguingAgainstFeatures.map((af, idx) => (
                                  <li key={idx} className="flex items-start gap-1.5">
                                    <span className="text-rose-500">•</span>
                                    <span>{af}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900 text-xs">
                            <span className="font-bold text-blue-900 dark:text-blue-300">Next Diagnostic Step to Rule In/Out: </span>
                            <span className="text-slate-700 dark:text-slate-300">{diff.ruleInOutStrategy}</span>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* TAB 5: DIAGNOSIS & BILLING (Requirements 1, 2, 4, 5, 9.2) */}
                <TabsContent value="diagnosis" className="space-y-6">
                  {/* Confirmed Diagnosis Banner */}
                  <Card className="border-2 border-emerald-500/40 bg-emerald-50/30 dark:bg-emerald-950/20 shadow-xs">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs uppercase font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Confirmed Final Diagnosis
                        </span>
                        <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white text-xs">
                          {currentCase.codingAndBilling?.primaryIcd10?.code || 'ICD-10'}
                        </Badge>
                      </div>
                      <CardTitle className="text-2xl font-extrabold text-emerald-950 dark:text-emerald-100 mt-1">
                        {currentCase.finalDiagnosis}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <span className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400">Pathophysiology & Mechanism:</span>
                        <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                          {currentCase.pathophysiology || "Pathophysiologic cascade consistent with diagnostic criteria."}
                        </p>
                      </div>

                      {currentCase.diagnosticCriteriaMet && currentCase.diagnosticCriteriaMet.length > 0 && (
                        <div>
                          <span className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400">Diagnostic Criteria Fulfilled:</span>
                          <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 mt-1">
                            {currentCase.diagnosticCriteriaMet.map((c, i) => (
                              <li key={i} className="text-xs flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{c}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Clinical Practice Guidelines (Requirement 1) */}
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-blue-600" /> Clinical Practice Guidelines (CPGs)
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Authoritative professional societal guidelines and evidence-based standards relevant to this case.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {(currentCase.clinicalPracticeGuidelines || []).map((g, i) => (
                        <div key={i} className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <span className="font-bold text-xs text-blue-700 dark:text-blue-300">{g.organization}</span>
                            {g.evidenceLevel && (
                              <Badge variant="outline" className="text-[10px] py-0 px-2 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200">
                                Evidence Level: {g.evidenceLevel}
                              </Badge>
                            )}
                          </div>
                          <p className="font-semibold text-xs text-slate-900 dark:text-slate-100">{g.guidelineTitle}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{g.recommendationSummary}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Risk & Severity Scores (Requirement 2) */}
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <Activity className="w-4 h-4 text-amber-600" /> Clinical Risk & Severity Scores
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Validated clinical prediction rules, stratification calculators, and prognostication scores.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(currentCase.riskAndSeverityScores || []).map((score, i) => (
                        <div key={i} className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/10 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-amber-900 dark:text-amber-200">{score.scoreName}</span>
                            <Badge className="bg-amber-600 hover:bg-amber-600 text-white font-mono text-xs">
                              {score.scoreValue}
                            </Badge>
                          </div>
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{score.interpretation}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 italic">{score.clinicalSignificance}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Medical Coding & Billing: ICD-10, CPT, E&M (Requirements 4, 5) */}
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-purple-600" /> Medical Coding & E&M Billing
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Accurate ICD-10-CM diagnosis codes, procedural CPT codes, and E&M level with Medical Decision Making (MDM) complexity justification.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Certified Professional Coder Advisory Note */}
                      <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 text-xs space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200 text-xs">
                          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                          Certified Professional Coder (CPC / CCS) Advisory & Verification Notice
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-[11px]">
                          Billing codes (ICD-10-CM, CPT®, and E&M levels) generated herein are provided for academic simulation and clinical education. In active medical practice, all diagnosis and procedural codes must be validated by a certified medical coder (CPC / CCS / CPMA) adhering to official CMS and AMA conventions—including combination coding rules (e.g., I13.0 for hypertensive heart & kidney disease, E11.22 for diabetic CKD), professional component modifiers (e.g., 93010 for physician ECG interpretation in ED/hospital settings), and setting-specific imaging/POCUS criteria.
                        </p>
                      </div>

                      {/* E&M Code Box (Requirement 5) */}
                      {currentCase.codingAndBilling?.emCode && (
                        <div className="p-4 rounded-xl border-2 border-purple-200 dark:border-purple-900 bg-purple-50/40 dark:bg-purple-950/20 space-y-2">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                              <Badge className="bg-purple-600 hover:bg-purple-600 text-white font-mono text-sm px-2.5 py-0.5">
                                E&M Code: {currentCase.codingAndBilling.emCode.code}
                              </Badge>
                              <span className="text-xs font-bold text-purple-950 dark:text-purple-200">
                                {currentCase.codingAndBilling.emCode.serviceCategory}
                              </span>
                            </div>
                            <Badge variant="outline" className="text-xs border-purple-300 text-purple-800 dark:text-purple-300">
                              MDM Complexity: {currentCase.codingAndBilling.emCode.mdmLevel}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            <span className="font-semibold text-purple-900 dark:text-purple-200">MDM Justification: </span>
                            {currentCase.codingAndBilling.emCode.mdmJustification}
                          </p>
                        </div>
                      )}

                      {/* ICD-10 & CPT Grid (Requirement 4) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="p-3 rounded-lg border bg-slate-50 dark:bg-slate-800/40 space-y-2">
                          <span className="font-bold uppercase text-[11px] text-slate-700 dark:text-slate-300">
                            ICD-10-CM Diagnosis Coding
                          </span>
                          <div className="space-y-1.5">
                            <div className="flex items-start gap-2">
                              <Badge variant="default" className="font-mono text-[10px] shrink-0">
                                {currentCase.codingAndBilling?.primaryIcd10?.code}
                              </Badge>
                              <span className="text-slate-700 dark:text-slate-300">
                                {currentCase.codingAndBilling?.primaryIcd10?.description} (Primary)
                              </span>
                            </div>
                            {(currentCase.codingAndBilling?.secondaryIcd10 || []).map((sec, i) => (
                              <div key={i} className="flex items-start gap-2">
                                <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                                  {sec.code}
                                </Badge>
                                <span className="text-slate-600 dark:text-slate-400">{sec.description}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="p-3 rounded-lg border bg-slate-50 dark:bg-slate-800/40 space-y-2">
                          <span className="font-bold uppercase text-[11px] text-slate-700 dark:text-slate-300">
                            Relevant CPT Procedure / Diagnostic Codes
                          </span>
                          <div className="space-y-1.5">
                            {(currentCase.codingAndBilling?.cptCodes || []).map((cpt, i) => (
                              <div key={i} className="flex items-start gap-2">
                                <Badge variant="secondary" className="font-mono text-[10px] shrink-0">
                                  {cpt.code}
                                </Badge>
                                <span className="text-slate-600 dark:text-slate-400">{cpt.description}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Comprehensive Treatment Plan */}
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold">Comprehensive Management & Treatment Plan</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {currentCase.treatmentPlan}
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* TAB 6: CLINICAL COURSE (Requirement 7) */}
                {currentCase.clinicalCourse && currentCase.clinicalCourse.length > 0 && (
                  <TabsContent value="course" className="space-y-6">
                    <Card className="border shadow-xs bg-white dark:bg-slate-900">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-bold flex items-center gap-2">
                          <Clock className="w-4 h-4 text-blue-600" /> Longitudinal Clinical Course & Evolution
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Chronological timeline tracking interventions, laboratory shifts, complications, and patient response to therapy.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        <div className="relative pl-6 border-l-2 border-blue-500/30 space-y-6">
                          {currentCase.clinicalCourse.map((step, idx) => (
                            <div key={idx} className="relative space-y-2">
                              {/* Step Dot */}
                              <div className="absolute -left-[31px] top-0.5 w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                                {idx + 1}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">{step.timeframe}</span>
                              </div>
                              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-2.5 text-xs">
                                <div>
                                  <span className="font-bold text-blue-700 dark:text-blue-300">Clinical Status: </span>
                                  <span className="text-slate-700 dark:text-slate-300">{step.clinicalStatus}</span>
                                </div>
                                <div>
                                  <span className="font-bold text-slate-800 dark:text-slate-200">Interventions Performed: </span>
                                  <span className="text-slate-600 dark:text-slate-400">{step.interventionsPerformed.join("; ")}</span>
                                </div>
                                <div>
                                  <span className="font-bold text-slate-800 dark:text-slate-200">Diagnostic / Lab Evolution: </span>
                                  <span className="text-slate-600 dark:text-slate-400">{step.laboratoryOrImagingEvolution}</span>
                                </div>
                                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-200 font-medium">
                                  Response to Treatment: {step.responseToTreatment}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                )}

                {/* TAB 7: THREE MULTIPLE-CHOICE QUESTIONS (Requirement 9.1) */}
                <TabsContent value="quiz" className="space-y-6">
                  <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 p-4 rounded-xl border border-amber-200 dark:border-amber-900">
                    <div>
                      <h3 className="font-bold text-sm text-amber-950 dark:text-amber-100 flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-amber-600" />
                        Board-Style Multiple Choice Questions (USMLE / Clerkship Prep)
                      </h3>
                      <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                        Test diagnostic reasoning, management decisions, and pharmacotherapy with instant visual feedback and comprehensive distractor explanations.
                      </p>
                    </div>
                    {Object.keys(selectedAnswers).length > 0 && (
                      <Badge className="bg-amber-600 hover:bg-amber-600 text-white text-xs px-3 py-1 font-mono">
                        Score: {calculateQuizScore().correct} / {calculateQuizScore().total} Correct
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-6">
                    {(currentCase.mcqQuestions || []).map((mcq, qIdx) => {
                      const userChoice = selectedAnswers[qIdx];
                      const isRevealed = revealedAnswers[qIdx];
                      const isCorrect = userChoice === mcq.correctAnswer;

                      return (
                        <Card key={qIdx} className="border shadow-xs bg-white dark:bg-slate-900 overflow-hidden">
                          <CardHeader className="bg-slate-50/70 dark:bg-slate-800/50 pb-3 border-b">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold uppercase text-blue-600 dark:text-blue-400">
                                Question {qIdx + 1} of {currentCase.mcqQuestions.length}
                              </span>
                              {isRevealed && (
                                <Badge variant={isCorrect ? 'default' : 'destructive'} className="text-xs gap-1">
                                  {isCorrect ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                                  {isCorrect ? 'Correct!' : 'Incorrect'}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-2 leading-relaxed">
                              {mcq.questionText}
                            </p>
                          </CardHeader>
                          <CardContent className="pt-4 space-y-4">
                            {/* Options */}
                            <div className="space-y-2">
                              {mcq.options.map(opt => {
                                const isThisSelected = userChoice === opt.letter;
                                const isThisCorrect = opt.letter === mcq.correctAnswer;

                                let buttonStyle = "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60";
                                if (isRevealed) {
                                  if (isThisCorrect) {
                                    buttonStyle = "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-100 font-semibold";
                                  } else if (isThisSelected) {
                                    buttonStyle = "bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-900 dark:text-rose-100 line-through opacity-80";
                                  } else {
                                    buttonStyle = "border-slate-200 dark:border-slate-800 opacity-60";
                                  }
                                }

                                return (
                                  <button
                                    key={opt.letter}
                                    type="button"
                                    onClick={() => handleSelectAnswer(qIdx, opt.letter)}
                                    className={`w-full p-3 rounded-xl border text-left text-xs flex items-center gap-3 transition-all ${buttonStyle}`}
                                  >
                                    <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                      isRevealed && isThisCorrect 
                                        ? 'bg-emerald-600 text-white' 
                                        : isRevealed && isThisSelected 
                                        ? 'bg-rose-600 text-white' 
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                    }`}>
                                      {opt.letter}
                                    </span>
                                    <span className="flex-1">{opt.text}</span>
                                    {isRevealed && isThisCorrect && (
                                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Explanation Box */}
                            {isRevealed && (
                              <div className="mt-4 p-4 rounded-xl border border-blue-100 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 space-y-3 text-xs">
                                <div>
                                  <span className="font-bold text-blue-900 dark:text-blue-200 text-xs flex items-center gap-1.5">
                                    <Lightbulb className="w-3.5 h-3.5 text-blue-600" />
                                    Clinical Explanation & Correct Rationale:
                                  </span>
                                  <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                                    {mcq.explanation}
                                  </p>
                                </div>

                                <Separator />

                                <div className="space-y-1.5">
                                  <span className="font-bold text-slate-800 dark:text-slate-200 text-[11px] uppercase tracking-wide">
                                    Why Each Distractor is Incorrect:
                                  </span>
                                  <div className="space-y-1">
                                    {mcq.distractorRationales.map((d, dIdx) => (
                                      <div key={dIdx} className="text-slate-600 dark:text-slate-400 text-xs">
                                        <span className="font-bold text-slate-700 dark:text-slate-300">Option {d.letter}: </span>
                                        {d.rationale}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </TabsContent>

                {/* TAB 8: TEACHING POINTS & RED FLAGS (Requirements 10, 11) */}
                <TabsContent value="teaching" className="space-y-6">
                  {/* Urgent Red Flags / Don't Miss Warnings (Requirement 11) */}
                  <Card className="border-2 border-rose-500/50 shadow-xs bg-rose-50/30 dark:bg-rose-950/20">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2">
                          <ShieldAlert className="w-5 h-5 text-rose-600" />
                          Critical "Don't Miss" Red Flags & Pitfalls
                        </CardTitle>
                        <Badge variant="destructive" className="text-xs">
                          High Hazard Warning
                        </Badge>
                      </div>
                      <CardDescription className="text-xs text-rose-800/80 dark:text-rose-300/80">
                        Life-threatening warning signs, catastrophic diagnostic traps, and triggers for immediate escalation.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      {(currentCase.educationalSection?.redFlagsAndPitfalls || []).map((rf, i) => (
                        <div key={i} className="flex items-start gap-2.5 p-3 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 shadow-xs text-xs">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          <span className="font-medium text-slate-800 dark:text-slate-200 leading-relaxed">{rf}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* High-Yield Teaching Points (Requirement 10) */}
                  <Card className="border shadow-xs bg-white dark:bg-slate-900">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold flex items-center gap-2 text-blue-900 dark:text-blue-300">
                        <GraduationCap className="w-5 h-5 text-blue-600" />
                        High-Yield Clinical Teaching Pearls
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Core evidence-based takeaways for medical students, clerkship examinations, and bedside clinical rounds.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {(currentCase.educationalSection?.teachingPoints || currentCase.educationalSection?.keyTakeaways || []).map((pt, i) => (
                        <div key={i} className="flex items-start gap-3 p-3.5 rounded-lg border border-blue-100 dark:border-blue-900/40 bg-blue-50/30 dark:bg-blue-950/20 text-xs">
                          <div className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </div>
                          <span className="text-slate-800 dark:text-slate-200 leading-relaxed font-medium">{pt}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </motion.div>
          )}

          {/* HISTORY TAB */}
          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-4xl mx-auto space-y-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                    Generated Case History
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Saved clinical scenarios generated during this session ({history.length} cases stored locally).
                  </p>
                </div>
                {history.length > 0 && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-xs"
                    onClick={() => {
                      if (window.confirm("Clear all saved cases from history?")) {
                        setHistory([]);
                        localStorage.removeItem('clinical_cases_v2');
                      }
                    }}
                  >
                    Clear History
                  </Button>
                )}
              </div>

              {history.length === 0 ? (
                <Card className="border shadow-xs p-12 text-center bg-white dark:bg-slate-900">
                  <FileText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                  <h3 className="font-bold text-base">No cases generated yet</h3>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                    Click "Generator" to configure parameters and synthesize your first comprehensive patient case.
                  </p>
                  <Button className="mt-4 text-xs font-semibold" onClick={() => setActiveTab('generator')}>
                    Go to Generator
                  </Button>
                </Card>
              ) : (
                <div className="space-y-3">
                  {history.map((c, i) => (
                    <Card key={c.id || i} className="border shadow-xs bg-white dark:bg-slate-900 hover:border-blue-400 transition-all">
                      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">{c.demographics.name}</h4>
                            <Badge variant="outline" className="text-[10px] py-0 px-2">
                              {c.input.careSetting || 'Outpatient'}
                            </Badge>
                            <Badge variant="secondary" className="text-[10px] py-0 px-2">
                              {c.input.presentationType || 'Classic'}
                            </Badge>
                          </div>
                          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                            {c.finalDiagnosis}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {c.demographics.age} • {c.demographics.gender} • {c.demographics.occupation} • {new Date(c.timestamp).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="text-xs"
                            onClick={() => downloadCaseAsDocx(c)}
                          >
                            <Download className="w-3.5 h-3.5 mr-1" /> DOCX
                          </Button>
                          <Button 
                            size="sm" 
                            className="text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={() => {
                              setCurrentCase(c);
                              setActiveTab('case');
                              setCaseViewSubTab('history');
                            }}
                          >
                            View Case
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white dark:bg-slate-900 py-6 text-center text-xs text-muted-foreground">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} ClinicalCase AI. For medical education and simulation training only.</p>
          <div className="flex items-center gap-3 text-[11px]">
            <span>11/11 Pro Features Enabled</span>
            <span>•</span>
            <span>Gemini 3.8 Flash Powered</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
