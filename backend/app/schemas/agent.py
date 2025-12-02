from typing import Optional
from datetime import datetime
from pydantic import BaseModel

class AgentBase(BaseModel):
    name: str
    host: str
    port: int

class AgentCreate(AgentBase):
    pass

class AgentUpdate(BaseModel):
    status: Optional[str] = None
from typing import Optional
from datetime import datetime
from pydantic import BaseModel

class AgentBase(BaseModel):
    name: str
    host: str
    port: int

class AgentCreate(AgentBase):
    pass

class AgentUpdate(BaseModel):
    status: Optional[str] = None
    last_heartbeat: Optional[datetime] = None

class AgentInDBBase(AgentBase):
    id: int
    status: str
    last_heartbeat: datetime

    class Config:
        from_attributes = True

class Agent(AgentInDBBase):
    pass

class AgentInDB(AgentInDBBase):
    pass

class ConnectionConfig(BaseModel):
    host: str
    port: int
    user: str
    password: str
    dbname: Optional[str] = None

class ConnectionRequest(BaseModel):
    agent_id: int
    type: str
    config: ConnectionConfig
    db_name: Optional[str] = None
