"""
Authentication routes.
Handles user registration and login with JWT tokens.
"""
from datetime import timedelta
from fastapi import APIRouter, HTTPException, status
from app.schemas import UserRegister, UserLogin, TokenResponse
from app.auth import hash_password, verify_password, create_access_token
from app.utils.database import get_database
from app.config import settings
from datetime import datetime

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserRegister):
    """
    Register a new user account.
    
    - Validates email uniqueness
    - Hashes password with bcrypt
    - Creates user document in MongoDB
    - Returns JWT access token
    """
    db = get_database()
    
    # Check if email already exists
    existing_user = await db.users.find_one({"email": user_data.email.lower()})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists"
        )
    
    # Create user document
    user_doc = {
        "name": user_data.name.strip(),
        "email": user_data.email.lower(),
        "password": hash_password(user_data.password),
        "bio": None,
        "location": None,
        "education": None,
        "experience_years": 0,
        "skills": [],
        "interests": [],
        "linkedin_url": None,
        "github_url": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    # Generate JWT token
    access_token = create_access_token(
        data={"sub": user_id, "email": user_data.email.lower()},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "name": user_data.name.strip(),
            "email": user_data.email.lower(),
            "skills": [],
            "interests": []
        },
        "message": "Account created successfully"
    }


@router.post("/login", response_model=dict)
async def login(credentials: UserLogin):
    """
    Authenticate user and return JWT token.
    
    - Validates email/password combination
    - Returns JWT access token on success
    """
    db = get_database()
    
    # Find user by email
    user = await db.users.find_one({"email": credentials.email.lower()})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Verify password
    if not verify_password(credentials.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    user_id = str(user["_id"])
    
    # Generate JWT token
    access_token = create_access_token(
        data={"sub": user_id, "email": user["email"]},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "name": user["name"],
            "email": user["email"],
            "skills": user.get("skills", []),
            "interests": user.get("interests", [])
        },
        "message": "Login successful"
    }


@router.post("/logout")
async def logout():
    """
    Logout endpoint. Client should discard the JWT token.
    (Stateless JWT - actual invalidation handled client-side)
    """
    return {"message": "Logged out successfully"}
