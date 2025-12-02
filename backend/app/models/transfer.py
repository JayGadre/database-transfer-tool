from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.config.database import Base
import enum

class TransferStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class TransferJob(Base):
    __tablename__ = "transfer_jobs"

    id = Column(Integer, primary_key=True, index=True)
    source_agent_id = Column(Integer, ForeignKey("agents.id"), nullable=False)
    destination_agent_id = Column(Integer, ForeignKey("agents.id"), nullable=False)
    source_db_config = Column(JSON, nullable=False) # {type: mysql, host: ..., db: ...}
    destination_db_config = Column(JSON, nullable=False)
    tables = Column(JSON, nullable=False) # List of tables to transfer
    status = Column(String, default=TransferStatus.PENDING)
    total_rows = Column(Integer, default=0)
    processed_rows = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    source_agent = relationship("Agent", foreign_keys=[source_agent_id])
    destination_agent = relationship("Agent", foreign_keys=[destination_agent_id])
    chunks = relationship("TransferChunk", back_populates="job")

class TransferChunk(Base):
    __tablename__ = "transfer_chunks"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("transfer_jobs.id"), nullable=False)
    table_name = Column(String, nullable=False)
    chunk_index = Column(Integer, nullable=False)
    row_count = Column(Integer, nullable=False)
    status = Column(String, default="pending") # pending, transferred, acknowledged
    checksum = Column(String, nullable=True)
    
    job = relationship("TransferJob", back_populates="chunks")
