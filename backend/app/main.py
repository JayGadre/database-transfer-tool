from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Database Transfer Tool Backend")

# CORS Configuration
origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.controllers import auth_controller, agent_controller, transfer_controller
from app.models import user, agent, transfer

from app.config.database import engine, Base

# Create tables
Base.metadata.create_all(bind=engine)

app.include_router(auth_controller.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(agent_controller.router, prefix="/api/v1/agents", tags=["agents"])
app.include_router(transfer_controller.router, prefix="/api/v1/transfers", tags=["transfers"])

from app.controllers import download_controller
app.include_router(download_controller.router, prefix="/api/v1/downloads", tags=["downloads"])

@app.get("/")
def read_root():
    return {"message": "Database Transfer Tool Backend is running"}

@app.get("/health")
def health_check():
    return {"status": "ok"}
