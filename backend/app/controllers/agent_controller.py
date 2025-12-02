from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.config.database import get_db
from app.services.agent_service import AgentService
from app.schemas.agent import Agent, AgentCreate, ConnectionRequest
from app.controllers.auth_controller import login_for_access_token # Using auth dependency if needed, but agents might use API keys

router = APIRouter()
agent_service = AgentService()

@router.post("/register", response_model=Agent)
def register_agent(agent: AgentCreate, db: Session = Depends(get_db)):
    return agent_service.register_agent(db, agent)

@router.post("/{agent_name}/heartbeat", response_model=Agent)
def heartbeat(agent_name: str, db: Session = Depends(get_db)):
    agent = agent_service.process_heartbeat(db, agent_name)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.get("/", response_model=List[Agent])
def list_agents(db: Session = Depends(get_db)):
    return agent_service.list_agents(db)

@router.get("/{agent_id}/databases", response_model=List[str])
def list_agent_databases(agent_id: int, db: Session = Depends(get_db)):
    databases = agent_service.get_agent_databases(db, agent_id)
    if databases is None:
        raise HTTPException(status_code=404, detail="Agent not found or unreachable")
    return databases

@router.get("/{agent_id}/databases/{db_name}/tables", response_model=List[str])
def list_agent_tables(agent_id: int, db_name: str, db: Session = Depends(get_db)):
    tables = agent_service.get_agent_tables(db, agent_id, db_name)
    if tables is None:
        raise HTTPException(status_code=404, detail="Agent not found or unreachable")
    return tables

@router.post("/validate-connection")
def validate_connection(req: ConnectionRequest, db: Session = Depends(get_db)):
    success = agent_service.validate_connection(db, req.agent_id, req.type, req.config.dict())
    if not success:
        raise HTTPException(status_code=400, detail="Connection failed")
    return {"status": "connected"}

@router.post("/databases-dynamic", response_model=List[str])
def list_agent_databases_dynamic(req: ConnectionRequest, db: Session = Depends(get_db)):
    databases = agent_service.get_agent_databases_dynamic(db, req.agent_id, req.type, req.config.dict())
    if databases is None:
        raise HTTPException(status_code=404, detail="Agent not found or unreachable")
    return databases

@router.post("/tables-dynamic", response_model=List[str])
def list_agent_tables_dynamic(req: ConnectionRequest, db: Session = Depends(get_db)):
    if not req.db_name:
         raise HTTPException(status_code=400, detail="db_name is required")
    tables = agent_service.get_agent_tables_dynamic(db, req.agent_id, req.type, req.config.dict(), req.db_name)
    if tables is None:
        raise HTTPException(status_code=404, detail="Agent not found or unreachable")
    return tables
