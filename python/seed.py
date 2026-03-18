"""
Seed script — populates VetClinic Pro with realistic, fully-linked mock data.
Run:  cd python && python3 seed.py

Every visit includes: Pet, Client/Owner, Vet, Diagnosis, Visit Type, Date.
Vaccinations, prescriptions, and medical reports have proper FK relationships.
Generates 50-100+ records per entity. Skips if data already exists.
"""

import random
from datetime import date, datetime, timedelta
from sqlmodel import Session, select
from db.database import engine, create_db_and_tables
from models import (
    Client, Pet, WeightRecord, VisitRecord, Vaccination, Deworming,
    Prescription, PrescriptionItem, Medicine, MedicineBatch, StockAdjustment,
    Product, ProductBatch, Supplier, MedicinePurchase, MedicinePurchaseItem,
    ProductPurchase, ProductPurchaseItem, Invoice, InvoiceItem, Payment,
    InsuranceClaim, Settings,
)

random.seed(42)

TODAY = date.today()
YEAR_AGO = TODAY - timedelta(days=365)

# ── helpers ───────────────────────────────────────────────────────────────────

def rand_date(start: date, end: date) -> date:
    delta = (end - start).days
    return start + timedelta(days=random.randint(0, max(delta, 1)))

def rand_past(days_back: int = 365) -> date:
    return TODAY - timedelta(days=random.randint(0, days_back))

# ── data pools ────────────────────────────────────────────────────────────────

VET_NAMES = [
    "Dr. Sarah Mitchell", "Dr. James Rodriguez", "Dr. Emily Chen",
    "Dr. Michael Thompson", "Dr. Rachel Green", "Dr. David Park",
]

FIRST_NAMES = [
    "James", "Sarah", "Michael", "Emily", "David", "Jessica", "Robert", "Ashley",
    "William", "Amanda", "Richard", "Stephanie", "Joseph", "Nicole", "Thomas",
    "Elizabeth", "Christopher", "Megan", "Daniel", "Lauren", "Matthew", "Rachel",
    "Andrew", "Samantha", "Joshua", "Katherine", "Anthony", "Rebecca", "Mark", "Hannah",
    "Brian", "Olivia", "Kevin", "Sophia", "Jason", "Isabella", "Patrick", "Victoria",
    "George", "Natalie",
]
LAST_NAMES = [
    "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
    "Rodriguez", "Martinez", "Anderson", "Taylor", "Thomas", "Jackson", "White",
    "Harris", "Martin", "Thompson", "Robinson", "Clark", "Lewis", "Walker",
    "Hall", "Allen", "Young", "King", "Wright", "Lopez", "Scott", "Green",
    "Adams", "Baker", "Nelson", "Hill", "Ramirez", "Campbell", "Mitchell", "Roberts",
    "Carter", "Phillips",
]
STREETS = [
    "123 Oak Lane", "456 Maple Drive", "789 Cedar Street", "321 Elm Avenue",
    "654 Pine Road", "987 Birch Court", "147 Willow Way", "258 Spruce Blvd",
    "369 Ash Circle", "741 Poplar Trail", "852 Walnut Place", "963 Cherry Ln",
    "111 Magnolia Dr", "222 Dogwood St", "333 Cypress Ave", "444 Juniper Rd",
]
CITIES = ["Springfield", "Riverdale", "Greenwood", "Lakeside", "Hillcrest", "Fairview", "Brookhaven", "Maplewood"]

DOG_BREEDS = [
    "Labrador Retriever", "German Shepherd", "Golden Retriever", "French Bulldog",
    "Bulldog", "Poodle", "Beagle", "Rottweiler", "Dachshund", "Siberian Husky",
    "Boxer", "Shih Tzu", "Doberman", "Great Dane", "Cocker Spaniel",
    "Border Collie", "Australian Shepherd", "Cavalier King Charles", "Corgi", "Maltese",
]
CAT_BREEDS = [
    "Persian", "Maine Coon", "Siamese", "Ragdoll", "Bengal", "Abyssinian",
    "British Shorthair", "Scottish Fold", "Sphynx", "Russian Blue",
    "Burmese", "Norwegian Forest", "Exotic Shorthair", "Devon Rex",
]
BIRD_BREEDS = ["Parakeet", "Cockatiel", "Lovebird", "African Grey", "Canary", "Macaw", "Finch"]
RABBIT_BREEDS = ["Holland Lop", "Mini Rex", "Netherland Dwarf", "Flemish Giant", "Lionhead", "Rex"]

