import { prisma } from "@/lib/prisma";

export interface MedicalSource {
  id: string;
  topic: string;
  department: string;
  keywords: string[];
  summary: string;
  symptoms?: string;
  causes?: string;
  precautions?: string;
  investigations?: string;
  whenToSeeDoctor: string;
  emergencySigns: string;
  sourceName: string;
  sourceUrl: string;
  updatedYear: string;
}

const MEDICAL_KNOWLEDGE_BASE: MedicalSource[] = [
  {
    id: "cardiology-coronary",
    topic: "Heart Disease & Chest Discomfort (Cardiology)",
    department: "Cardiology",
    keywords: ["heart", "chest pain", "chest discomfort", "angina", "palpitation", "arrhythmia", "heart attack", "coronary", "ecg"],
    summary:
      "Cardiology covers conditions affecting the heart and blood vessels, including coronary artery disease, angina, arrhythmias, heart failure, and hypertension.",
    symptoms: "Chest pressure or tightness, palpitations, shortness of breath, dizziness, fainting, leg swelling, unusual fatigue.",
    causes: "Atherosclerosis, high blood pressure, high cholesterol, diabetes, smoking, or inherited cardiac conditions.",
    precautions: "Heart-healthy low-sodium diet, regular aerobic exercise, blood pressure/cholesterol control, and avoiding tobacco.",
    investigations: "ECG, Echocardiogram, Troponin blood test, Lipid Profile, Stress Test.",
    whenToSeeDoctor: "Consult Cardiology for recurring palpitations, exertional chest discomfort, or blood pressure management.",
    emergencySigns: "Crushing chest pain, pain radiating to arm/jaw/back, severe shortness of breath, sweating, or fainting. Call 112 immediately.",
    sourceName: "World Health Organization (WHO)",
    sourceUrl: "https://www.who.int/health-topics/cardiovascular-diseases",
    updatedYear: "2024",
  },
  {
    id: "hypertension",
    topic: "Hypertension (High Blood Pressure)",
    department: "Cardiology",
    keywords: ["hypertension", "high blood pressure", "bp", "systolic", "diastolic"],
    summary:
      "Hypertension occurs when the force of blood against artery walls is consistently elevated (typically ≥140/90 mmHg).",
    symptoms: "Often asymptomatic; severe elevations may cause headache, dizziness, blurred vision, or nosebleeds.",
    causes: "Primary hypertension develops gradually; secondary causes include kidney, thyroid, or vascular disorders.",
    precautions: "Reduce sodium intake, maintain healthy weight, exercise regularly, manage stress, and take prescribed medication.",
    investigations: "Blood pressure monitoring, ECG, Kidney Function Test, Lipid Profile.",
    whenToSeeDoctor: "Consult Cardiology or General Medicine for routine BP screening or persistently elevated readings.",
    emergencySigns: "Chest pain, shortness of breath, severe headache, numbness/weakness, or vision changes.",
    sourceName: "Centers for Disease Control and Prevention (CDC)",
    sourceUrl: "https://www.cdc.gov/high-blood-pressure/about/index.html",
    updatedYear: "2024",
  },
  {
    id: "diabetes",
    topic: "Diabetes Mellitus (Endocrinology)",
    department: "Endocrinology",
    keywords: ["diabetes", "blood sugar", "glucose", "insulin", "hba1c", "thyroid", "hormone", "hypothyroid", "hyperthyroid"],
    summary:
      "Diabetes is a chronic metabolic disease characterized by elevated blood glucose levels due to insufficient insulin production (Type 1) or ineffective insulin use (Type 2).",
    symptoms: "Increased thirst, frequent urination, unexplained weight loss, fatigue, blurred vision, slow-healing sores.",
    causes: "Autoimmune beta-cell destruction (Type 1) or insulin resistance combined with genetic and lifestyle factors (Type 2).",
    precautions: "Regular blood glucose monitoring, balanced low-glycemic diet, physical activity, and adhering to prescribed therapy.",
    investigations: "Fasting Blood Glucose, HbA1c, Oral Glucose Tolerance Test, Thyroid Profile (TSH).",
    whenToSeeDoctor: "Consult Endocrinology or General Medicine for fasting blood glucose / HbA1c testing or persistent symptoms.",
    emergencySigns: "Confusion, fruity-smelling breath, rapid breathing, severe dehydration, or loss of consciousness.",
    sourceName: "World Health Organization (WHO)",
    sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/diabetes",
    updatedYear: "2024",
  },
  {
    id: "fever",
    topic: "Fever & Viral Infections (General Medicine)",
    department: "General Medicine",
    keywords: ["fever", "temperature", "chills", "viral", "body pain", "cold", "flu", "anemia", "fatigue", "weakness"],
    summary:
      "Fever is a temporary rise in body temperature (typically ≥100.4°F / 38°C), usually indicating the body is fighting an infection.",
    symptoms: "Elevated temperature, chills, sweating, body aches, fatigue, and sometimes cough or sore throat.",
    causes: "Viral or bacterial infections (respiratory, urinary, gastrointestinal), or inflammatory conditions.",
    precautions: "Rest, drink plenty of fluids, wear light clothing, and monitor temperature.",
    investigations: "Complete Blood Count (CBC), CRP, Dengue NS1/Malaria test if persistent.",
    whenToSeeDoctor: "Consult General Medicine if fever lasts more than 3 days, exceeds 103°F (39.4°C), or occurs in infants/elderly.",
    emergencySigns: "Difficulty breathing, chest pain, confusion, stiff neck, seizures, or persistent vomiting.",
    sourceName: "MedlinePlus (NIH)",
    sourceUrl: "https://medlineplus.gov/fever.html",
    updatedYear: "2024",
  },
  {
    id: "pediatrics",
    topic: "Childhood Fever & Pediatric Care (Pediatrics)",
    department: "Pediatrics",
    keywords: ["child", "baby", "infant", "toddler", "pediatric", "vaccination", "childhood", "diarrhea"],
    summary:
      "Pediatrics focuses on the physical, developmental, and preventive healthcare of infants, children, and adolescents.",
    symptoms: "Fever, irritability, poor feeding, cough, rash, vomiting, or diarrhea in children.",
    causes: "Common childhood viral infections, ear infections, allergies, or nutritional deficiencies.",
    precautions: "Keep vaccinations up to date, ensure adequate hydration (ORS for diarrhea), and monitor growth milestones.",
    whenToSeeDoctor: "Consult Pediatrics for fever in infants <3 months, persistent high fever, or poor feeding.",
    emergencySigns: "Lethargy, difficulty breathing, seizures, sunken eyes/no tears, or bluish lips.",
    sourceName: "National Health Service (NHS)",
    sourceUrl: "https://www.nhs.uk/conditions/fever-in-children/",
    updatedYear: "2024",
  },
  {
    id: "headache",
    topic: "Headache, Migraine & Seizures (Neurology)",
    department: "Neurology",
    keywords: ["headache", "migraine", "head pain", "dizzy", "dizziness", "vertigo", "seizure", "epilepsy", "stroke", "numbness", "nerve"],
    summary:
      "Neurology addresses disorders of the brain, spinal cord, and nerves, including migraines, epilepsy, stroke, neuropathy, and Parkinson's disease.",
    symptoms: "Throbbing head pain, sensitivity to light/sound, dizziness, tingling/numbness, or transient weakness.",
    causes: "Stress, dehydration, vascular/neurological migraine triggers, nerve compression, or cerebrovascular events.",
    precautions: "Stay hydrated, maintain regular sleep, manage screen time, and avoid known migraine triggers.",
    investigations: "Neurological exam, MRI/CT Brain, EEG (for seizures).",
    whenToSeeDoctor: "Consult Neurology if headaches are frequent, worsening, or accompanied by dizziness or nerve symptoms.",
    emergencySigns: "Sudden 'thunderclap' headache, facial drooping, one-sided weakness, slurred speech, or repeated seizures.",
    sourceName: "MedlinePlus (NIH)",
    sourceUrl: "https://medlineplus.gov/headache.html",
    updatedYear: "2024",
  },
  {
    id: "dermatology",
    topic: "Skin Allergies, Rash & Acne (Dermatology)",
    department: "Dermatology",
    keywords: ["skin", "rash", "acne", "eczema", "psoriasis", "itch", "allergy", "fungal", "hair loss", "vitiligo"],
    summary:
      "Dermatology treats conditions of the skin, hair, and nails, including acne, eczema, psoriasis, fungal infections, and allergic dermatitis.",
    symptoms: "Redness, itching, bumps, dry flaky patches, hives, or hair thinning.",
    causes: "Allergens, fungal/bacterial infections, hormonal changes, autoimmune factors, or sun exposure.",
    precautions: "Use gentle fragrance-free cleansers, avoid scratching, apply broad-spectrum sunscreen, and keep skin moisturized.",
    whenToSeeDoctor: "Consult Dermatology for persistent rashes, spreading skin infections, or severe acne.",
    emergencySigns: "Rapidly spreading hives with lip/tongue swelling or difficulty breathing (anaphylaxis).",
    sourceName: "National Health Service (NHS)",
    sourceUrl: "https://www.nhs.uk/conditions/rashes-babies-and-children/",
    updatedYear: "2024",
  },
  {
    id: "orthopedics",
    topic: "Joint Pain, Back Pain & Fractures (Orthopedics)",
    department: "Orthopedics",
    keywords: ["bone", "joint", "back pain", "neck pain", "knee", "fracture", "arthritis", "sprain", "ligament", "spine"],
    summary:
      "Orthopedics focuses on the musculoskeletal system—bones, joints, ligaments, tendons, muscles, and spine.",
    symptoms: "Joint stiffness, swelling, localized bone/back pain, reduced range of motion, or instability.",
    causes: "Osteoarthritis, sports injuries, ligament tears, poor posture, or osteoporosis.",
    precautions: "Maintain healthy weight, practice good posture, warm up before exercise, and ensure adequate calcium/vitamin D.",
    investigations: "X-ray, MRI, Bone Mineral Density (DEXA) scan.",
    whenToSeeDoctor: "Consult Orthopedics for persistent joint/back pain, swelling, or suspected sprains.",
    emergencySigns: "Visible bone deformity, inability to bear weight, or back pain with leg numbness/bladder loss.",
    sourceName: "MedlinePlus (NIH)",
    sourceUrl: "https://medlineplus.gov/jointdisorders.html",
    updatedYear: "2024",
  },
  {
    id: "gynecology",
    topic: "Women's Health & Menstrual Care (Gynecology)",
    department: "Gynecology",
    keywords: ["period", "menstrual", "pcos", "pcod", "pregnancy", "pelvic", "gynec", "fibroid", "menopause", "vaginal"],
    summary:
      "Gynecology covers women's reproductive health, menstrual disorders, PCOS, endometriosis, fibroids, menopause, and prenatal care.",
    symptoms: "Irregular or painful periods, pelvic discomfort, abnormal discharge, or hormonal symptoms.",
    causes: "Hormonal imbalances, PCOS, uterine fibroids, infections, or perimenopause.",
    precautions: "Track menstrual cycles, maintain balanced nutrition, and attend routine preventive screenings (Pap smear).",
    whenToSeeDoctor: "Consult Gynecology for missed/irregular periods, severe cramps, or pregnancy-related care.",
    emergencySigns: "Severe sudden pelvic pain, heavy uncontrolled bleeding, or fainting.",
    sourceName: "World Health Organization (WHO)",
    sourceUrl: "https://www.who.int/health-topics/sexual-and-reproductive-health",
    updatedYear: "2024",
  },
  {
    id: "ent",
    topic: "Ear, Nose & Throat Care (ENT)",
    department: "ENT",
    keywords: ["ear", "nose", "throat", "sinus", "sinusitis", "tonsil", "sore throat", "hearing", "tinnitus", "voice"],
    summary:
      "ENT (Otolaryngology) treats disorders of the ear, nose, throat, sinuses, and head/neck structures.",
    symptoms: "Earache, nasal congestion, facial pressure, sore throat, hoarseness, or ringing in the ears (tinnitus).",
    causes: "Viral/bacterial infections, allergies, sinus blockage, or noise exposure.",
    precautions: "Stay hydrated, use saline nasal sprays for congestion, and avoid inserting objects into the ear canal.",
    whenToSeeDoctor: "Consult ENT for persistent ear pain, hearing loss, recurrent tonsillitis, or sinusitis >10 days.",
    emergencySigns: "Difficulty swallowing/breathing, severe throat swelling, or sudden complete hearing loss.",
    sourceName: "National Health Service (NHS)",
    sourceUrl: "https://www.nhs.uk/conditions/earache/",
    updatedYear: "2024",
  },
  {
    id: "ophthalmology",
    topic: "Eye Care & Vision Health (Ophthalmology)",
    department: "Ophthalmology",
    keywords: ["eye", "vision", "blurred", "cataract", "glaucoma", "red eye", "conjunctivitis", "dry eye"],
    summary:
      "Ophthalmology specializes in eye health, vision correction, cataracts, glaucoma, conjunctivitis, and retinal disorders.",
    symptoms: "Blurred vision, eye redness, itching, discharge, eye strain, or halos around lights.",
    causes: "Refractive errors, allergies/infections, digital eye strain, diabetes, or age-related lens changes.",
    precautions: "Follow the 20-20-20 screen rule, wear UV-protective sunglasses, and get annual eye exams if diabetic.",
    whenToSeeDoctor: "Consult Ophthalmology for persistent eye redness, vision changes, or routine eye screening.",
    emergencySigns: "Sudden vision loss, severe eye pain, chemical splash, or sudden flashes/floaters.",
    sourceName: "MedlinePlus (NIH)",
    sourceUrl: "https://medlineplus.gov/eyecare.html",
    updatedYear: "2024",
  },
  {
    id: "psychiatry",
    topic: "Mental Health, Anxiety & Sleep (Psychiatry)",
    department: "Psychiatry",
    keywords: ["anxiety", "depression", "stress", "panic", "sleep", "insomnia", "mental", "mood", "ocd"],
    summary:
      "Psychiatry provides compassionate, evidence-based care for anxiety, depression, panic attacks, sleep disorders, and stress-related conditions.",
    symptoms: "Persistent sadness, excessive worry, panic episodes, sleep disturbances, or loss of interest.",
    causes: "Biological, psychological, and environmental stressors affecting brain chemistry and mood regulation.",
    precautions: "Maintain regular sleep schedules, physical activity, social support, and seek professional counseling early.",
    whenToSeeDoctor: "Consult Psychiatry if mood, anxiety, or sleep issues persist for >2 weeks or affect daily life.",
    emergencySigns: "Thoughts of self-harm or suicide. Call 112 or Tele-MANAS (14416) immediately for crisis support.",
    sourceName: "World Health Organization (WHO)",
    sourceUrl: "https://www.who.int/health-topics/mental-health",
    updatedYear: "2024",
  },
  {
    id: "dentistry",
    topic: "Dental & Oral Health (Dentistry)",
    department: "Dentistry",
    keywords: ["tooth", "teeth", "toothache", "gum", "dental", "cavity", "wisdom tooth", "jaw", "mouth"],
    summary:
      "Dentistry focuses on oral hygiene, tooth decay, gum disease, dental abscesses, wisdom teeth, and jaw disorders.",
    symptoms: "Toothache, sensitivity to hot/cold, bleeding gums, bad breath, or jaw pain.",
    causes: "Plaque buildup, bacterial decay, gum inflammation (gingivitis), or impacted wisdom teeth.",
    precautions: "Brush twice daily with fluoride toothpaste, floss daily, limit sugary snacks, and get 6-month checkups.",
    whenToSeeDoctor: "Consult Dentistry for persistent toothache, swollen gums, or broken teeth.",
    emergencySigns: "Severe facial swelling, high fever with tooth pain, or difficulty swallowing/breathing.",
    sourceName: "National Health Service (NHS)",
    sourceUrl: "https://www.nhs.uk/conditions/toothache/",
    updatedYear: "2024",
  },
  {
    id: "gastroenterology",
    topic: "Digestive & Liver Health (Gastroenterology)",
    department: "Gastroenterology",
    keywords: ["stomach", "abdomen", "abdominal", "acidity", "acid reflux", "gerd", "gastritis", "ulcer", "ibs", "liver", "constipation", "nausea", "vomiting"],
    summary:
      "Gastroenterology treats disorders of the digestive tract and liver, including acid reflux (GERD), gastritis, ulcers, IBS, and gallstones.",
    symptoms: "Heartburn, abdominal pain, bloating, nausea, vomiting, constipation, or diarrhea.",
    causes: "Dietary triggers, H. pylori infection, NSAID use, stress, or biliary/liver conditions.",
    precautions: "Eat smaller balanced meals, avoid lying down immediately after eating, stay hydrated, and limit spicy/fatty foods.",
    whenToSeeDoctor: "Consult Gastroenterology for persistent heartburn, abdominal pain, or unexplained weight loss.",
    emergencySigns: "Vomiting blood, black tarry stools, severe rigid abdominal pain, or yellowing of eyes (jaundice) with fever.",
    sourceName: "MedlinePlus (NIH)",
    sourceUrl: "https://medlineplus.gov/digestivediseases.html",
    updatedYear: "2024",
  },
  {
    id: "pulmonology",
    topic: "Asthma & Respiratory Care (Pulmonology)",
    department: "Pulmonology",
    keywords: ["asthma", "wheezing", "inhaler", "breathless", "lung", "pneumonia", "bronchitis", "copd", "tuberculosis", "tb", "cough"],
    summary:
      "Pulmonology specializes in lung and respiratory conditions including asthma, bronchitis, pneumonia, COPD, tuberculosis, and sleep apnea.",
    symptoms: "Persistent cough, wheezing, shortness of breath, chest tightness, or sputum production.",
    causes: "Airway inflammation, respiratory infections, smoking, allergens, or occupational dust exposure.",
    precautions: "Avoid smoking and air pollutants, use prescribed inhalers properly, and get recommended vaccinations.",
    investigations: "Spirometry (PFT), Chest X-ray, Sputum test.",
    whenToSeeDoctor: "Consult Pulmonology for chronic cough (>2 weeks), wheezing, or recurrent chest infections.",
    emergencySigns: "Severe difficulty breathing, bluish lips/nails, coughing up blood, or inability to speak full sentences.",
    sourceName: "National Health Service (NHS)",
    sourceUrl: "https://www.nhs.uk/conditions/asthma/",
    updatedYear: "2024",
  },
  {
    id: "oncology",
    topic: "Cancer Awareness & Screening (Oncology)",
    department: "Oncology",
    keywords: ["cancer", "tumor", "oncology", "lump", "biopsy", "chemotherapy", "screening"],
    summary:
      "Oncology focuses on cancer screening, diagnosis, staging, and multidisciplinary treatment. Symptoms alone never confirm cancer—proper medical evaluation is essential.",
    symptoms: "Unexplained weight loss, persistent lumps, non-healing sores, unusual bleeding, or persistent fatigue.",
    causes: "Genetic, environmental, lifestyle (tobacco/alcohol), and age-related cellular changes.",
    precautions: "Avoid tobacco, maintain healthy weight, and attend age-appropriate screenings (mammogram, Pap smear, colonoscopy).",
    whenToSeeDoctor: "Consult Oncology or General Medicine promptly for persistent unexplained lumps or warning signs.",
    emergencySigns: "Severe uncontrolled bleeding, acute breathing difficulty, or sudden neurological deficits.",
    sourceName: "World Health Organization (WHO)",
    sourceUrl: "https://www.who.int/health-topics/cancer",
    updatedYear: "2024",
  },
  {
    id: "urology",
    topic: "Urinary Tract & Kidney Stones (Urology)",
    department: "Urology",
    keywords: ["urine", "urinary", "uti", "kidney stone", "prostate", "bladder", "burning urination"],
    summary:
      "Urology treats urinary tract infections (UTIs), kidney stones, prostate enlargement, bladder disorders, and male reproductive health.",
    symptoms: "Burning urination, frequent urge to urinate, flank/lower back pain, or blood in urine.",
    causes: "Bacterial infections, mineral crystallization (stones), or age-related prostate changes.",
    precautions: "Drink plenty of water daily, do not hold urine for long periods, and maintain good hygiene.",
    investigations: "Urine Routine & Culture, Ultrasound KUB.",
    whenToSeeDoctor: "Consult Urology for painful urination, blood in urine, or suspected kidney stones.",
    emergencySigns: "High fever with chills and flank pain, or complete inability to pass urine.",
    sourceName: "MedlinePlus (NIH)",
    sourceUrl: "https://medlineplus.gov/urinarytractinfections.html",
    updatedYear: "2024",
  },
  {
    id: "nephrology",
    topic: "Kidney Health & Renal Care (Nephrology)",
    department: "Nephrology",
    keywords: ["kidney", "renal", "creatinine", "dialysis", "proteinuria", "ckd", "swelling"],
    summary:
      "Nephrology specializes in kidney function, chronic kidney disease (CKD), acute kidney injury, proteinuria, and electrolyte balance.",
    symptoms: "Swelling in feet/ankles/around eyes, foamy urine, fatigue, or changes in urination.",
    causes: "Long-standing diabetes, uncontrolled hypertension, infections, or autoimmune kidney conditions.",
    precautions: "Control blood sugar and blood pressure, stay hydrated, and avoid unprescribed painkillers (NSAIDs).",
    investigations: "Serum Creatinine, eGFR, Urine Albumin-to-Creatinine Ratio.",
    whenToSeeDoctor: "Consult Nephrology for elevated creatinine, persistent leg/facial swelling, or protein in urine.",
    emergencySigns: "Severe shortness of breath from fluid overload, confusion, or no urine output.",
    sourceName: "Centers for Disease Control and Prevention (CDC)",
    sourceUrl: "https://www.cdc.gov/kidney-disease/about/index.html",
    updatedYear: "2024",
  },
  {
    id: "general-surgery",
    topic: "Surgical Conditions & Hernia/Appendicitis (General Surgery)",
    department: "General Surgery",
    keywords: ["surgery", "appendicitis", "hernia", "gallbladder", "gallstone", "wound", "abscess", "lump"],
    summary:
      "General Surgery evaluates and treats conditions requiring surgical care, including appendicitis, hernias, gallbladder disease, and wound management.",
    symptoms: "Localized right lower abdominal pain, visible bulge/swelling (hernia), or infected wounds.",
    causes: "Organ inflammation, abdominal wall weakness, gallstones, or soft-tissue infections.",
    precautions: "Seek early evaluation for persistent localized abdominal pain or growing hernias; keep wounds clean.",
    whenToSeeDoctor: "Consult General Surgery for hernias, gallstones, or non-healing surgical wounds.",
    emergencySigns: "Sudden severe right lower abdominal pain with fever/vomiting, or a painful, irreducible hernia.",
    sourceName: "MedlinePlus (NIH)",
    sourceUrl: "https://medlineplus.gov/appendicitis.html",
    updatedYear: "2024",
  },
];

