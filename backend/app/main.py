import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.api import hcps, interactions, tasks, chat
from backend.app.db.database import Base, engine

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Initialize FastAPI App
app = FastAPI(
    title="AI-First CRM HCP Module",
    description="Backend service managing HCP directories, interactions timeline, and LangGraph sales assistant.",
    version="1.0.0"
)

# CORS Configuration
# Allow local React dev server (usually localhost:5173 or localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development ease
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(hcps.router, prefix="/api")
app.include_router(interactions.router, prefix="/api")
app.include_router(tasks.router, prefix="/api")
app.include_router(chat.router, prefix="/api")

@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "service": "AI-First CRM HCP Module",
        "version": "1.0.0"
    }

@app.on_event("startup")
def on_startup():
    logger.info("Starting up FastAPI CRM backend...")
    # Base.metadata.create_all(bind=engine) # Handled by seeding/verification
