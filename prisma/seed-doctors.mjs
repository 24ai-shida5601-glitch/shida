import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEPARTMENTS = [
  { name: "General Medicine", code: "GENM", description: "Primary care, fever, infections, and chronic disease management.", floor: "1st Floor", wing: "Main Wing" },
  { name: "Cardiology", code: "CARD", description: "Heart & vascular care, ECG, and preventive cardiology.", floor: "2nd Floor", wing: "East Wing" },
  { name: "Neurology", code: "NEUR", description: "Brain, nerve, migraine, and neurological disorder care.", floor: "3rd Floor", wing: "Main Wing" },
  { name: "Dermatology", code: "DERM", description: "Skin, hair, nail, and allergy care.", floor: "2nd Floor", wing: "West Wing" },
  { name: "Orthopedics", code: "ORTH", description: "Bone, joint, spine, and sports injury rehabilitation.", floor: "3rd Floor", wing: "East Wing" },
  { name: "Pediatrics", code: "PEDI", description: "Child & adolescent healthcare and vaccinations.", floor: "1st Floor", wing: "West Wing" },
  { name: "Gynecology", code: "GYNE", description: "Women's reproductive health and prenatal care.", floor: "2nd Floor", wing: "North Wing" },
  { name: "ENT", code: "ENT", description: "Ear, nose, and throat specialist care.", floor: "1st Floor", wing: "East Wing" },
  { name: "Ophthalmology", code: "OPHT", description: "Eye care, vision testing, and cataract evaluation.", floor: "2nd Floor", wing: "South Wing" },
  { name: "Endocrinology", code: "ENDO", description: "Diabetes, thyroid, and hormonal disorder management.", floor: "3rd Floor", wing: "West Wing" },
  { name: "Psychiatry", code: "PSYC", description: "Mental health, anxiety, depression, and sleep care.", floor: "4th Floor", wing: "Main Wing" },
  { name: "Gastroenterology", code: "GAST", description: "Digestive, liver, and gastrointestinal care.", floor: "3rd Floor", wing: "North Wing" },
  { name: "Pulmonology", code: "PULM", description: "Lung, asthma, and respiratory care.", floor: "2nd Floor", wing: "North Wing" },
  { name: "Dentistry", code: "DENT", description: "Dental checkups, oral surgery, and preventive dentistry.", floor: "1st Floor", wing: "South Wing" },
  { name: "Urology", code: "UROL", description: "Kidney, urinary tract, and urological care.", floor: "4th Floor", wing: "East Wing" },
  { name: "Oncology", code: "ONCO", description: "Cancer screening, medical oncology, and tumor care.", floor: "4th Floor", wing: "North Wing" },
  { name: "Nephrology", code: "NEPH", description: "Kidney disease, dialysis, and electrolyte disorder care.", floor: "3rd Floor", wing: "South Wing" },
  { name: "General Surgery", code: "SURG", description: "Appendicitis, hernia, gallbladder, and surgical care.", floor: "2nd Floor", wing: "South Wing" },
];

