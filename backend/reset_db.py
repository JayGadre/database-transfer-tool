from app.config.database import engine, Base
from app.models.transfer import TransferJob, TransferChunk
from app.models.agent import Agent
from app.models.user import User

print("Dropping tables...")
try:
    TransferChunk.__table__.drop(engine, checkfirst=True)
    TransferJob.__table__.drop(engine, checkfirst=True)
    print("Tables dropped.")
except Exception as e:
    print(f"Error dropping tables: {e}")

print("Creating tables...")
try:
    Base.metadata.create_all(bind=engine)
    print("Tables created.")
except Exception as e:
    print(f"Error creating tables: {e}")