PET_NAMES_DOG = [
    "Max", "Buddy", "Charlie", "Rocky", "Cooper", "Bear", "Duke", "Tucker",
    "Jack", "Toby", "Buster", "Rex", "Oscar", "Zeus", "Milo", "Leo",
    "Murphy", "Bailey", "Bentley", "Teddy", "Winston", "Finn", "Cody", "Archie",
]
PET_NAMES_CAT = [
    "Luna", "Bella", "Cleo", "Mia", "Nala", "Simba", "Oliver", "Whiskers",
    "Shadow", "Mittens", "Felix", "Ginger", "Oreo", "Salem", "Smokey", "Tiger",
    "Daisy", "Jasper", "Willow", "Loki", "Maple", "Rosie", "Pearl", "Leo",
]
PET_NAMES_BIRD = ["Tweety", "Rio", "Kiwi", "Sunny", "Sky", "Blue", "Pepper", "Mango", "Coco", "Pearl"]
PET_NAMES_RABBIT = ["Thumper", "Cinnamon", "Snowball", "Clover", "Hazel", "Biscuit", "Cotton", "Peanut"]
COLORS = ["White", "Black", "Brown", "Golden", "Grey", "Orange", "Cream", "Spotted", "Tricolor", "Tabby", "Calico"]

VISIT_TYPES = [
    "checkup", "vaccination", "surgery", "emergency",
    "follow_up", "dental", "grooming", "lab_work",
]

DIAGNOSES = [
    "Ear infection (otitis externa)", "Atopic dermatitis", "Upper respiratory infection",
    "Acute gastritis", "Periodontal disease grade 2", "Urinary tract infection",
    "Osteoarthritis — bilateral hips", "Obesity — BCS 8/9",
    "Bacterial conjunctivitis", "Bordetella bronchiseptica (kennel cough)",
    "Flea allergy dermatitis", "Diabetes mellitus type 2",
    "Hip dysplasia — mild", "Dermatophytosis (ringworm)",
    "Acute pancreatitis", "Grade III/VI systolic heart murmur",
    "Hypothyroidism", "Roundworm (Toxocara) infection",
    "Infected wound — left forelimb", "Distal radius fracture",
    "Chronic kidney disease stage 2", "Feline lower urinary tract disease",
    "Intervertebral disc disease", "Pyoderma — superficial",
    "Lymphoma — multicentric", "Separation anxiety", "Cruciate ligament rupture",
    "Corneal ulcer", "Anal gland impaction", "Heartworm positive",
]
COMPLAINTS = [
    "Not eating for 2 days", "Limping on right hind leg", "Constant scratching and hair loss",
    "Vomiting 3 times yesterday", "Very lethargic, sleeping all day", "Watery diarrhea since morning",
    "Yellow-green eye discharge", "Persistent coughing for a week", "Noticeable weight loss over 2 months",
    "Labored breathing at rest", "Found a lump on right shoulder", "Bald patch on back",
    "Extremely bad breath", "Urinating very frequently", "Abdomen feels swollen and hard",
    "Runny nose with sneezing", "Foul smell from both ears", "Straining to urinate",
    "Excessive water drinking", "Dragging hind legs intermittently",
    "Sudden collapse episode", "Not bearing weight on left leg", "Scooting on carpet",
    "Shaking head constantly", "Refusing to eat hard food",
]
EXAM_FINDINGS = [
    "T: 101.8°F, HR: 120, RR: 24. BCS 5/9. Mild tartar on premolars. Heart and lungs clear. Abdomen soft, non-painful.",
    "T: 102.5°F, HR: 140, RR: 30. Erythema and swelling in right ear canal. Ceruminous discharge noted.",
    "T: 103.1°F, HR: 150, RR: 36. Bilateral serous nasal discharge. Mild crackles on auscultation of lungs.",
    "T: 101.5°F, HR: 110, RR: 22. BCS 8/9. Marked obesity. Mild bilateral stifle crepitus.",
    "T: 102.0°F, HR: 130, RR: 28. Focal area of alopecia on dorsum. Skin scraping collected.",
    "T: 101.7°F, HR: 100, RR: 20. Grade III/VI systolic murmur heard best over left apex. No arrhythmia.",
    "T: 103.4°F, HR: 160, RR: 40. Painful on abdominal palpation. Dehydrated 5%. Depressed mentation.",
    "T: 101.9°F, HR: 125, RR: 26. 2cm firm subcutaneous mass right lateral thorax. Mobile, non-painful.",
    "T: 102.2°F, HR: 135, RR: 32. Both eyes with purulent discharge. Conjunctivae hyperemic bilaterally.",
    "T: 101.6°F, HR: 115, RR: 22. All vitals normal. Healthy coat. Teeth clean. Good body condition.",
]
TREATMENTS = [
    "Prescribed Amoxicillin 250mg BID x 10 days. Ear flush with Oti-Clens daily.",
    "Recommended Hill's Metabolic Diet. Exercise plan: 20 min walks 2x daily. Recheck in 4 weeks.",
    "Applied Frontline Plus topical treatment. Prescribed Apoquel 16mg SID for itch relief.",
    "IV fluid therapy (LRS 60 ml/kg/day) for 24 hours. NPO for 12 hours then bland diet.",
    "Dental scaling and polishing performed under general anesthesia. Extracted tooth 108 (fractured).",
    "FNA of mass performed, submitted for cytology. Pending results, monitor for growth.",
    "Corneal stain: fluorescein positive 3mm ulcer. Prescribed Gentamicin eye drops QID + Elizabethan collar.",
    "Blood work submitted (CBC, Chemistry, T4). Started Methimazole 2.5mg BID pending results.",
    "Wound cleaned and debrided. Closed with 4 simple interrupted sutures (3-0 Monocryl). Antibiotics started.",
    "Radiographs taken: no fracture identified. Prescribed Meloxicam 0.1mg/kg SID x 5 days. Rest.",
    "Administered Rabies and DHPP vaccines. No adverse reactions in 15-min observation.",
    "Anal glands expressed bilaterally. Moderate volume, normal consistency. Diet fiber supplementation recommended.",
]
FOLLOW_UPS = [
    "Recheck in 2 weeks for ear re-evaluation",
    "Return immediately if vomiting resumes or appetite doesn't return within 24 hours",
    "Schedule follow-up in 4 weeks for weight check",
    "Recheck in 10-14 days for suture removal",
    "Call for cytology results in 3-5 business days",
    "Return in 3 days if eye discharge worsens or squinting increases",
    "Monthly blood work to monitor thyroid levels",
    "Annual vaccination due in 12 months",
    "Recheck in 1 week to assess response to antibiotics",
    "No follow-up needed — patient healthy. Annual checkup in 12 months.",
]

