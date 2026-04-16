"""
Career recommendation routes.
Analyzes user skills and returns AI-powered career suggestions.
"""
import json
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
import redis.asyncio as aioredis
from app.schemas import RecommendRequest, RecommendResponse
from app.auth import get_current_user
from app.services.recommendation import get_career_recommendations, generate_analysis_summary
from app.utils.database import get_database
from app.config import settings
import io

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/recommend", tags=["Recommendations"])

# Redis cache for recommendations (optional, fails gracefully if Redis unavailable)
_redis_client = None

async def get_redis():
    """Get or create Redis client connection."""
    global _redis_client
    if _redis_client is None:
        try:
            _redis_client = aioredis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True
            )
        except Exception:
            pass
    return _redis_client


CACHE_TTL = 300  # 5 minutes


@router.post("/")
async def get_recommendations(
    request: RecommendRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Get AI-powered career recommendations based on provided skills.
    
    - Uses cosine similarity + TF-IDF for semantic skill matching
    - Considers user interests for additional ranking boost
    - Results cached in Redis for 5 minutes
    - Returns top 3 career matches with full details
    """
    skills = [s.strip() for s in request.skills if s.strip()]
    interests = request.interests or []
    
    if not skills:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one skill is required"
        )
    
    # Try cache first
    cache_key = f"rec:{sorted(skills)}:{sorted(interests)}"
    redis = await get_redis()
    
    if redis:
        try:
            cached = await redis.get(cache_key)
            if cached:
                logger.info("Returning cached recommendations")
                return json.loads(cached)
        except Exception:
            pass
    
    # Generate fresh recommendations
    recommendations = await get_career_recommendations(
        user_skills=skills,
        user_interests=interests,
        top_n=3
    )
    
    if not recommendations:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No career matches found. Try adding more skills."
        )
    
    summary = generate_analysis_summary(skills, recommendations)
    
    response = {
        "recommendations": recommendations,
        "user_skills": skills,
        "analysis_summary": summary,
        "total_careers_analyzed": await get_database().careers.count_documents({})
    }
    
    # Cache the result
    if redis:
        try:
            await redis.setex(cache_key, CACHE_TTL, json.dumps(response, default=str))
        except Exception:
            pass
    
    return response


@router.post("/from-profile")
async def recommend_from_profile(
    current_user: dict = Depends(get_current_user)
):
    """
    Get recommendations using the authenticated user's saved profile skills.
    Convenience endpoint that reads skills directly from the user's profile.
    """
    skills = current_user.get("skills", [])
    interests = current_user.get("interests", [])
    
    if not skills:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your profile has no skills. Please add skills first."
        )
    
    recommendations = await get_career_recommendations(
        user_skills=skills,
        user_interests=interests,
        top_n=3
    )
    
    summary = generate_analysis_summary(skills, recommendations)
    
    return {
        "recommendations": recommendations,
        "user_skills": skills,
        "analysis_summary": summary,
        "total_careers_analyzed": await get_database().careers.count_documents({})
    }


@router.get("/careers")
async def list_careers(
    current_user: dict = Depends(get_current_user)
):
    """List all available career paths in the database."""
    db = get_database()
    careers = await db.careers.find(
        {}, 
        {"role": 1, "category": 1, "description": 1, "avg_salary": 1, "growth_rate": 1}
    ).to_list(length=100)
    
    # Serialize ObjectIds
    for career in careers:
        career["id"] = str(career["_id"])
        del career["_id"]
    
    return {"careers": careers, "total": len(careers)}
