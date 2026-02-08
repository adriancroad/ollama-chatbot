import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    """Application configuration"""

    # Ollama settings
    OLLAMA_BASE_URL = os.getenv('OLLAMA_BASE_URL', 'http://localhost:11434')
    DEFAULT_MODEL = os.getenv('DEFAULT_MODEL', 'qwen2.5:3b')

    # Flask settings
    FLASK_PORT = int(os.getenv('FLASK_PORT', 3000))
    FLASK_DEBUG = os.getenv('FLASK_DEBUG', 'True').lower() == 'true'

    # Chat settings
    MAX_HISTORY_LENGTH = int(os.getenv('MAX_HISTORY_LENGTH', 10))
    REQUEST_TIMEOUT = int(os.getenv('REQUEST_TIMEOUT', 60))
