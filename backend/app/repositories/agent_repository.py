from sqlalchemy.orm import Session
from app.models.agent import Agent
from app.schemas.agent import AgentCreate, AgentUpdate
from datetime import datetime

class AgentRepository:
    def get_by_name(self, db: Session, name: str):
        return db.query(Agent).filter(Agent.name == name).first()

    def get(self, db: Session, agent_id: int):
        return db.query(Agent).filter(Agent.id == agent_id).first()

    def get_all(self, db: Session, skip: int = 0, limit: int = 100):
        return db.query(Agent).offset(skip).limit(limit).all()

    def create(self, db: Session, agent: AgentCreate):
        db_agent = Agent(
            name=agent.name,
            host=agent.host,
            port=agent.port,
            status="online",
            last_heartbeat=datetime.utcnow()
        )
        db.add(db_agent)
        db.commit()
        db.refresh(db_agent)
        return db_agent

    def update_heartbeat(self, db: Session, agent: Agent):
        agent.last_heartbeat = datetime.utcnow()
        agent.status = "online"
        db.commit()
        db.refresh(agent)
        return agent