const DOCTORS = [
  // General Medicine (5)
  { email: "priya.sharma@smartcare.health", name: "Dr. Priya Sharma", dept: "General Medicine", specialty: "Consultant Physician", qual: "MBBS, MD (General Medicine)", exp: 10, fee: 500, room: "Room 102", bio: "Experienced general physician specializing in acute infections, fever, and preventive primary care." },
  { email: "rajesh.iyer@smartcare.health", name: "Dr. Rajesh Iyer", dept: "General Medicine", specialty: "Senior Internal Medicine", qual: "MBBS, MD (Internal Medicine)", exp: 16, fee: 650, room: "Room 103", bio: "Focuses on chronic disease management, diabetes, hypertension, and geriatric wellness." },
  { email: "divya.menon@smartcare.health", name: "Dr. Divya Menon", dept: "General Medicine", specialty: "Family Physician", qual: "MBBS, DNB (Family Medicine)", exp: 7, fee: 450, room: "Room 104", bio: "Dedicated to comprehensive family health, vaccinations, and lifestyle medicine." },
  { email: "suresh.nair@smartcare.health", name: "Dr. Suresh Nair", dept: "General Medicine", specialty: "Consultant Physician", qual: "MBBS, MD (General Medicine)", exp: 12, fee: 550, room: "Room 105", bio: "Specializes in infectious diseases, metabolic disorders, and adult immunizations." },
  { email: "anjali.desai@smartcare.health", name: "Dr. Anjali Desai", dept: "General Medicine", specialty: "Internal Medicine Specialist", qual: "MBBS, MD", exp: 9, fee: 500, room: "Room 106", bio: "Provides holistic primary care and preventive health screenings for adults." },

  // Cardiology (5)
  { email: "doctor@smartcare.health", name: "Dr. Arjun Menon", dept: "Cardiology", specialty: "Interventional Cardiologist", qual: "MD, DM (Cardiology)", exp: 14, fee: 800, room: "Room 204", bio: "Renowned interventional cardiologist specializing in coronary angioplasty and heart failure care." },
  { email: "kavitha.rao@smartcare.health", name: "Dr. Kavitha Rao", dept: "Cardiology", specialty: "Clinical Cardiologist", qual: "MBBS, MD, DM (Cardiology)", exp: 11, fee: 750, room: "Room 205", bio: "Expert in echocardiography, hypertension management, and preventive cardiology." },
  { email: "harish.verma@smartcare.health", name: "Dr. Harish Verma", dept: "Cardiology", specialty: "Cardiac Electrophysiologist", qual: "MD, DM (Cardiology)", exp: 15, fee: 900, room: "Room 206", bio: "Specializes in heart rhythm disorders, pacemakers, and arrhythmia ablation." },
  { email: "megha.kulkarni@smartcare.health", name: "Dr. Megha Kulkarni", dept: "Cardiology", specialty: "Preventive Cardiologist", qual: "MBBS, DNB (Cardiology)", exp: 8, fee: 700, room: "Room 207", bio: "Focuses on lipid management, cardiac rehabilitation, and women's heart health." },
  { email: "nikhil.bose@smartcare.health", name: "Dr. Nikhil Bose", dept: "Cardiology", specialty: "Non-Invasive Cardiologist", qual: "MD, DM (Cardiology)", exp: 10, fee: 750, room: "Room 208", bio: "Experienced in stress testing, cardiac CT interpretation, and valvular heart disease." },

  // Neurology (5)
  { email: "ananya.rao@smartcare.health", name: "Dr. Ananya Rao", dept: "Neurology", specialty: "Neurologist", qual: "MD, DM (Neurology)", exp: 12, fee: 900, room: "Room 305", bio: "Specializes in migraine, epilepsy, and stroke rehabilitation." },
  { email: "prakash.shetty@smartcare.health", name: "Dr. Prakash Shetty", dept: "Neurology", specialty: "Senior Neurologist", qual: "MBBS, MD, DM (Neurology)", exp: 18, fee: 1000, room: "Room 306", bio: "Expert in movement disorders, Parkinson's disease, and neuromuscular conditions." },
  { email: "shweta.agarwal@smartcare.health", name: "Dr. Shweta Agarwal", dept: "Neurology", specialty: "Stroke & Neurocritical Care", qual: "MD, DM (Neurology)", exp: 9, fee: 850, room: "Room 307", bio: "Focuses on acute stroke management, neuropathy, and headache disorders." },
  { email: "karthik.rajan@smartcare.health", name: "Dr. Karthik Rajan", dept: "Neurology", specialty: "Epilepsy Specialist", qual: "MBBS, DNB (Neurology)", exp: 11, fee: 800, room: "Room 308", bio: "Dedicated to EEG diagnostics, seizure control, and cognitive neurology." },
  { email: "nandini.joshi@smartcare.health", name: "Dr. Nandini Joshi", dept: "Neurology", specialty: "Pediatric & Adult Neurologist", qual: "MD, DM (Neurology)", exp: 7, fee: 750, room: "Room 309", bio: "Treats sleep disorders, chronic migraines, and peripheral nerve conditions." },

  // Dermatology (5)
  { email: "rahul.verma@smartcare.health", name: "Dr. Rahul Verma", dept: "Dermatology", specialty: "Dermatologist", qual: "MBBS, MD (Dermatology)", exp: 8, fee: 600, room: "Room 210", bio: "Specializes in clinical dermatology, acne, eczema, and skin allergies." },
  { email: "pooja.hegde@smartcare.health", name: "Dr. Pooja Hegde", dept: "Dermatology", specialty: "Cosmetic Dermatologist", qual: "MBBS, MD, DDVL", exp: 10, fee: 700, room: "Room 211", bio: "Expert in pigmentation disorders, laser treatments, and hair restoration." },
  { email: "amit.kapoor@smartcare.health", name: "Dr. Amit Kapoor", dept: "Dermatology", specialty: "Senior Dermatologist", qual: "MBBS, MD (DVL)", exp: 14, fee: 750, room: "Room 212", bio: "Focuses on psoriasis, autoimmune skin conditions, and dermatologic surgery." },
  { email: "ritu.sharma@smartcare.health", name: "Dr. Ritu Sharma", dept: "Dermatology", specialty: "Pediatric Dermatologist", qual: "MBBS, MD (Dermatology)", exp: 6, fee: 550, room: "Room 213", bio: "Treats childhood rashes, atopic dermatitis, and fungal infections." },
  { email: "varun.malhotra@smartcare.health", name: "Dr. Varun Malhotra", dept: "Dermatology", specialty: "Trichologist & Dermatologist", qual: "MBBS, DNB (Dermatology)", exp: 9, fee: 650, room: "Room 214", bio: "Specializes in scalp disorders, alopecia, and nail diseases." },

  // Orthopedics (5)
  { email: "meera.nair.ortho@smartcare.health", name: "Dr. Meera Nair", dept: "Orthopedics", specialty: "Orthopedic Surgeon", qual: "MBBS, MS (Ortho)", exp: 11, fee: 750, room: "Room 308", bio: "Specializes in joint replacement, fracture care, and sports injuries." },
  { email: "ramesh.gowda@smartcare.health", name: "Dr. Ramesh Gowda", dept: "Orthopedics", specialty: "Spine & Trauma Surgeon", qual: "MBBS, MS (Ortho), MCh", exp: 17, fee: 900, room: "Room 310", bio: "Expert in minimally invasive spine surgery and complex trauma." },
  { email: "siddharth.roy@smartcare.health", name: "Dr. Siddharth Roy", dept: "Orthopedics", specialty: "Sports Medicine Specialist", qual: "MBBS, DNB (Ortho)", exp: 8, fee: 650, room: "Room 311", bio: "Focuses on arthroscopy, ACL reconstruction, and athletic rehabilitation." },
  { email: "deepak.chawla@smartcare.health", name: "Dr. Deepak Chawla", dept: "Orthopedics", specialty: "Joint Replacement Surgeon", qual: "MBBS, MS (Ortho)", exp: 13, fee: 800, room: "Room 312", bio: "Experienced in knee and hip arthroplasty and arthritis management." },
  { email: "anuja.patil@smartcare.health", name: "Dr. Anuja Patil", dept: "Orthopedics", specialty: "Pediatric Orthopedist", qual: "MBBS, MS (Ortho)", exp: 7, fee: 600, room: "Room 313", bio: "Treats congenital limb conditions, scoliosis, and pediatric fractures." },

  // Pediatrics (5)
  { email: "kavya.reddy@smartcare.health", name: "Dr. Kavya Reddy", dept: "Pediatrics", specialty: "Pediatrician", qual: "MBBS, MD (Pediatrics)", exp: 9, fee: 600, room: "Room 108", bio: "Dedicated to child wellness, developmental milestones, and immunizations." },
  { email: "arvind.krishnan@smartcare.health", name: "Dr. Arvind Krishnan", dept: "Pediatrics", specialty: "Neonatologist", qual: "MBBS, MD, DM (Neonatology)", exp: 14, fee: 750, room: "Room 109", bio: "Specializes in newborn care, premature infants, and pediatric nutrition." },
  { email: "swati.mishra@smartcare.health", name: "Dr. Swati Mishra", dept: "Pediatrics", specialty: "Pediatric Pulmonologist", qual: "MBBS, MD (Pediatrics)", exp: 10, fee: 650, room: "Room 110", bio: "Expert in childhood asthma, allergies, and respiratory infections." },
  { email: "manoj.tiwari@smartcare.health", name: "Dr. Manoj Tiwari", dept: "Pediatrics", specialty: "Consultant Pediatrician", qual: "MBBS, DCH, DNB", exp: 11, fee: 550, room: "Room 111", bio: "Provides comprehensive care for infants, children, and adolescents." },
  { email: "rekha.pillai@smartcare.health", name: "Dr. Rekha Pillai", dept: "Pediatrics", specialty: "Adolescent Health Specialist", qual: "MBBS, MD (Pediatrics)", exp: 8, fee: 600, room: "Room 113", bio: "Focuses on teen nutrition, growth tracking, and preventive pediatrics." },

  // Gynecology (5)
  { email: "sneha.iyer@smartcare.health", name: "Dr. Sneha Iyer", dept: "Gynecology", specialty: "Gynecologist & Obstetrician", qual: "MBBS, MS (OBG)", exp: 13, fee: 700, room: "Room 215", bio: "Specializes in high-risk obstetrics, prenatal care, and laparoscopic surgery." },
  { email: "radhika.sen@smartcare.health", name: "Dr. Radhika Sen", dept: "Gynecology", specialty: "Fertility & OBG Specialist", qual: "MBBS, MD (OBG)", exp: 15, fee: 850, room: "Room 216", bio: "Expert in PCOS management, reproductive endocrinology, and maternity care." },
  { email: "geeta.bhat@smartcare.health", name: "Dr. Geeta Bhat", dept: "Gynecology", specialty: "Senior Gynecologist", qual: "MBBS, MS (OBG)", exp: 19, fee: 800, room: "Room 217", bio: "Provides menopause care, fibroid treatment, and minimally invasive procedures." },
  { email: "preeti.singh@smartcare.health", name: "Dr. Preeti Singh", dept: "Gynecology", specialty: "Obstetrician", qual: "MBBS, DGO, DNB", exp: 9, fee: 650, room: "Room 218", bio: "Focused on normal deliveries, antenatal screening, and postpartum wellness." },
  { email: "madhuri.kulkarni@smartcare.health", name: "Dr. Madhuri Kulkarni", dept: "Gynecology", specialty: "Gynecologic Surgeon", qual: "MBBS, MS (OBG)", exp: 11, fee: 750, room: "Room 219", bio: "Specializes in endometriosis, hysteroscopy, and women's preventive health." },

  // ENT (5)
  { email: "vikram.patel@smartcare.health", name: "Dr. Vikram Patel", dept: "ENT", specialty: "ENT Specialist", qual: "MBBS, MS (ENT)", exp: 10, fee: 550, room: "Room 112", bio: "Specializes in sinusitis, hearing loss, and endoscopic ear & nose procedures." },
  { email: "sunita.rao@smartcare.health", name: "Dr. Sunita Rao", dept: "ENT", specialty: "Otologist & Neurotologist", qual: "MBBS, MS (ENT)", exp: 14, fee: 650, room: "Room 114", bio: "Expert in vertigo, tinnitus, and cochlear implant evaluations." },
  { email: "gautam.das@smartcare.health", name: "Dr. Gautam Das", dept: "ENT", specialty: "Head & Neck Surgeon", qual: "MBBS, MS, DNB (ENT)", exp: 12, fee: 700, room: "Room 115", bio: "Focuses on thyroid surgery, voice disorders, and tonsillectomy." },
  { email: "lavanya.reddy@smartcare.health", name: "Dr. Lavanya Reddy", dept: "ENT", specialty: "Pediatric ENT Specialist", qual: "MBBS, MS (ENT)", exp: 7, fee: 500, room: "Room 116", bio: "Treats childhood ear infections, adenoids, and speech-related ENT issues." },
  { email: "harsh.vardhan@smartcare.health", name: "Dr. Harsh Vardhan", dept: "ENT", specialty: "Rhinologist", qual: "MBBS, MS (ENT)", exp: 9, fee: 600, room: "Room 117", bio: "Specializes in nasal allergies, sleep apnea, and septoplasty." },

  // Ophthalmology (4)
  { email: "neha.kapoor@smartcare.health", name: "Dr. Neha Kapoor", dept: "Ophthalmology", specialty: "Ophthalmologist", qual: "MBBS, MS (Ophthalmology)", exp: 9, fee: 600, room: "Room 220", bio: "Specializes in cataract surgery, refractive errors, and comprehensive eye exams." },
  { email: "raghav.sharma@smartcare.health", name: "Dr. Raghav Sharma", dept: "Ophthalmology", specialty: "Retina Specialist", qual: "MBBS, MS, FVR", exp: 13, fee: 750, room: "Room 221", bio: "Expert in diabetic retinopathy, macular degeneration, and vitreoretinal care." },
  { email: "shilpa.nair@smartcare.health", name: "Dr. Shilpa Nair", dept: "Ophthalmology", specialty: "Glaucoma Specialist", qual: "MBBS, DNB (Ophth)", exp: 10, fee: 650, room: "Room 222", bio: "Focuses on intraocular pressure management and optic nerve preservation." },
  { email: "tarun.mehta@smartcare.health", name: "Dr. Tarun Mehta", dept: "Ophthalmology", specialty: "Cornea & LASIK Surgeon", qual: "MBBS, MS (Ophth)", exp: 11, fee: 700, room: "Room 223", bio: "Performs bladeless LASIK, dry eye therapy, and corneal transplants." },

  // Endocrinology (4)
  { email: "sanjay.kumar@smartcare.health", name: "Dr. Sanjay Kumar", dept: "Endocrinology", specialty: "Endocrinologist", qual: "MD, DM (Endocrinology)", exp: 12, fee: 850, room: "Room 312", bio: "Specializes in diabetes, thyroid disorders, and metabolic bone disease." },
  { email: "vandana.joshi@smartcare.health", name: "Dr. Vandana Joshi", dept: "Endocrinology", specialty: "Diabetologist", qual: "MBBS, MD, DM (Endo)", exp: 10, fee: 750, room: "Room 314", bio: "Expert in insulin pump therapy, gestational diabetes, and obesity care." },
  { email: "kunal.deshmukh@smartcare.health", name: "Dr. Kunal Deshmukh", dept: "Endocrinology", specialty: "Hormone Specialist", qual: "MD, DNB (Endocrinology)", exp: 8, fee: 700, room: "Room 315", bio: "Treats adrenal, pituitary, and parathyroid hormonal imbalances." },
  { email: "pallavi.menon@smartcare.health", name: "Dr. Pallavi Menon", dept: "Endocrinology", specialty: "Pediatric Endocrinologist", qual: "MD, DM (Endocrinology)", exp: 9, fee: 800, room: "Room 316", bio: "Focuses on growth disorders, juvenile diabetes, and thyroid health." },

  // Psychiatry (4)
  { email: "rohan.das@smartcare.health", name: "Dr. Rohan Das", dept: "Psychiatry", specialty: "Psychiatrist", qual: "MBBS, MD (Psychiatry)", exp: 8, fee: 700, room: "Room 402", bio: "Specializes in anxiety, depression, stress management, and sleep disorders." },
  { email: "simran.kaur@smartcare.health", name: "Dr. Simran Kaur", dept: "Psychiatry", specialty: "Clinical Psychiatrist", qual: "MBBS, MD (Psychiatry)", exp: 12, fee: 800, room: "Room 403", bio: "Expert in cognitive behavioral therapy, mood disorders, and trauma care." },
  { email: "vivek.anand@smartcare.health", name: "Dr. Vivek Anand", dept: "Psychiatry", specialty: "Neuropsychiatrist", qual: "MBBS, DPM, DNB", exp: 15, fee: 850, room: "Room 404", bio: "Focuses on OCD, bipolar disorder, and geriatric mental health." },
  { email: "tanya.bhatia@smartcare.health", name: "Dr. Tanya Bhatia", dept: "Psychiatry", specialty: "Child & Adolescent Psychiatrist", qual: "MBBS, MD (Psychiatry)", exp: 7, fee: 700, room: "Room 405", bio: "Supports ADHD, adolescent anxiety, and behavioral wellness." },

  // Gastroenterology (4)
  { email: "aditi.shah@smartcare.health", name: "Dr. Aditi Shah", dept: "Gastroenterology", specialty: "Gastroenterologist", qual: "MD, DM (Gastro)", exp: 11, fee: 800, room: "Room 318", bio: "Specializes in acid reflux, IBS, liver disease, and endoscopy." },
  { email: "ashish.bansal@smartcare.health", name: "Dr. Ashish Bansal", dept: "Gastroenterology", specialty: "Hepatologist", qual: "MBBS, MD, DM (Gastro)", exp: 14, fee: 900, room: "Room 319", bio: "Expert in fatty liver, viral hepatitis, and cirrhosis management." },
  { email: "neeraj.chopra@smartcare.health", name: "Dr. Neeraj Chopra", dept: "Gastroenterology", specialty: "Interventional Gastroenterologist", qual: "MD, DM (Gastro)", exp: 10, fee: 850, room: "Room 320", bio: "Performs ERCP, colonoscopy, and gastrointestinal polyp removal." },
  { email: "monica.verma@smartcare.health", name: "Dr. Monica Verma", dept: "Gastroenterology", specialty: "Digestive Health Specialist", qual: "MBBS, DNB (Gastro)", exp: 8, fee: 750, room: "Room 321", bio: "Focuses on celiac disease, ulcers, and nutritional gastroenterology." },

  // Pulmonology (4)
  { email: "kiran.joshi@smartcare.health", name: "Dr. Kiran Joshi", dept: "Pulmonology", specialty: "Pulmonologist", qual: "MBBS, MD (Pulmonary)", exp: 10, fee: 700, room: "Room 224", bio: "Specializes in asthma, COPD, and chronic respiratory infections." },
  { email: "sandeep.kulkarni@smartcare.health", name: "Dr. Sandeep Kulkarni", dept: "Pulmonology", specialty: "Sleep & Critical Care", qual: "MBBS, MD, DM (Pulmonary)", exp: 13, fee: 800, room: "Room 225", bio: "Expert in sleep apnea, bronchoscopy, and interstitial lung disease." },
  { email: "asha.menon@smartcare.health", name: "Dr. Asha Menon", dept: "Pulmonology", specialty: "Allergy & Asthma Specialist", qual: "MBBS, DTCD, DNB", exp: 9, fee: 650, room: "Room 226", bio: "Focuses on allergic bronchitis, pulmonary function testing, and TB care." },
  { email: "devendra.singh@smartcare.health", name: "Dr. Devendra Singh", dept: "Pulmonology", specialty: "Chest Physician", qual: "MBBS, MD (Respiratory)", exp: 11, fee: 700, room: "Room 227", bio: "Treats pneumonia, pleural effusion, and smoking cessation." },

  // Dentistry (4)
  { email: "nisha.thomas@smartcare.health", name: "Dr. Nisha Thomas", dept: "Dentistry", specialty: "Dental Surgeon", qual: "BDS, MDS", exp: 7, fee: 450, room: "Room 118", bio: "Specializes in painless root canals, fillings, and preventive dental care." },
  { email: "rohit.sharma.dent@smartcare.health", name: "Dr. Rohit Sharma", dept: "Dentistry", specialty: "Orthodontist", qual: "BDS, MDS (Orthodontics)", exp: 10, fee: 600, room: "Room 119", bio: "Expert in braces, clear aligners, and bite correction." },
  { email: "bhavna.patel@smartcare.health", name: "Dr. Bhavna Patel", dept: "Dentistry", specialty: "Periodontist & Implantologist", qual: "BDS, MDS", exp: 12, fee: 650, room: "Room 120", bio: "Focuses on dental implants, gum care, and oral surgery." },
  { email: "akash.gupta@smartcare.health", name: "Dr. Akash Gupta", dept: "Dentistry", specialty: "Prosthodontist", qual: "BDS, MDS", exp: 8, fee: 500, room: "Room 121", bio: "Specializes in crowns, bridges, veneers, and smile design." },

  // Urology (4)
  { email: "aman.gupta@smartcare.health", name: "Dr. Aman Gupta", dept: "Urology", specialty: "Urologist", qual: "MS, MCh (Urology)", exp: 12, fee: 850, room: "Room 408", bio: "Specializes in kidney stones, prostate health, and minimally invasive urology." },
  { email: "vishal.rao@smartcare.health", name: "Dr. Vishal Rao", dept: "Urology", specialty: "Uro-Oncologist", qual: "MS, MCh (Urology)", exp: 15, fee: 950, room: "Room 409", bio: "Expert in robotic urology, bladder care, and reconstructive surgery." },
  { email: "kiran.desai@smartcare.health", name: "Dr. Kiran Desai", dept: "Urology", specialty: "Andrologist & Urologist", qual: "MS, DNB (Urology)", exp: 9, fee: 800, room: "Room 410", bio: "Focuses on male infertility, UTI management, and endoscopic procedures." },
  { email: "mahesh.babu@smartcare.health", name: "Dr. Mahesh Babu", dept: "Urology", specialty: "Pediatric Urologist", qual: "MS, MCh (Urology)", exp: 11, fee: 850, room: "Room 411", bio: "Treats congenital urinary conditions and pediatric kidney stones." },

  // Oncology (4)
  { email: "vidya.raman@smartcare.health", name: "Dr. Vidya Raman", dept: "Oncology", specialty: "Medical Oncologist", qual: "MD, DM (Medical Oncology)", exp: 14, fee: 1000, room: "Room 412", bio: "Specializes in breast, lung, and colorectal cancer screening and targeted therapy." },
  { email: "sanjeev.kapoor@smartcare.health", name: "Dr. Sanjeev Kapoor", dept: "Oncology", specialty: "Surgical Oncologist", qual: "MS, MCh (Surgical Oncology)", exp: 16, fee: 1100, room: "Room 413", bio: "Expert in tumor resection, cancer staging, and multidisciplinary oncology care." },
  { email: "rekha.menon@smartcare.health", name: "Dr. Rekha Menon", dept: "Oncology", specialty: "Radiation Oncologist", qual: "MBBS, MD (Radiotherapy)", exp: 11, fee: 900, room: "Room 414", bio: "Focuses on precision radiation therapy and palliative oncology support." },
  { email: "arjun.deshmukh@smartcare.health", name: "Dr. Arjun Deshmukh", dept: "Oncology", specialty: "Hemato-Oncologist", qual: "MD, DM (Clinical Hematology)", exp: 10, fee: 950, room: "Room 415", bio: "Treats blood cancers, lymphoma, and bone marrow disorders." },

  // Nephrology (4)
  { email: "sudha.krishnan@smartcare.health", name: "Dr. Sudha Krishnan", dept: "Nephrology", specialty: "Nephrologist", qual: "MD, DM (Nephrology)", exp: 13, fee: 850, room: "Room 322", bio: "Specializes in chronic kidney disease, dialysis, and renal hypertension." },
  { email: "pradeep.nair@smartcare.health", name: "Dr. Pradeep Nair", dept: "Nephrology", specialty: "Senior Nephrologist", qual: "MBBS, MD, DM (Nephrology)", exp: 17, fee: 950, room: "Room 323", bio: "Expert in acute kidney injury, proteinuria, and kidney transplant follow-up." },
  { email: "anita.verma@smartcare.health", name: "Dr. Anita Verma", dept: "Nephrology", specialty: "Renal Specialist", qual: "MD, DNB (Nephrology)", exp: 9, fee: 750, room: "Room 324", bio: "Focuses on electrolyte disorders, diabetic nephropathy, and fluid balance." },
  { email: "raghunath.rao@smartcare.health", name: "Dr. Raghunath Rao", dept: "Nephrology", specialty: "Dialysis & Transplant Physician", qual: "MD, DM (Nephrology)", exp: 12, fee: 850, room: "Room 325", bio: "Provides comprehensive care for glomerular diseases and hemodialysis." },

  // General Surgery (4)
  { email: "vikas.sharma@smartcare.health", name: "Dr. Vikas Sharma", dept: "General Surgery", specialty: "General & Laparoscopic Surgeon", qual: "MBBS, MS (General Surgery)", exp: 15, fee: 750, room: "Room 228", bio: "Specializes in appendicitis, hernia repair, and minimally invasive gallbladder surgery." },
  { email: "meenal.joshi@smartcare.health", name: "Dr. Meenal Joshi", dept: "General Surgery", specialty: "Consultant Surgeon", qual: "MBBS, MS, FMAS", exp: 11, fee: 700, room: "Room 229", bio: "Expert in wound management, abscess drainage, and abdominal surgeries." },
  { email: "rajendra.patil@smartcare.health", name: "Dr. Rajendra Patil", dept: "General Surgery", specialty: "Senior General Surgeon", qual: "MBBS, MS (Surgery)", exp: 18, fee: 850, room: "Room 230", bio: "Focuses on gastrointestinal surgery, thyroidectomy, and postoperative care." },
  { email: "kiran.bhat@smartcare.health", name: "Dr. Kiran Bhat", dept: "General Surgery", specialty: "Laparoscopic Surgeon", qual: "MBBS, DNB (General Surgery)", exp: 9, fee: 650, room: "Room 231", bio: "Performs laparoscopic cholecystectomy, hernia repair, and emergency surgical evaluations." },
];

