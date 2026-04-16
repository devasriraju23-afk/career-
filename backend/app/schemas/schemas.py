"""
Pydantic schemas for request/response validation.
These define the shape of data flowing through the API.
"""
from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List
from datetime import datetime


# ─── Auth Schemas ────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=100)
    
    @validator('name')
    def name_must_not_be_empty(cls, v):
        if not v.strip():
            raise ValueError('Name cannot be empty')
        return v.strip()


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


# ─── User / Profile Schemas ──────────────────────────────────────────────────

class UserProfile(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    location: Optional[str] = None
    education: Optional[str] = None
    experience_years: Optional[int] = Field(None, ge=0, le=50)
    skills: Optional[List[str]] = []
    interests: Optional[List[str]] = []
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    bio: Optional[str] = None
    location: Optional[str] = None
    education: Optional[str] = None
    experience_years: Optional[int] = None
    skills: List[str] = []
    interests: List[str] = []
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    created_at: Optional[datetime] = None


# ─── Recommendation Schemas ──────────────────────────────────────────────────

class RecommendRequest(BaseModel):
    skills: List[str] = Field(..., min_items=1)
    interests: Optional[List[str]] = []


class SkillGap(BaseModel):
    missing_skills: List[str]
    matching_skills: List[str]
    gap_percentage: float


class CareerRecommendation(BaseModel):
    role: str
    category: str
    description: str
    match_percentage: float
    matching_skills: List[str]
    missing_skills: List[str]
    avg_salary: str
    growth_rate: str
    roadmap: List[str]


class RecommendResponse(BaseModel):
    recommendations: List[CareerRecommendation]
    user_skills: List[str]
    analysis_summary: str


# ─── Report Schemas ──────────────────────────────────────────────────────────

class ReportRequest(BaseModel):
    include_roadmap: bool = True
    include_skill_gap: bool = True


class ReportResponse(BaseModel):
    task_id: str
    status: str
    message: str


class TaskStatusResponse(BaseModel):
    task_id: str
    status: str
    result: Optional[dict] = None
    error: Optional[str] = None