VACCINES = [
    ("Rabies (1-year)", 365), ("Rabies (3-year)", 1095),
    ("DHPP (Distemper combo)", 365), ("Bordetella (intranasal)", 180),
    ("Leptospirosis 4-way", 365), ("Canine Influenza H3N2/H3N8", 365),
    ("FVRCP (Feline distemper combo)", 365), ("FeLV (Feline leukemia)", 365),
    ("Lyme Disease", 365),
]
DEWORMING_PRODUCTS = [
    "Drontal Plus (praziquantel/pyrantel/febantel)",
    "Panacur (fenbendazole) 3-day course",
    "Milbemax (milbemycin/praziquantel)",
    "Strongid T (pyrantel pamoate)",
    "Heartgard Plus (ivermectin/pyrantel)",
]

MEDICINE_DATA = [
    ("Amoxicillin 250mg", "Amoxicillin", "antibiotic", "tablet", "tablet", 15.00, 8.50),
    ("Cephalexin 500mg", "Cephalexin", "antibiotic", "tablet", "tablet", 18.00, 10.00),
    ("Metronidazole 250mg", "Metronidazole", "antibiotic", "tablet", "tablet", 12.00, 6.50),
    ("Doxycycline 100mg", "Doxycycline", "antibiotic", "tablet", "tablet", 20.00, 11.00),
    ("Meloxicam 1.5mg/ml", "Meloxicam", "anti-inflammatory", "syrup", "ml", 35.00, 18.00),
    ("Carprofen 75mg", "Carprofen", "anti-inflammatory", "tablet", "tablet", 25.00, 14.00),
    ("Prednisone 5mg", "Prednisone", "corticosteroid", "tablet", "tablet", 10.00, 4.50),
    ("Apoquel 16mg", "Oclacitinib", "anti-itch", "tablet", "tablet", 45.00, 28.00),
    ("Cerenia 24mg", "Maropitant", "anti-nausea", "tablet", "tablet", 38.00, 22.00),
    ("Gabapentin 100mg", "Gabapentin", "pain management", "capsule", "capsule", 16.00, 7.00),
    ("Rabies Vaccine", "Rabies Vaccine", "vaccine", "injection", "vial", 30.00, 12.00),
    ("DHPP Vaccine", "DHPP Vaccine", "vaccine", "injection", "vial", 35.00, 15.00),
    ("FVRCP Vaccine", "FVRCP Vaccine", "vaccine", "injection", "vial", 32.00, 14.00),
    ("Frontline Plus", "Fipronil", "parasiticide", "topical", "dose", 28.00, 15.00),
    ("Heartgard Plus", "Ivermectin", "parasiticide", "tablet", "tablet", 22.00, 12.00),
    ("Revolution Plus", "Selamectin", "parasiticide", "topical", "dose", 30.00, 16.00),
    ("Insulin Glargine", "Insulin", "hormone", "injection", "vial", 85.00, 55.00),
    ("Methimazole 5mg", "Methimazole", "thyroid", "tablet", "tablet", 14.00, 6.00),
    ("Furosemide 40mg", "Furosemide", "cardiac", "tablet", "tablet", 12.00, 5.00),
    ("Enalapril 5mg", "Enalapril", "cardiac", "tablet", "tablet", 15.00, 7.00),
    ("Clavamox 250mg", "Amox/Clav", "antibiotic", "tablet", "tablet", 22.00, 12.00),
    ("Trazodone 50mg", "Trazodone", "sedative", "tablet", "tablet", 10.00, 4.00),
    ("Bravecto 500mg", "Fluralaner", "parasiticide", "tablet", "tablet", 50.00, 30.00),
    ("Adequan Injection", "Polysulfated GAG", "joint supplement", "injection", "vial", 65.00, 38.00),
    ("Gentamicin Eye Drops", "Gentamicin", "ophthalmic", "drops", "bottle", 20.00, 9.00),
    ("Cefpodoxime 100mg", "Cefpodoxime", "antibiotic", "tablet", "tablet", 24.00, 13.00),
    ("Tramadol 50mg", "Tramadol", "pain management", "tablet", "tablet", 12.00, 5.50),
    ("Ondansetron 4mg", "Ondansetron", "anti-nausea", "tablet", "tablet", 18.00, 8.00),
    ("Ketoconazole 200mg", "Ketoconazole", "antifungal", "tablet", "tablet", 16.00, 7.50),
    ("Famotidine 10mg", "Famotidine", "antacid", "tablet", "tablet", 8.00, 3.00),
]

