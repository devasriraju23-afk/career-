"""
Report generation routes.
Handles async PDF report creation via Celery background tasks.
"""
import logging
import base64
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.responses import StreamingResponse, JSONResponse
import io
from app.schemas import ReportRequest, ReportResponse, TaskStatusResponse
from app.auth import get_current_user
from app.services.recommendation import get_career_recommendations
from app.services.report import generate_career_report
from app.config import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/report", tags=["Reports"])


@router.post("/generate")
async def generate_report(
    request: ReportRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Generate a PDF career report for the authenticated user.
    
    - Retrieves user's skills from profile
    - Generates AI recommendations
    - Creates a formatted PDF report
    - Attempts async via Celery, falls back to synchronous generation
    
    Returns task_id for async polling, or direct PDF for sync.
    """
    skills = current_user.get("skills", [])
    interests = current_user.get("interests", [])
    user_name = current_user.get("name", "User")
    
    if not skills:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No skills found in profile. Please add skills first."
        )
    
    # Get recommendations for the report
    recommendations = await get_career_recommendations(
        user_skills=skills,
        user_interests=interests,
        top_n=3
    )
    
    # Try to dispatch Celery task
    try:
        from app.services.tasks import generate_report_task
        
        task = generate_report_task.delay(
            user_name=user_name,
            user_skills=skills,
            recommendations=recommendations,
            include_roadmap=request.include_roadmap,
            include_skill_gap=request.include_skill_gap
        )
        
        return {
            "task_id": task.id,
            "status": "queued",
            "message": "Report is being generated. Poll /report/status/{task_id} to check progress."
        }
        
    except Exception as celery_err:
        # Celery not available — generate synchronously
        logger.warning(f"Celery unavailable, generating synchronously: {celery_err}")
        
        pdf_bytes = generate_career_report(
            user_name=user_name,
            user_skills=skills,
            recommendations=recommendations,
            include_roadmap=request.include_roadmap,
            include_skill_gap=request.include_skill_gap
        )
        
        # Return base64-encoded PDF
        pdf_b64 = base64.b64encode(pdf_bytes).decode("utf-8")
        return {
            "task_id": "sync",
            "status": "completed",
            "result": {
                "pdf_base64": pdf_b64,
                "filename": f"career_report_{user_name.replace(' ', '_').lower()}.pdf",
                "size_bytes": len(pdf_bytes)
            },
            "message": "Report generated successfully"
        }


@router.get("/status/{task_id}")
async def get_report_status(
    task_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Poll the status of an async report generation task.
    
    States: PENDING → PROGRESS → SUCCESS / FAILURE
    """
    try:
        from celery.result import AsyncResult
        from app.services.tasks import celery_app
        
        task_result = AsyncResult(task_id, app=celery_app)
        
        if task_result.state == "PENDING":
            return {"task_id": task_id, "status": "pending", "progress": 0}
        
        elif task_result.state == "PROGRESS":
            meta = task_result.info or {}
            return {
                "task_id": task_id,
                "status": "processing",
                "progress": meta.get("progress", 0),
                "message": meta.get("status", "Processing...")
            }
        
        elif task_result.state == "SUCCESS":
            return {
                "task_id": task_id,
                "status": "completed",
                "result": task_result.result
            }
        
        else:  # FAILURE
            return {
                "task_id": task_id,
                "status": "failed",
                "error": str(task_result.info)
            }
            
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task not found: {task_id}"
        )


@router.post("/download")
async def download_report(
    request: ReportRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Generate and immediately download a PDF report (synchronous).
    Returns the PDF file as a streaming response.
    """
    skills = current_user.get("skills", [])
    interests = current_user.get("interests", [])
    user_name = current_user.get("name", "User")
    
    if not skills:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No skills found in profile. Please add skills first."
        )
    
    recommendations = await get_career_recommendations(
        user_skills=skills,
        user_interests=interests,
        top_n=3
    )
    
    pdf_bytes = generate_career_report(
        user_name=user_name,
        user_skills=skills,
        recommendations=recommendations,
        include_roadmap=request.include_roadmap,
        include_skill_gap=request.include_skill_gap
    )
    
    filename = f"career_report_{user_name.replace(' ', '_').lower()}.pdf"
    
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
