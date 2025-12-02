from sqlalchemy.orm import Session
from app.repositories.transfer_repository import TransferRepository
from app.schemas.transfer import TransferJobCreate, TransferJobUpdate
from app.models.transfer import TransferStatus

class TransferService:
    def __init__(self):
        self.transfer_repo = TransferRepository()

    def create_transfer_job(self, db: Session, job: TransferJobCreate):
        # Here we would also trigger the agents to start the process
        # For now, just create the DB record
        return self.transfer_repo.create_job(db, job)

    def get_job_status(self, db: Session, job_id: int):
        return self.transfer_repo.get_job(db, job_id)

    def list_jobs(self, db: Session):
        return self.transfer_repo.get_all_jobs(db)

    def update_status(self, db: Session, job_id: int, status: TransferStatus):
        return self.transfer_repo.update_job_status(db, job_id, status)

    def update_progress(self, db: Session, job_id: int, total_rows: int = None, processed_rows: int = None, status: TransferStatus = None):
        return self.transfer_repo.update_job_progress(db, job_id, total_rows, processed_rows, status)