PRODUCT_DATA = [
    ("Premium Dog Food 15kg", "food", "Royal Canin", 68.00, 42.00),
    ("Premium Cat Food 5kg", "food", "Hill's Science", 45.00, 28.00),
    ("Puppy Food 10kg", "food", "Purina Pro", 55.00, 32.00),
    ("Kitten Food 3kg", "food", "Royal Canin", 35.00, 20.00),
    ("Dog Dental Chews 30pk", "dental", "Greenies", 28.00, 16.00),
    ("Cat Dental Treats 12pk", "dental", "Greenies", 18.00, 10.00),
    ("Anti-Flea Shampoo 500ml", "grooming", "Vet's Best", 22.00, 12.00),
    ("Oatmeal Shampoo 500ml", "grooming", "Earthbath", 18.00, 9.00),
    ("Nail Clippers Large", "grooming", "Safari", 15.00, 7.00),
    ("Deshedding Tool", "grooming", "FURminator", 35.00, 18.00),
    ("Dog Collar — Medium", "collar", "Kong", 20.00, 10.00),
    ("Cat Collar with Bell", "collar", "Rogz", 12.00, 5.00),
    ("Retractable Leash 5m", "leash", "Flexi", 25.00, 13.00),
    ("Dog Bed — Large", "bedding", "PetFusion", 65.00, 35.00),
    ("Cat Scratching Post", "furniture", "SmartCat", 40.00, 22.00),
    ("Interactive Dog Toy", "toy", "Kong", 16.00, 8.00),
    ("Feather Wand Cat Toy", "toy", "SmartyKat", 10.00, 4.00),
    ("Dog Crate — Large", "housing", "MidWest", 75.00, 42.00),
    ("Cat Carrier", "housing", "Petmate", 35.00, 18.00),
    ("Water Fountain 2L", "feeding", "PetSafe", 45.00, 25.00),
    ("Elevated Food Bowl Set", "feeding", "Neater Feeder", 30.00, 15.00),
    ("Calming Supplement 60ct", "supplement", "Zesty Paws", 28.00, 14.00),
    ("Joint Supplement 90ct", "supplement", "Nutramax", 35.00, 18.00),
    ("Probiotic Powder 60g", "supplement", "Purina", 22.00, 11.00),
    ("Puppy Training Pads 100pk", "hygiene", "Amazon Basics", 25.00, 12.00),
]

SUPPLIER_DATA = [
    ("VetPharm Distributors", "John Carter", "medicines", "555-0101", "orders@vetpharm.com"),
    ("PetMed Supply Co.", "Lisa Wong", "medicines", "555-0102", "sales@petmedsupply.com"),
    ("Animal Health Direct", "Mark Stevens", "both", "555-0103", "info@animalhealthdirect.com"),
    ("PetLife Wholesale", "Sarah Johnson", "accessories", "555-0104", "wholesale@petlife.com"),
    ("MedVet International", "David Kim", "medicines", "555-0105", "orders@medvetintl.com"),
    ("PawPrint Products", "Amy Chen", "accessories", "555-0106", "sales@pawprint.com"),
    ("BioVet Pharma", "Robert Nash", "medicines", "555-0107", "supply@biovetpharma.com"),
    ("PetCare Essentials", "Jennifer Lee", "both", "555-0108", "orders@petcareessentials.com"),
]

INSURANCE_COMPANIES = [
    "PetPlan Insurance", "Healthy Paws", "Nationwide Pet", "Trupanion",
    "ASPCA Pet Insurance", "Embrace Pet Insurance", "Figo Pet Insurance",
]

PAYMENT_METHODS = ["cash", "credit_card", "debit_card", "bank_transfer", "check", "insurance"]

SERVICE_TYPES = [
    ("General Consultation", 50.00), ("Vaccination Visit", 35.00),
    ("Dental Cleaning", 150.00), ("X-Ray (single view)", 120.00),
    ("Blood Work Panel (CBC + Chem)", 85.00), ("Surgery — Minor (mass removal)", 300.00),
    ("Surgery — Major (orthopedic)", 800.00), ("Emergency Triage & Stabilization", 200.00),
    ("Full Grooming Service", 60.00), ("Nail Trimming", 20.00),
    ("Ear Cleaning & Treatment", 30.00), ("Microchip Implant", 45.00),
    ("Spay/Neuter Surgery", 250.00), ("Abdominal Ultrasound", 180.00),
    ("Allergy Testing Panel", 200.00), ("Urinalysis", 45.00),
    ("Fecal Float Test", 25.00), ("FIV/FeLV Snap Test", 55.00),
]


