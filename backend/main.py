from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

from backend.database import init_db
from backend.routers import auth, conversations, prompts, templates

load_dotenv()

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

app = FastAPI(
    title="PromptArchitect AI",
    description="An Adaptive Prompt Strategy Assistant — converts raw ideas into optimized AI prompts.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow frontend origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(conversations.router)
app.include_router(prompts.router)
app.include_router(templates.router)


@app.on_event("startup")
async def startup():
    """Initialize the database on app startup."""
    await init_db()
    print("[OK] PromptArchitect AI backend started")
    print("[DOCS] API docs available at: http://localhost:8000/docs")


@app.get("/")
async def root():
    return {
        "name": "PromptArchitect AI",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}
