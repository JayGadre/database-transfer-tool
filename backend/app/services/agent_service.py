import requests
from sqlalchemy.orm import Session
from app.repositories.agent_repository import AgentRepository
from app.schemas.agent import AgentCreate

class AgentService:
    def __init__(self):
        self.agent_repo = AgentRepository()

    def register_agent(self, db: Session, agent: AgentCreate):
        existing_agent = self.agent_repo.get_by_name(db, agent.name)
        if existing_agent:
            # Update existing agent info if re-registering
            existing_agent.host = agent.host
            existing_agent.port = agent.port
            return self.agent_repo.update_heartbeat(db, existing_agent)
        return self.agent_repo.create(db, agent)

    def process_heartbeat(self, db: Session, agent_name: str):
        agent = self.agent_repo.get_by_name(db, agent_name)
        if not agent:
            return None
        return self.agent_repo.update_heartbeat(db, agent)

    def list_agents(self, db: Session):
        return self.agent_repo.get_all(db)

    def validate_connection(self, db: Session, agent_id: int, type: str, config: dict):
        agent = self.agent_repo.get(db, agent_id)
        if not agent:
            return False
        try:
            url = f"http://{agent.host}:{agent.port}/validate-connection"
            payload = {"type": type, "config": config}
            response = requests.post(url, json=payload, timeout=5)
            response.raise_for_status()
            return True
        except Exception as e:
            print(f"Error validating connection: {e}")
            return False

    def get_agent_databases_dynamic(self, db: Session, agent_id: int, type: str, config: dict):
        agent = self.agent_repo.get(db, agent_id)
        if not agent:
            return None
        try:
            url = f"http://{agent.host}:{agent.port}/databases"
            payload = {"type": type, "config": config}
            response = requests.post(url, json=payload, timeout=5)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Error fetching databases from agent: {e}")
            return []

    def get_agent_tables_dynamic(self, db: Session, agent_id: int, type: str, config: dict, db_name: str):
        agent = self.agent_repo.get(db, agent_id)
        if not agent:
            return None
        try:
            url = f"http://{agent.host}:{agent.port}/tables"
            # Ensure dbname in config matches if needed, or just pass it separately as the agent expects
            payload = {"type": type, "config": config, "db_name": db_name}
            response = requests.post(url, json=payload, timeout=5)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Error fetching tables from agent: {e}")
            return []
