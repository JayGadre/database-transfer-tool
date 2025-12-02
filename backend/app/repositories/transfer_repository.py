from sqlalchemy.orm import Session
from app.models.transfer import TransferJob, TransferChunk, TransferStatus
from app.schemas.transfer import TransferJobCreate, TransferJobUpdate
from datetime import datetime

class TransferRepository:
    def create_job(self, db: Session, job: TransferJobCreate):
        db_job = TransferJob(
            source_agent_id=job.source_agent_id,
            destination_agent_id=job.destination_agent_id,
            source_db_config=job.source_db_config,
            destination_db_config=job.destination_db_config,
            tables=job.tables,
            status=TransferStatus.PENDING
        )
        db.add(db_job)
        db.commit()
        db.refresh(db_job)
        return db_job

    def get_job(self, db: Session, job_id: int):
        return db.query(TransferJob).filter(TransferJob.id == job_id).first()

    def get_all_jobs(self, db: Session, skip: int = 0, limit: int = 100):
        return db.query(TransferJob).offset(skip).limit(limit).all()

    def update_job_status(self, db: Session, job_id: int, status: TransferStatus):
        job = self.get_job(db, job_id)
        if job:
            job.status = status
            job.updated_at = datetime.utcnow()
            db.commit()
            db.refresh(job)
        return job

    def update_job_progress(self, db: Session, job_id: int, total_rows: int = None, processed_rows: int = None, status: TransferStatus = None):
        job = self.get_job(db, job_id)
        if job:
            if total_rows is not None:
                job.total_rows = total_rows
            if processed_rows is not None:
                job.processed_rows = processed_rows
            if status is not None:
                job.status = status
            job.updated_at = datetime.utcnow()
            db.commit()
            db.refresh(job)
        return job

    def create_chunk(self, db: Session, job_id: int, table_name: str, chunk_index: int, row_count: int):
        chunk = TransferChunk(
            job_id=job_id,
            table_name=table_name,
            chunk_index=chunk_index,
            row_count=row_count,
            status="pending"
        )
        db.add(chunk)
        db.commit()
        db.refresh(chunk)
        return chunk
