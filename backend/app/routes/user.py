"""
User profile routes.
Handles profile viewing and updating for authenticated users.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from bson import ObjectId
from app.schemas import UserProfile, UserResponse
from app.auth import get_current_user
from app.utils.database import get_database
from datetime import datetime

router = APIRouter(prefix="/user", tags=["User Profile"])


def serialize_user(user: dict) -> dict:
    """Convert MongoDB user document to serializable dict."""
    return {
        "id": str(user["_id"]),
        "name": user.get("name", ""),
        "email": user.get("email", ""),
        "bio": user.get("bio"),
        "location": user.get("location"),
        "education": user.get("education"),
        "experience_years": user.get("experience_years", 0),
        "skills": user.get("skills", []),
        "interests": user.get("interests", []),
        "linkedin_url": user.get("linkedin_url"),
        "github_url": user.get("github_url"),
        "created_at": user.get("created_at")
    }


@router.get("/profile")
async def get_profile(current_user: dict = Depends(get_current_user)):
    """
    Get the current user's profile.
    Requires valid JWT token in Authorization header.
    """
    return serialize_user(current_user)


@router.put("/profile")
async def update_profile(
    profile_data: UserProfile,
    current_user: dict = Depends(get_current_user)
):
    """
    Update the current user's profile.
    Only provided fields will be updated (partial update supported).
    """
    db = get_database()
    user_id = current_user["_id"]
    
    # Build update document from non-None fields
    update_fields = {}
    data_dict = profile_data.dict(exclude_none=True)
    
    for field, value in data_dict.items():
        update_fields[field] = value
    
    if not update_fields:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields provided to update"
        )
    
    update_fields["updated_at"] = datetime.utcnow()
    
    result = await db.users.update_one(
        {"_id": user_id},
        {"$set": update_fields}
    )
    
    if result.modified_count == 0:
        # Nothing changed, return current profile
        return serialize_user(current_user)
    
    # Fetch updated user
    updated_user = await db.users.find_one({"_id": user_id})
    return serialize_user(updated_user)


@router.post("/skills/add")
async def add_skill(
    skill: dict,
    current_user: dict = Depends(get_current_user)
):
    """Add a single skill to user's profile."""
    db = get_database()
    skill_name = skill.get("skill", "").strip()
    
    if not skill_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Skill name cannot be empty"
        )
    
    # Check if skill already exists (case-insensitive)
    existing_skills = current_user.get("skills", [])
    if any(s.lower() == skill_name.lower() for s in existing_skills):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Skill '{skill_name}' already exists"
        )
    
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {
            "$push": {"skills": skill_name},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"message": f"Skill '{skill_name}' added successfully"}


@router.delete("/skills/{skill_name}")
async def remove_skill(
    skill_name: str,
    current_user: dict = Depends(get_current_user)
):
    """Remove a skill from user's profile."""
    db = get_database()
    
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {
            "$pull": {"skills": {"$regex": f"^{skill_name}$", "$options": "i"}},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"message": f"Skill removed successfully"}


@router.get("/stats")
async def get_user_stats(current_user: dict = Depends(get_current_user)):
    """Get aggregate stats for the user's dashboard."""
    skills = current_user.get("skills", [])
    interests = current_user.get("interests", [])
    
    return {
        "total_skills": len(skills),
        "total_interests": len(interests),
        "profile_completeness": calculate_profile_completeness(current_user),
        "member_since": current_user.get("created_at")
    }


def calculate_profile_completeness(user: dict) -> int:
    """Calculate what percentage of the profile is filled out."""
    fields = [
        user.get("name"),
        user.get("bio"),
        user.get("location"),
        user.get("education"),
        user.get("skills") and len(user.get("skills", [])) > 0,
        user.get("interests") and len(user.get("interests", [])) > 0,
    ]
    filled = sum(1 for f in fields if f)
    return round((filled / len(fields)) * 100)
