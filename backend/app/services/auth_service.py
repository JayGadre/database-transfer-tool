from datetime import datetime, timedelta
from typing import Optional
from jose import jwt
from sqlalchemy.orm import Session
from app.config.config import settings
from app.repositories.user_repository import UserRepository
from app.schemas.user import TokenData, UserCreate
from app.utils.security import verify_password

class AuthService:
    def __init__(self):
        self.user_repo = UserRepository()

    def authenticate_user(self, db: Session, email: str, password: str):
        user = self.user_repo.get_by_email(db, email)
        if not user:
            return False
        if not verify_password(password, user.hashed_password):
            return False
        return user

    def create_access_token(self, data: dict, expires_delta: Optional[timedelta] = None):
        to_encode = data.copy()
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=15)
        to_encode.update({"exp": expire})
        encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        return encoded_jwt

    def register_user(self, db: Session, user: UserCreate):
        existing_user = self.user_repo.get_by_email(db, user.email)
        if existing_user:
            return None
        return self.user_repo.create(db, user)
