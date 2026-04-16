"""
Celery background tasks.
Handles async operations like PDF report generation.
"""
import asyncio
import logging
from celery import Celery
from app.config import settings

logger = logging.getLogger(__name__)

# Initialize Celery app
celery_app = Celery(
    "career_ai_tasks",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.services.tasks"]
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    result_expires=3600,  # Results expire after 1 hour
)


@celery_app.task(bind=True, name="tasks.generate_report")
def generate_report_task(
    self,
    user_name: str,
    user_skills: list,
    recommendations: list,
    include_roadmap: bool = True,
    include_skill_gap: bool = True
):
    """
    Background task to generate PDF career report.
    
    Args:
        user_name: User's display name
        user_skills: User's current skills
        recommendations: Career recommendations
        include_roadmap: Whether to include learning roadmap
        include_skill_gap: Whether to include skill gap analysis
    
    Returns:
        Dict with base64-encoded PDF and metadata
    """
    import base64
    from app.services.report import generate_career_report
    
    try:
        self.update_state(state='PROGRESS', meta={'progress': 10, 'status': 'Starting report generation'})
        
        logger.info(f"Generating report for user: {user_name}")
        
        self.update_state(state='PROGRESS', meta={'progress': 50, 'status': 'Building PDF content'})
        
        # Generate the PDF
        pdf_bytes = generate_career_report(
            user_name=user_name,
            user_skills=user_skills,
            recommendations=recommendations,
            include_roadmap=include_roadmap,
            include_skill_gap=include_skill_gap
        )
        
        self.update_state(state='PROGRESS', meta={'progress': 90, 'status': 'Encoding PDF'})
        
        # Encode as base64 for JSON transport
        pdf_base64 = base64.b64encode(pdf_bytes).decode('utf-8')
        
        logger.info(f"Report generated successfully, size: {len(pdf_bytes)} bytes")
        
        return {
            "pdf_base64": pdf_base64,
            "filename": f"career_report_{user_name.replace(' ', '_').lower()}.pdf",
            "size_bytes": len(pdf_bytes),
            "status": "completed"
        }
        
    except Exception as e:
        logger.error(f"Report generation failed: {e}")
        raise self.retry(exc=e, countdown=5, max_retries=2)
