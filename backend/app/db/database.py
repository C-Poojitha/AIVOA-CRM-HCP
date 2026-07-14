import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from backend.app.config import DATABASE_URL

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

Base = declarative_base()
engine = None
SessionLocal = None

def init_db_engine(url=DATABASE_URL):
    global engine, SessionLocal
    try:
        logger.info(f"Attempting to connect to database: {url}")
        # Add connection timeouts for quick failure checks
        if url.startswith("mysql"):
            # pymysql specific args can be set here
            engine = create_engine(
                url, 
                pool_pre_ping=True, 
                connect_args={"connect_timeout": 3}
            )
        else:
            engine = create_engine(url, connect_args={"check_same_thread": False} if "sqlite" in url else {})
        
        # Test connection
        with engine.connect() as conn:
            pass
        logger.info("Database connection established successfully.")
    except Exception as e:
        logger.error(f"Failed to connect to primary database: {e}")
        if url != "sqlite:///./crm_hcp.db":
            fallback_url = "sqlite:///./crm_hcp.db"
            logger.warning(f"Falling back to local SQLite database: {fallback_url}")
            init_db_engine(fallback_url)
        else:
            raise e

    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Initialize engine on import
init_db_engine()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
