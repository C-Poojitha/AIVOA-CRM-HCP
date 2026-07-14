import os
from dotenv import load_dotenv

# Load .env file
load_dotenv()

# App settings
PORT = int(os.getenv("PORT", 8000))
HOST = os.getenv("HOST", "127.0.0.1")

# Database configuration
# Default connects to MySQL 'crm_hcp' database with user 'root' and no password on localhost
DEFAULT_MYSQL_URL = "mysql+pymysql://root:@localhost:3306/crm_hcp"
DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_MYSQL_URL)

# Groq API configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
PRIMARY_MODEL = os.getenv("PRIMARY_MODEL", "gemma2-9b-it")
FALLBACK_MODEL = os.getenv("FALLBACK_MODEL", "llama-3.3-70b-versatile")
