from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.config.database import get_db
from app.services.transfer_service import TransferService
from app.schemas.transfer import TransferJob, TransferJobCreate, TransferJobUpdate

router = APIRouter()
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.config.database import get_db
from app.services.transfer_service import TransferService
from app.schemas.transfer import TransferJob, TransferJobCreate, TransferJobUpdate

router = APIRouter()
transfer_service = TransferService()

@router.post("/", response_model=TransferJob)
def create_transfer_job(job: TransferJobCreate, db: Session = Depends(get_db)):
    return transfer_service.create_transfer_job(db, job)

@router.post("/{job_id}/progress", response_model=TransferJob)
def update_transfer_progress(job_id: int, update: TransferJobUpdate, db: Session = Depends(get_db)):
    job = transfer_service.update_progress(db, job_id, update.total_rows, update.processed_rows, update.status)
    if job is None:
        raise HTTPException(status_code=404, detail="Transfer job not found")
    return job

@router.get("/{job_id}", response_model=TransferJob)
def get_transfer_status(job_id: int, db: Session = Depends(get_db)):
    job = transfer_service.get_job_status(db, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Transfer job not found")
    return job

@router.get("/", response_model=List[TransferJob])
def list_transfer_jobs(db: Session = Depends(get_db)):
    return transfer_service.list_jobs(db)
