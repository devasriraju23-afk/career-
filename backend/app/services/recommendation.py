"""
AI Career Recommendation Service.
Uses TF-IDF vectorization with cosine similarity to match user skills
to career requirements. Falls back to rule-based matching if needed.
"""
import logging
from typing import List, Dict, Tuple
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.utils.database import get_database

logger = logging.getLogger(__name__)


def normalize_skill(skill: str) -> str:
    """Normalize skill names for consistent matching."""
    return skill.strip().lower()


def calculate_skill_match(
    user_skills: List[str],
    required_skills: List[str]
) -> Tuple[float, List[str], List[str]]:
    """
    Calculate match percentage between user skills and required skills.
    
    Args:
        user_skills: List of user's skills
        required_skills: List of career's required skills
    
    Returns:
        Tuple of (match_percentage, matching_skills, missing_skills)
    """
    if not required_skills:
        return 0.0, [], []
    
    # Normalize all skills for comparison
    user_set = {normalize_skill(s) for s in user_skills}
    required_set = {normalize_skill(s) for s in required_skills}
    
    # Find matches and gaps
    matching = [s for s in required_skills if normalize_skill(s) in user_set]
    missing = [s for s in required_skills if normalize_skill(s) not in user_set]
    
    # Calculate base match percentage
    base_match = len(matching) / len(required_skills) * 100
    
    return round(base_match, 1), matching, missing


def cosine_skill_match(
    user_skills: List[str],
    career_skills: List[str]
) -> float:
    """
    Use TF-IDF cosine similarity for semantic skill matching.
    This catches near-matches like 'ML' and 'Machine Learning'.
    
    Args:
        user_skills: User's skills list
        career_skills: Career's required skills list
    
    Returns:
        Cosine similarity score (0-100)
    """
    if not user_skills or not career_skills:
        return 0.0
    
    try:
        # Convert skill lists to space-joined strings for TF-IDF
        user_text = " ".join(user_skills).lower()
        career_text = " ".join(career_skills).lower()
        
        vectorizer = TfidfVectorizer(
            analyzer='word',
            ngram_range=(1, 2),  # Capture bigrams like "machine learning"
            min_df=1
        )
        
        tfidf_matrix = vectorizer.fit_transform([user_text, career_text])
        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])
        return float(similarity[0][0]) * 100
    except Exception as e:
        logger.warning(f"Cosine similarity failed, using direct match: {e}")
        return 0.0


async def get_career_recommendations(
    user_skills: List[str],
    user_interests: List[str] = None,
    top_n: int = 3
) -> List[Dict]:
    """
    Get top career recommendations for a user based on their skills.
    
    Algorithm:
    1. For each career, calculate direct skill match percentage
    2. Apply cosine similarity for semantic bonus
    3. Apply interest boost if user's interests align with career category
    4. Sort by combined score and return top N
    
    Args:
        user_skills: List of user's skills
        user_interests: Optional list of user's interests
        top_n: Number of recommendations to return
    
    Returns:
        List of career recommendation dicts with match details
    """
    db = get_database()
    
    if not user_skills:
        return []
    
    # Fetch all careers from database
    careers_cursor = db.careers.find({})
    careers = await careers_cursor.to_list(length=100)
    
    if not careers:
        logger.warning("No careers found in database")
        return []
    
    results = []
    interest_categories = set()
    
    # Determine categories from user interests
    if user_interests:
        interest_map = {
            "programming": "Software Engineering",
            "coding": "Software Engineering",
            "web": "Software Engineering",
            "data": "Data & AI",
            "ai": "Data & AI",
            "machine learning": "Data & AI",
            "security": "Security",
            "cloud": "Infrastructure",
            "devops": "Infrastructure",
            "design": "Design",
            "product": "Product",
            "blockchain": "Emerging Tech",
            "mobile": "Software Engineering"
        }
        for interest in user_interests:
            interest_lower = interest.lower()
            for key, category in interest_map.items():
                if key in interest_lower:
                    interest_categories.add(category)
    
    for career in careers:
        required_skills = career.get("required_skills", [])
        
        # 1. Direct skill match (60% weight)
        base_match, matching, missing = calculate_skill_match(
            user_skills, required_skills
        )
        
        # 2. Cosine semantic similarity (30% weight)
        cosine_score = cosine_skill_match(user_skills, required_skills)
        
        # 3. Interest alignment boost (10% weight)
        interest_boost = 0
        if career.get("category") in interest_categories:
            interest_boost = 10
        
        # Combined weighted score
        combined_score = (
            base_match * 0.60 +
            cosine_score * 0.30 +
            interest_boost
        )
        
        # Cap at 98% (no perfect match without all skills)
        combined_score = min(combined_score, 98.0)
        
        results.append({
            "role": career.get("role", ""),
            "category": career.get("category", ""),
            "description": career.get("description", ""),
            "match_percentage": round(combined_score, 1),
            "matching_skills": matching,
            "missing_skills": missing,
            "avg_salary": career.get("avg_salary", "N/A"),
            "growth_rate": career.get("growth_rate", "N/A"),
            "roadmap": career.get("roadmap", [])
        })
    
    # Sort by match percentage descending
    results.sort(key=lambda x: x["match_percentage"], reverse=True)
    
    return results[:top_n]


def generate_analysis_summary(
    user_skills: List[str],
    recommendations: List[Dict]
) -> str:
    """Generate a human-readable summary of the analysis."""
    if not recommendations:
        return "No career matches found. Try adding more skills to your profile."
    
    top_career = recommendations[0]
    skill_count = len(user_skills)
    top_match = top_career["match_percentage"]
    
    if top_match >= 75:
        strength = "excellent"
    elif top_match >= 50:
        strength = "good"
    elif top_match >= 25:
        strength = "moderate"
    else:
        strength = "developing"
    
    return (
        f"Based on your {skill_count} skills, you have a {strength} match "
        f"for a career as a {top_career['role']} ({top_match}% match). "
        f"You're missing {len(top_career['missing_skills'])} key skills to "
        f"fully qualify for your top recommended role."
    )