const EMERGENCY_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(chest pain|chest pressure|crushing chest|heart attack)\b/i, label: "Chest pain or pressure" },
  { pattern: /\b(difficulty breathing|severe breathing|can't breathe|cannot breathe|shortness of breath|gasping)\b/i, label: "Severe breathing difficulty" },
  { pattern: /\b(facial drooping|face drooping|one[- ]sided weakness|weakness on one side|slurred speech|difficulty speaking|stroke)\b/i, label: "Possible stroke symptoms" },
  { pattern: /\b(unconscious|loss of consciousness|passed out|unresponsive|fainted)\b/i, label: "Loss of consciousness" },
  { pattern: /\b(severe bleeding|uncontrolled bleeding|heavy bleeding|vomiting blood)\b/i, label: "Severe or uncontrolled bleeding" },
  { pattern: /\b(anaphylaxis|severe allergic|throat swelling|tongue swelling)\b/i, label: "Severe allergic reaction" },
  { pattern: /\b(seizure|seizures|convulsion|fits)\b/i, label: "Seizure activity" },
  { pattern: /\b(stiff neck|thunderclap headache)\b/i, label: "Severe sudden headache with neurological signs" },
  { pattern: /\b(suicide|suicidal|kill myself|self[- ]harm|end my life)\b/i, label: "Mental health crisis / self-harm risk" },
];

export function detectEmergencyRedFlags(text: string): { isEmergency: boolean; matchedFlags: string[] } {
  const matchedFlags: string[] = [];
  for (const { pattern, label } of EMERGENCY_PATTERNS) {
    if (pattern.test(text)) {
      matchedFlags.push(label);
    }
  }
  return { isEmergency: matchedFlags.length > 0, matchedFlags };
}

export function recommendDepartment(
  text: string,
  ageGroup?: string
): { primaryDepartment: string; secondaryDepartments: string[]; reason: string } {
  const q = text.toLowerCase();

  if (ageGroup === "Child (0–12)" || /\b(child|baby|infant|toddler|pediatric)\b/.test(q)) {
    return {
      primaryDepartment: "Pediatrics",
      secondaryDepartments: ["General Medicine"],
      reason: "Pediatric specialist care is recommended for infants and children.",
    };
  }

  if (/\b(pregnancy|pregnant)\b/.test(q) || /pregnancy.*:\s*(yes|not sure)/i.test(q)) {
    return {
      primaryDepartment: "Gynecology",
      secondaryDepartments: ["General Medicine", "Gastroenterology"],
      reason: "Obstetrics & Gynaecology is suggested for pregnancy-related assessment alongside General Medicine.",
    };
  }

  if (/\bvomit(ing)?\b/.test(q) && !/\b(diarrh(o)?ea|acidity|reflux|ulcer|liver|gallbladder)\b/.test(q)) {
    return {
      primaryDepartment: "General Medicine",
      secondaryDepartments: ["Gastroenterology"],
      reason: "General Medicine is recommended for initial assessment of vomiting and hydration.",
    };
  }

  const rules: { dept: string; secondary: string[]; keywords: string[]; reason: string }[] = [
    { dept: "Cardiology", secondary: ["General Medicine"], keywords: ["heart", "palpitation", "bp", "blood pressure", "angina", "chest discomfort"], reason: "Cardiac or blood pressure symptoms should be evaluated by Cardiology." },
    { dept: "Neurology", secondary: ["General Medicine"], keywords: ["migraine", "headache", "dizzy", "dizziness", "nerve", "numbness", "epilepsy", "tremor"], reason: "Headache, dizziness, or nerve symptoms align with Neurology." },
    { dept: "Pulmonology", secondary: ["General Medicine"], keywords: ["asthma", "wheezing", "inhaler", "cough", "lung", "bronchitis", "pneumonia", "breath"], reason: "Respiratory and lung symptoms are best evaluated by Pulmonology." },
    { dept: "Gastroenterology", secondary: ["General Surgery", "General Medicine"], keywords: ["stomach", "abdomen", "abdominal", "acidity", "reflux", "gastritis", "ulcer", "liver", "constipation", "diarrhea", "vomiting"], reason: "Digestive and abdominal symptoms align with Gastroenterology." },
    { dept: "Dermatology", secondary: ["General Medicine"], keywords: ["skin", "rash", "acne", "itch", "eczema", "psoriasis", "hair loss", "allergy"], reason: "Skin, hair, and allergic rash symptoms are treated by Dermatology." },
    { dept: "Orthopedics", secondary: ["General Medicine"], keywords: ["bone", "joint", "back pain", "neck pain", "knee", "fracture", "arthritis", "sprain", "spine"], reason: "Bone, joint, and spine symptoms are evaluated by Orthopedics." },
    { dept: "Gynecology", secondary: ["Endocrinology"], keywords: ["period", "menstrual", "pcos", "pcod", "pregnancy", "pelvic", "fibroid", "menopause"], reason: "Menstrual and women's reproductive health concerns belong to Gynecology." },
    { dept: "ENT", secondary: ["General Medicine"], keywords: ["ear", "nose", "throat", "sinus", "tonsil", "sore throat", "hearing", "vertigo", "tinnitus"], reason: "Ear, nose, throat, and sinus symptoms are treated by ENT." },
    { dept: "Ophthalmology", secondary: ["General Medicine"], keywords: ["eye", "vision", "blurred", "cataract", "glaucoma", "red eye"], reason: "Eye and vision symptoms should be assessed by Ophthalmology." },
    { dept: "Psychiatry", secondary: ["General Medicine"], keywords: ["anxiety", "depression", "stress", "panic", "sleep", "insomnia", "mood"], reason: "Mental health, anxiety, and sleep concerns are supported by Psychiatry." },
    { dept: "Dentistry", secondary: ["ENT"], keywords: ["tooth", "teeth", "toothache", "gum", "dental", "cavity", "jaw"], reason: "Tooth, gum, and oral concerns are treated by Dentistry." },
    { dept: "Urology", secondary: ["Nephrology"], keywords: ["urine", "urinary", "uti", "kidney stone", "prostate", "bladder"], reason: "Urinary tract and stone symptoms align with Urology." },
    { dept: "Nephrology", secondary: ["Urology", "General Medicine"], keywords: ["kidney", "renal", "creatinine", "dialysis", "proteinuria"], reason: "Kidney function and renal concerns are managed by Nephrology." },
    { dept: "Endocrinology", secondary: ["General Medicine"], keywords: ["diabetes", "thyroid", "hormone", "insulin", "hba1c", "sugar"], reason: "Diabetes, thyroid, and hormonal conditions are managed by Endocrinology." },
    { dept: "Oncology", secondary: ["General Surgery", "General Medicine"], keywords: ["cancer", "tumor", "oncology", "biopsy", "chemotherapy"], reason: "Cancer screening and tumor evaluation are handled by Oncology." },
    { dept: "General Surgery", secondary: ["Gastroenterology"], keywords: ["appendicitis", "hernia", "gallbladder", "gallstone", "abscess", "surgery"], reason: "Surgical conditions such as hernias or appendicitis require General Surgery." },
  ];

  for (const r of rules) {
    if (r.keywords.some((kw) => q.includes(kw))) {
      return { primaryDepartment: r.dept, secondaryDepartments: r.secondary, reason: r.reason };
    }
  }

  return {
    primaryDepartment: "General Medicine",
    secondaryDepartments: [],
    reason: "General Medicine is recommended for initial evaluation of fever, infections, or general symptoms.",
  };
}

export function retrieveMedicalKnowledge(query: string): MedicalSource[] {
  const q = query.toLowerCase();
  const scored = MEDICAL_KNOWLEDGE_BASE.map((item) => {
    let score = 0;
    if (q.includes(item.topic.toLowerCase())) score += 5;
    if (q.includes(item.department.toLowerCase())) score += 4;
    for (const kw of item.keywords) {
      if (q.includes(kw)) score += 2;
    }
    return { item, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 3).map((x) => x.item);
}

export async function getLiveHospitalContext() {
  try {
    const todayDay = new Date().getDay();
    const [departments, doctors, hospital] = await Promise.all([
      prisma.department.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
      prisma.doctor.findMany({
        include: {
          user: true,
          department: true,
          availabilities: { where: { dayOfWeek: todayDay } },
        },
      }),
      prisma.hospital.findFirst(),
    ]);

    return {
      hospitalName: hospital?.name || "SmartCare Multispecialty Hospital",
      departments: departments.map((d) => `${d.name} (${d.floor}, ${d.wing})`),
      doctors: doctors.map((d) => ({
        name: d.user.name,
        department: d.department.name,
        specialty: d.specialty,
        fee: d.consultationFee,
        room: d.roomNumber,
        availableToday: d.isAvailable && (d.availabilities[0]?.isAvailable ?? false),
      })),
    };
  } catch {
    return null;
  }
}