def seed():
    create_db_and_tables()

    with Session(engine) as s:
        existing = s.exec(select(Client)).first()
        if existing:
            print("Database already has data. Skipping seed.")
            print("To re-seed, delete ~/.vetclinic-pro/vetclinic.db first.")
            return

        # ── Settings ──────────────────────────────────────────────────────
        settings = Settings(
            clinic_name="VetClinic Pro Animal Hospital",
            clinic_address="1234 Veterinary Boulevard, Springfield, IL 62704",
            clinic_phone="(555) 123-4567",
            clinic_email="info@vetclinicpro.com",
            tax_rate=8.5,
            currency_symbol="$",
            default_low_stock_threshold=10,
        )
        s.add(settings)
        s.flush()
        print("  Settings created")

        # ── Suppliers ─────────────────────────────────────────────────────
        suppliers = []
        for name, contact, cat, phone, email in SUPPLIER_DATA:
            sup = Supplier(
                company_name=name, contact_person=contact, category=cat,
                phone=phone, email=email,
                address=f"{random.choice(STREETS)}, {random.choice(CITIES)}",
            )
            s.add(sup)
            suppliers.append(sup)
        s.flush()
        med_suppliers = [sp for sp in suppliers if sp.category in ("medicines", "both")]
        prod_suppliers = [sp for sp in suppliers if sp.category in ("accessories", "both")]
        print(f"  {len(suppliers)} suppliers")

        # ── Medicines ─────────────────────────────────────────────────────
        medicines = []
        for name, generic, cat, form, unit, sell, cost in MEDICINE_DATA:
            stock = random.randint(20, 200)
            med = Medicine(
                name=name, generic_name=generic, category=cat, form=form,
                unit=unit, current_stock=stock, min_stock_threshold=random.choice([5, 10, 15, 20]),
                selling_price=sell, cost_price=cost,
                supplier_id=random.choice(med_suppliers).id,
            )
            s.add(med)
            medicines.append(med)
        s.flush()
        for med in medicines:
            for _ in range(random.randint(1, 3)):
                s.add(MedicineBatch(
                    medicine_id=med.id,
                    batch_number=f"B{random.randint(10000, 99999)}",
                    quantity=random.randint(10, 80),
                    purchase_date=rand_past(180),
                    expiry_date=TODAY + timedelta(days=random.randint(-30, 730)),
                ))
        s.flush()
        print(f"  {len(medicines)} medicines with batches")

        # ── Products ──────────────────────────────────────────────────────
        products = []
        for name, cat, brand, sell, cost in PRODUCT_DATA:
            prod = Product(
                name=name, category=cat, brand=brand,
                sku=f"SKU-{random.randint(10000, 99999)}",
                current_stock=random.randint(5, 60),
                min_stock_threshold=random.choice([3, 5, 8, 10]),
                selling_price=sell, cost_price=cost,
                supplier_id=random.choice(prod_suppliers).id,
            )
            s.add(prod)
            products.append(prod)
        s.flush()
        for prod in products:
            s.add(ProductBatch(
                product_id=prod.id, batch_number=f"PB{random.randint(10000, 99999)}",
                quantity=prod.current_stock, purchase_date=rand_past(120),
            ))
        s.flush()
        print(f"  {len(products)} products with batches")

        # ── Clients ───────────────────────────────────────────────────────
        clients = []
        used_names = set()
        for i in range(40):
            while True:
                first = random.choice(FIRST_NAMES)
                last = random.choice(LAST_NAMES)
                full = f"{first} {last}"
                if full not in used_names:
                    used_names.add(full)
                    break
            cl = Client(
                full_name=full,
                phone=f"(555) {random.randint(200, 999)}-{random.randint(1000, 9999)}",
                email=f"{first.lower()}.{last.lower()}@email.com",
                address=f"{random.choice(STREETS)}, {random.choice(CITIES)}",
                notes=random.choice([
                    "VIP client — long-time customer", "Referred by Dr. Mitchell",
                    "New to the area, transferred from Lakeside Vet", "Multiple pet household",
                    "Prefers morning appointments", "Works from home — flexible scheduling",
                    "", "", "", "",
                ]),
                client_since=rand_date(YEAR_AGO - timedelta(days=365), TODAY - timedelta(days=30)),
            )
            s.add(cl)
            clients.append(cl)
        s.flush()
        print(f"  {len(clients)} clients")

        # ── Pets ──────────────────────────────────────────────────────────
        pets = []
        for client in clients:
            n_pets = random.choices([1, 2, 3], weights=[45, 40, 15])[0]
            for _ in range(n_pets):
                species = random.choices(
                    ["Dog", "Cat", "Bird", "Rabbit"],
                    weights=[45, 35, 10, 10],
                )[0]
                if species == "Dog":
                    name = random.choice(PET_NAMES_DOG)
                    breed = random.choice(DOG_BREEDS)
                    weight = round(random.uniform(3, 45), 1)
                elif species == "Cat":
                    name = random.choice(PET_NAMES_CAT)
                    breed = random.choice(CAT_BREEDS)
                    weight = round(random.uniform(2.5, 8), 1)
                elif species == "Bird":
                    name = random.choice(PET_NAMES_BIRD)
                    breed = random.choice(BIRD_BREEDS)
                    weight = round(random.uniform(0.02, 0.5), 2)
                else:
                    name = random.choice(PET_NAMES_RABBIT)
                    breed = random.choice(RABBIT_BREEDS)
                    weight = round(random.uniform(1, 5), 1)

                pet = Pet(
                    name=name, species=species, breed=breed,
                    color=random.choice(COLORS),
                    date_of_birth=TODAY - timedelta(days=random.randint(90, 365 * 14)),
                    gender=random.choice(["Male", "Female"]),
                    weight=weight,
                    microchip_number=f"MC{random.randint(100000000, 999999999)}" if random.random() > 0.25 else None,
                    owner_id=client.id,
                )
                s.add(pet)
                pets.append(pet)
        s.flush()
        print(f"  {len(pets)} pets")

        # ── Visits (fully linked) ─────────────────────────────────────────
        all_visits = []
        all_prescriptions = []

        for pet in pets:
            n_visits = random.choices([2, 3, 4, 5, 6, 7], weights=[10, 20, 25, 25, 15, 5])[0]
            owner = next(c for c in clients if c.id == pet.owner_id)
            earliest = max(owner.client_since, YEAR_AGO)

            for _ in range(n_visits):
                visit_date = rand_date(earliest, TODAY - timedelta(days=1))
                vet = random.choice(VET_NAMES)
                vtype = random.choices(
                    VISIT_TYPES,
                    weights=[30, 20, 5, 8, 15, 8, 7, 7],
                )[0]
                diag = random.choice(DIAGNOSES)
                complaint = random.choice(COMPLAINTS)
                base_w = pet.weight or 5.0
                w = round(max(base_w + random.uniform(-1.5, 1.5), 0.1), 1)

                visit = VisitRecord(
                    pet_id=pet.id,
                    visit_date=visit_date,
                    visit_type=vtype,
                    vet_name=vet,
                    chief_complaint=complaint,
                    examination_findings=random.choice(EXAM_FINDINGS),
                    diagnosis=diag,
                    treatment_plan=random.choice(TREATMENTS),
                    doctor_notes=random.choice([
                        f"Patient ({pet.name}, {pet.species} — {pet.breed}) responding well to treatment.",
                        f"Owner ({owner.full_name}) informed about prognosis and treatment options.",
                        f"Follow-up scheduled. Current weight {w}kg. Body condition satisfactory.",
                        f"Discussed preventive care plan with {owner.full_name}.",
                        f"Lab results pending. Will call {owner.full_name} at {owner.phone} with results.",
                        f"Patient comfortable. Discharge instructions provided to owner.",
                    ]),
                    follow_up_instructions=random.choice(FOLLOW_UPS),
                    weight_at_visit=w,
                )
                s.add(visit)
                s.flush()
                all_visits.append(visit)

                # Weight record
                s.add(WeightRecord(
                    pet_id=pet.id, weight=w, recorded_date=visit_date, visit_id=visit.id,
                ))

                # Vaccination (35% chance, especially for vaccination visit types)
                if vtype == "vaccination" or random.random() < 0.25:
                    vac_name, interval = random.choice(VACCINES)
                    s.add(Vaccination(
                        pet_id=pet.id, vaccine_name=vac_name,
                        date_given=visit_date, dose="1 ml",
                        batch_number=f"VAC{random.randint(10000, 99999)}",
                        next_due_date=visit_date + timedelta(days=interval),
                        notes=f"Administered by {vet}. No adverse reactions observed during 15-min post-vaccine monitoring.",
                    ))

                # Deworming (20% chance)
                if random.random() < 0.2:
                    s.add(Deworming(
                        pet_id=pet.id,
                        product_name=random.choice(DEWORMING_PRODUCTS),
                        date_given=visit_date,
                        dose=f"{random.choice(['1', '2', '0.5'])} tablet(s) based on {w}kg body weight",
                        next_due_date=visit_date + timedelta(days=90),
                        notes=f"Administered by {vet}.",
                    ))

                # Prescription (50% chance)
                if random.random() < 0.5:
                    rx = Prescription(
                        visit_record_id=visit.id,
                        prescription_date=visit_date,
                        notes=f"Rx for {diag}. Prescribed by {vet}.",
                    )
                    s.add(rx)
                    s.flush()
                    all_prescriptions.append(rx)

                    n_items = random.randint(1, 4)
                    chosen_meds = random.sample(medicines, min(n_items, len(medicines)))
                    for med in chosen_meds:
                        qty = random.choice([5, 7, 10, 14, 20, 30])
                        s.add(PrescriptionItem(
                            prescription_id=rx.id,
                            medicine_id=med.id,
                            medicine_name=med.name,
                            dosage=f"{random.choice(['0.5', '1', '2'])} {med.unit}",
                            frequency=random.choice([
                                "Once daily (SID)", "Twice daily (BID)",
                                "Three times daily (TID)", "Every 12 hours",
                                "Every 8 hours", "As needed (PRN)",
                            ]),
                            duration=random.choice(["5 days", "7 days", "10 days", "14 days", "21 days", "30 days"]),
                            instructions=random.choice([
                                "Give with food to reduce GI upset",
                                "Give on empty stomach, 1 hour before meals",
                                "Mix with small amount of wet food",
                                "Apply to affected area after cleaning",
                                "Administer in the morning with breakfast",
                                "Complete full course even if symptoms improve",
                            ]),
                            quantity_dispensed=qty,
                        ))

        s.flush()
        print(f"  {len(all_visits)} visits (each with pet, client, vet, diagnosis, type)")
        print(f"  {len(all_prescriptions)} prescriptions with medicine items")

        # Count vaccinations & dewormings
        vacc_count = s.exec(select(Vaccination)).all()
        dew_count = s.exec(select(Deworming)).all()
        print(f"  {len(vacc_count)} vaccinations, {len(dew_count)} dewormings")

        # ── Invoices & Payments ───────────────────────────────────────────
        invoice_count = 0
        payment_count = 0
        inv_num = 1

        for client in clients:
            client_pets = [p for p in pets if p.owner_id == client.id]
            n_inv = random.randint(3, 10)
            for _ in range(n_inv):
                inv_date = rand_date(
                    max(client.client_since, YEAR_AGO),
                    TODAY - timedelta(days=1),
                )
                pet = random.choice(client_pets) if client_pets else None

                inv = Invoice(
                    invoice_number=f"INV-{inv_date.strftime('%Y%m%d')}-{inv_num:03d}",
                    invoice_date=inv_date,
                    client_id=client.id,
                    pet_id=pet.id if pet else None,
                    tax_rate=settings.tax_rate,
                )
                s.add(inv)
                s.flush()
                inv_num += 1

                subtotal = 0.0
                discount_total = 0.0

                # 1-3 services
                for svc_name, svc_price in random.sample(SERVICE_TYPES, random.randint(1, 3)):
                    disc = round(random.choice([0, 0, 0, 0, 5, 10, 15]), 2)
                    sub = round(svc_price - disc, 2)
                    s.add(InvoiceItem(
                        invoice_id=inv.id, item_type="service",
                        item_name=svc_name, quantity=1,
                        unit_price=svc_price, discount=disc, subtotal=sub,
                    ))
                    subtotal += sub
                    discount_total += disc

                # 70% chance: 1-2 medicines
                if random.random() < 0.7:
                    for med in random.sample(medicines, random.randint(1, 2)):
                        qty = random.choice([1, 2, 3, 5, 10])
                        sub = round(med.selling_price * qty, 2)
                        s.add(InvoiceItem(
                            invoice_id=inv.id, item_type="medicine",
                            item_name=med.name, medicine_id=med.id,
                            quantity=qty, unit_price=med.selling_price,
                            discount=0, subtotal=sub,
                        ))
                        subtotal += sub

                # 35% chance: 1 product
                if random.random() < 0.35:
                    prod = random.choice(products)
                    qty = random.choice([1, 2])
                    sub = round(prod.selling_price * qty, 2)
                    s.add(InvoiceItem(
                        invoice_id=inv.id, item_type="product",
                        item_name=prod.name, product_id=prod.id,
                        quantity=qty, unit_price=prod.selling_price,
                        discount=0, subtotal=sub,
                    ))
                    subtotal += sub

                tax_amount = round(subtotal * settings.tax_rate / 100, 2)
                grand_total = round(subtotal + tax_amount, 2)
                inv.subtotal = round(subtotal, 2)
                inv.discount = round(discount_total, 2)
                inv.tax_amount = tax_amount
                inv.grand_total = grand_total

                # Payment: 70% paid, 15% partial, 15% unpaid
                roll = random.random()
                if roll < 0.70:
                    s.add(Payment(
                        invoice_id=inv.id, amount=grand_total,
                        payment_method=random.choice(PAYMENT_METHODS),
                        payment_date=inv_date + timedelta(days=random.randint(0, 5)),
                    ))
                    inv.status = "paid"
                    payment_count += 1
                elif roll < 0.85:
                    partial = round(grand_total * random.uniform(0.3, 0.7), 2)
                    s.add(Payment(
                        invoice_id=inv.id, amount=partial,
                        payment_method=random.choice(PAYMENT_METHODS),
                        payment_date=inv_date + timedelta(days=random.randint(0, 14)),
                    ))
                    inv.status = "partially_paid"
                    payment_count += 1
                else:
                    inv.status = "unpaid"

                s.add(inv)
                invoice_count += 1

        s.flush()
        print(f"  {invoice_count} invoices, {payment_count} payments")

        # ── Medicine Purchases ────────────────────────────────────────────
        for _ in range(20):
            sup = random.choice(med_suppliers)
            p_date = rand_past(300)
            mp = MedicinePurchase(supplier_id=sup.id, purchase_date=p_date, total_cost=0)
            s.add(mp)
            s.flush()
            total = 0.0
            for med in random.sample(medicines, random.randint(3, 8)):
                qty = random.choice([20, 30, 50, 100])
                item_total = round(qty * med.cost_price, 2)
                s.add(MedicinePurchaseItem(
                    purchase_id=mp.id, medicine_id=med.id,
                    quantity=qty, unit_cost=med.cost_price, total_cost=item_total,
                    batch_number=f"B{random.randint(10000, 99999)}",
                    expiry_date=TODAY + timedelta(days=random.randint(180, 730)),
                ))
                total += item_total
            mp.total_cost = round(total, 2)
            s.add(mp)

        # ── Product Purchases ─────────────────────────────────────────────
        for _ in range(12):
            sup = random.choice(prod_suppliers)
            p_date = rand_past(200)
            pp = ProductPurchase(supplier_id=sup.id, purchase_date=p_date, total_cost=0)
            s.add(pp)
            s.flush()
            total = 0.0
            for prod in random.sample(products, random.randint(3, 6)):
                qty = random.choice([5, 10, 20, 30])
                item_total = round(qty * prod.cost_price, 2)
                s.add(ProductPurchaseItem(
                    purchase_id=pp.id, product_id=prod.id,
                    quantity=qty, unit_cost=prod.cost_price, total_cost=item_total,
                ))
                total += item_total
            pp.total_cost = round(total, 2)
            s.add(pp)

        s.flush()
        print(f"  32 purchase orders (20 medicine + 12 product)")

        # ── Insurance Claims ──────────────────────────────────────────────
        all_invoices = s.exec(select(Invoice)).all()
        claim_invoices = random.sample(all_invoices, min(25, len(all_invoices)))
        for inv in claim_invoices:
            company = random.choice(INSURANCE_COMPANIES)
            status = random.choices(
                ["pending", "approved", "partially_approved", "rejected"],
                weights=[25, 40, 20, 15],
            )[0]
            claimed = round(inv.grand_total * random.uniform(0.5, 1.0), 2)
            approved = None
            rejection = None
            resolved = None
            if status == "approved":
                approved = claimed
                resolved = inv.invoice_date + timedelta(days=random.randint(14, 60))
            elif status == "partially_approved":
                approved = round(claimed * random.uniform(0.3, 0.8), 2)
                resolved = inv.invoice_date + timedelta(days=random.randint(14, 60))
            elif status == "rejected":
                rejection = random.choice([
                    "Pre-existing condition exclusion",
                    "Policy exclusion — elective procedure",
                    "Claim filed past 90-day window",
                    "Insufficient documentation provided",
                    "Waiting period not yet completed",
                ])
                resolved = inv.invoice_date + timedelta(days=random.randint(14, 45))

            s.add(InsuranceClaim(
                claim_number=f"CLM-{random.randint(100000, 999999)}",
                invoice_id=inv.id, client_id=inv.client_id, pet_id=inv.pet_id,
                insurance_company=company,
                policy_number=f"POL-{random.randint(100000, 999999)}",
                date_submitted=inv.invoice_date + timedelta(days=random.randint(1, 14)),
                date_resolved=resolved,
                claimed_amount=claimed, approved_amount=approved,
                rejection_reason=rejection, status=status,
            ))
        s.flush()
        print(f"  {len(claim_invoices)} insurance claims")

        # ── Stock Adjustments ─────────────────────────────────────────────
        adj_count = 0
        for med in medicines:
            for _ in range(random.randint(2, 6)):
                adj_type = random.choices(
                    ["purchase", "dispensed", "correction", "disposal"],
                    weights=[35, 45, 10, 10],
                )[0]
                qty = random.randint(1, 30)
                if adj_type in ("dispensed", "disposal"):
                    qty = -qty
                s.add(StockAdjustment(
                    medicine_id=med.id, adjustment_type=adj_type,
                    quantity=qty,
                    reason={
                        "purchase": "Restocked from supplier delivery",
                        "dispensed": f"Dispensed to patient",
                        "correction": "Inventory count correction",
                        "disposal": "Expired batch disposed",
                    }[adj_type],
                    adjustment_date=rand_past(180),
                ))
                adj_count += 1
        s.flush()
        print(f"  {adj_count} stock adjustments")

        s.commit()

    print("\n  Seed complete!")
    print("  ─────────────────────────────────────────")
    print("  40 clients | ~70 pets | ~300 visits")
    print("  ~250 invoices | 30 medicines | 25 products")
    print("  8 suppliers | 25 insurance claims")
    print("  Every visit has: Pet, Client, Vet, Diagnosis, Visit Type, Date")
    print("  Every prescription links to: Visit → Pet → Client")
    print("  Every vaccination links to: Pet → Client")


if __name__ == "__main__":
    seed()
