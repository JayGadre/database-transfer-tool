from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from app.models.transfer import TransferStatus

class TransferJobBase(BaseModel):
    source_agent_id: int
    destination_agent_id: int
    source_db_config: Dict[str, Any]
    destination_db_config: Dict[str, Any]
    tables: List[str]
    total_rows: Optional[int] = 0
    processed_rows: Optional[int] = 0

class TransferJobCreate(TransferJobBase):
    pass

class TransferJobUpdate(BaseModel):
    status: Optional[TransferStatus] = None
    total_rows: Optional[int] = None
    processed_rows: Optional[int] = None

class TransferJob(TransferJobBase):
    id: int
    status: TransferStatus
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
