import sys
import os

# Add root folder to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.app.db.seed import seed_data
from backend.app.db.database import SessionLocal, engine
from backend.app.models.entities import HCP, Interaction, FollowUpTask

def run_verification():
    print("=== Starting CRM HCP Database Verification ===")
    
    try:
        # Run seeding
        print("\n1. Seeding database...")
        seed_data()
        
        # Verify queries
        print("\n2. Verifying database records...")
        db = SessionLocal()
        try:
            hcp_count = db.query(HCP).count()
            interaction_count = db.query(Interaction).count()
            task_count = db.query(FollowUpTask).count()
            
            print(f"   [SUCCESS] Total HCPs: {hcp_count}")
            print(f"   [SUCCESS] Total Interactions: {interaction_count}")
            print(f"   [SUCCESS] Total Follow-up Tasks: {task_count}")
            
            print("\n3. Listing seeded Healthcare Professionals:")
            for hcp in db.query(HCP).limit(5).all():
                print(f"   - ID {hcp.id}: {hcp.name} ({hcp.specialty}) at {hcp.hospital}")
                
            print("\n4. Listing seeded Interactions:")
            for inter in db.query(Interaction).limit(3).all():
                print(f"   - ID {inter.id}: Interaction with HCP ID {inter.hcp_id} on {inter.date} ({inter.type}) - Sentiment: {inter.sentiment}")
            
            print("\n=== Verification Completed Successfully! ===")
            
        except Exception as e:
            print(f"   [ERROR] Query verification failed: {e}")
        finally:
            db.close()
            
    except Exception as e:
        print(f"   [ERROR] Connection or seeding failed: {e}")

if __name__ == "__main__":
    run_verification()