async function main() {
  const passwordHash = await bcrypt.hash("SmartCare@2026", 10);
  const deptMap = {};

  for (const d of DEPARTMENTS) {
    const dept = await prisma.department.upsert({
      where: { code: d.code },
      update: { name: d.name, isActive: true },
      create: { ...d, isActive: true },
    });
    deptMap[d.name] = dept.id;
  }

  for (const doc of DOCTORS) {
    const user = await prisma.user.upsert({
      where: { email: doc.email },
      update: { name: doc.name },
      create: {
        email: doc.email,
        passwordHash,
        name: doc.name,
        role: "DOCTOR",
        doctor: {
          create: {
            departmentId: deptMap[doc.dept],
            specialty: doc.specialty,
            qualification: doc.qual,
            experienceYears: doc.exp,
            consultationFee: doc.fee,
            consultationMins: 20,
            roomNumber: doc.room,
            bio: doc.bio,
            isAvailable: true,
          },
        },
      },
      include: { doctor: true },
    });

    if (user.doctor) {
      for (let day = 1; day <= 6; day++) {
        await prisma.doctorAvailability.upsert({
          where: { doctorId_dayOfWeek: { doctorId: user.doctor.id, dayOfWeek: day } },
          update: { isAvailable: true },
          create: {
            doctorId: user.doctor.id,
            dayOfWeek: day,
            startTime: "09:00",
            endTime: "17:00",
            isAvailable: true,
          },
        });
      }
    }
  }

  console.log(`Seeded ${DEPARTMENTS.length} departments & ${DOCTORS.length} doctors successfully!`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
