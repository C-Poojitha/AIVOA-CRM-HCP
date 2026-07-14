import datetime
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from backend.app.config import DATABASE_URL
from backend.app.db.database import Base, init_db_engine, engine, SessionLocal
from backend.app.models.entities import HCP, Interaction, FollowUpTask

def create_database_if_not_exists():
    """For MySQL, we connect to the server first to ensure the database exists."""
    if DATABASE_URL.startswith("mysql"):
        # Parse the host/port/credentials and database name
        # URL format: mysql+pymysql://user:password@host:port/dbname
        base_url, db_name = DATABASE_URL.rsplit("/", 1)
        # Parse query params if any
        if "?" in db_name:
            db_name = db_name.split("?")[0]
        
        print(f"Connecting to MySQL server at {base_url} to check/create database: {db_name}")
        try:
            temp_engine = create_engine(base_url, connect_args={"connect_timeout": 3})
            with temp_engine.connect() as conn:
                conn.execute(text(f"CREATE DATABASE IF NOT EXISTS {db_name}"))
                conn.commit()
            print(f"Database '{db_name}' checked/created successfully.")
        except Exception as e:
            print(f"Warning: Could not create MySQL database automatically: {e}")
            print("The engine will attempt to run with fallback SQLite database.")

def seed_data():
    # Make sure database is checked/created for MySQL
    create_database_if_not_exists()
    
    # Re-init engine (in case fallback database is active)
    init_db_engine(DATABASE_URL)
    
    # Create tables
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if we already have HCP data
        if db.query(HCP).count() > 0:
            print("Database already seeded with HCP data.")
            return
            
        print("Seeding database with healthcare professionals...")
        
        # 1. Seed HCPs
        hcps = [
            HCP(
                name="Dr. Sarah Johnson",
                specialty="Cardiology",
                hospital="St. Jude Cardiac Center",
                contact="sarah.jenkins@stjude.org",
                notes="Prefers morning visits (8 AM - 10 AM). Interested in clinical trial data and drug safety profiles. Very analytical.",
                prescription_patterns="Frequently prescribes beta-blockers and modern anti-hypertensives. Open to prescribing Cardiox."
            ),
            HCP(
                name="Dr. Marcus Vance",
                specialty="Oncology",
                hospital="Metropolitan Cancer Institute",
                contact="m.vance@metrocancer.com",
                notes="Busy oncologist. Prefers emails with bullet points. Very interested in targeted immunotherapy options.",
                prescription_patterns="Key opinion leader for immune-checkpoint inhibitors. High prescribing volume of OncoFree."
            ),
            HCP(
                name="Dr. Elena Rostova",
                specialty="Endocrinology",
                hospital="Valley Endocrinology Clinic",
                contact="erostova@valleyendo.net",
                notes="Enjoys discussing insulin pump integration and patient adherence. Speaks at local medical seminars.",
                prescription_patterns="Prescribes modern GLP-1 agonists and SGLT2 inhibitors. Interested in GlucoShield clinical trials."
            ),
            HCP(
                name="Dr. Amit Patel",
                specialty="Pediatrics",
                hospital="Children's Wellness Hospital",
                contact="apatel@childrenswellness.org",
                notes="Patient-centric. Focuses heavily on side effects and pediatric liquid formulations.",
                prescription_patterns="High volume of childhood vaccinations and pediatric asthma medications. Prefers pediatric syrups."
            ),
            HCP(
                name="Dr. Claire Beaumont",
                specialty="Neurology",
                hospital="Neurological Science Center",
                contact="c.beaumont@neuroscience.org",
                notes="Lecturer at State Medical School. Wants to see peer-reviewed articles. Hard to schedule but listens attentively.",
                prescription_patterns="Prescribes migraine treatments and anti-epileptic drugs. Interested in NeuroCalm."
            ),
            HCP(
                name="Dr. Kenji Tanaka",
                specialty="Gastroenterology",
                hospital="Pacific Digestive Health",
                contact="k.tanaka@pacificdigestive.com",
                notes="Very friendly. Always requests physical pamphlets and drug sample kits for patients.",
                prescription_patterns="Prescribes PPIs and biologics for Crohn's/colitis. Frequently requests sample refills."
            ),
            HCP(
                name="Dr. Lisa Warren",
                specialty="Dermatology",
                hospital="Skin & Laser Medical Center",
                contact="lisa.warren@skinlaser.com",
                notes="Focuses on aesthetic dermatology and psoriasis treatments. Prefers lunch-and-learn presentations.",
                prescription_patterns="Prescribes topical steroids and biologic therapies for severe plaque psoriasis. High interest in DermaGlow."
            ),
            HCP(
                name="Dr. Robert Chen",
                specialty="Pulmonology",
                hospital="City Respiratory Clinic",
                contact="r.chen@cityrespiratory.com",
                notes="Interested in COPD management and inhaler design usability. Prefers quick afternoon calls.",
                prescription_patterns="Prescribes bronchodilators and steroid inhalers. Prefers smart-inhaler integrated devices."
            )
        ]
        
        db.add_all(hcps)
        db.commit()
        
        # Reload HCP objects to get IDs
        hcp_map = {h.name: h for h in db.query(HCP).all()}
        
        # 2. Seed Mock Interactions
        print("Seeding initial mock interactions...")
        today = datetime.date.today()
        
        interactions = [
            Interaction(
                hcp_id=hcp_map["Dr. Sarah Johnson"].id,
                type="In-person",
                date=today - datetime.timedelta(days=12),
                topics="Cardiox Trial Efficacy Data",
                summary="Presented phase-3 efficacy data for Cardiox. Dr. Johnson was impressed with the 14% reduction in primary cardiovascular events. She asked about renal side effects.",
                sentiment="Positive",
                followup_notes="Send medical journal publication detailing renal safety outcomes of Cardiox."
            ),
            Interaction(
                hcp_id=hcp_map["Dr. Sarah Johnson"].id,
                type="Phone",
                date=today - datetime.timedelta(days=3),
                topics="Renal Safety Follow-up",
                summary="Called to verify she received the renal safety clinical article. She confirmed receipt and said it resolved her concerns. She wants to try it on 2-3 patients.",
                sentiment="Positive",
                followup_notes="Provide patient starter kits and samples during next clinic visit."
            ),
            Interaction(
                hcp_id=hcp_map["Dr. Marcus Vance"].id,
                type="Video Call",
                date=today - datetime.timedelta(days=8),
                topics="OncoFree Patient Selection",
                summary="Reviewed patient profiles matching immunotherapy guidelines. Discussed safety markers. Dr. Vance was neutral but open to evaluating the clinical benefits for non-small cell lung cancer patients.",
                sentiment="Neutral",
                followup_notes="Coordinate a speaker invite for Dr. Vance for the regional oncology roundtable."
            ),
            Interaction(
                hcp_id=hcp_map["Dr. Elena Rostova"].id,
                type="In-person",
                date=today - datetime.timedelta(days=15),
                topics="GlucoShield Adherence Profiles",
                summary="Introduced GlucoShield patient-support app and drug efficacy. Dr. Rostova loved the mobile tracker app integration, noting patient compliance is her primary concern.",
                sentiment="Positive",
                followup_notes="Send details about patient app onboarding support."
            )
        ]
        
        db.add_all(interactions)
        db.commit()
        
        # Reload interactions to get IDs
        db_interactions = db.query(Interaction).all()
        
        # 3. Seed Follow-Up Tasks
        print("Seeding mock follow-up tasks...")
        
        tasks = [
            FollowUpTask(
                hcp_id=hcp_map["Dr. Sarah Johnson"].id,
                interaction_id=db_interactions[1].id,  # phone follow-up
                description="Deliver Cardiox patient starter kits and drug samples.",
                due_date=today + datetime.timedelta(days=4),
                status="Pending"
            ),
            FollowUpTask(
                hcp_id=hcp_map["Dr. Marcus Vance"].id,
                interaction_id=db_interactions[2].id,  # video call
                description="Email invitation to regional oncology roundtable discussion.",
                due_date=today + datetime.timedelta(days=2),
                status="Pending"
            ),
            FollowUpTask(
                hcp_id=hcp_map["Dr. Elena Rostova"].id,
                interaction_id=db_interactions[3].id,  # app discussion
                description="Email GlucoShield Patient App Onboarding PDF guides.",
                due_date=today - datetime.timedelta(days=1),
                status="Completed"
            )
        ]
        
        db.add_all(tasks)
        db.commit()
        
        print("Database seeded successfully with all mock data!")
        
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()
