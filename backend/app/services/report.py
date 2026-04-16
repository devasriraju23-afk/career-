"""
PDF Report Generation Service.
Creates a professional career analysis report using ReportLab.
"""
import io
import logging
from typing import List, Dict
from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

logger = logging.getLogger(__name__)


def generate_career_report(
    user_name: str,
    user_skills: List[str],
    recommendations: List[Dict],
    include_roadmap: bool = True,
    include_skill_gap: bool = True
) -> bytes:
    """
    Generate a PDF career analysis report.
    
    Args:
        user_name: User's display name
        user_skills: User's current skills
        recommendations: Career recommendations from AI engine
        include_roadmap: Whether to include learning roadmap
        include_skill_gap: Whether to include skill gap analysis
    
    Returns:
        PDF content as bytes
    """
    buffer = io.BytesIO()
    
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=0.75 * inch,
        leftMargin=0.75 * inch,
        topMargin=1 * inch,
        bottomMargin=0.75 * inch
    )
    
    # Define custom styles
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Title'],
        fontSize=24,
        textColor=colors.HexColor('#0F172A'),
        spaceAfter=6,
        fontName='Helvetica-Bold'
    )
    
    subtitle_style = ParagraphStyle(
        'Subtitle',
        parent=styles['Normal'],
        fontSize=12,
        textColor=colors.HexColor('#64748B'),
        spaceAfter=20,
        alignment=TA_CENTER
    )
    
    section_header_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading1'],
        fontSize=14,
        textColor=colors.HexColor('#1E40AF'),
        spaceBefore=16,
        spaceAfter=8,
        fontName='Helvetica-Bold',
        borderPad=4
    )
    
    career_title_style = ParagraphStyle(
        'CareerTitle',
        parent=styles['Heading2'],
        fontSize=13,
        textColor=colors.HexColor('#0F172A'),
        spaceBefore=12,
        spaceAfter=4,
        fontName='Helvetica-Bold'
    )
    
    body_style = ParagraphStyle(
        'BodyText',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#374151'),
        spaceAfter=6,
        leading=14
    )
    
    small_style = ParagraphStyle(
        'SmallText',
        parent=styles['Normal'],
        fontSize=9,
        textColor=colors.HexColor('#6B7280'),
        spaceAfter=4
    )
    
    story = []
    
    # ── Header ────────────────────────────────────────────────────────────────
    story.append(Spacer(1, 0.2 * inch))
    story.append(Paragraph("🎯 Career Intelligence Report", title_style))
    story.append(Paragraph(
        f"Prepared for: <b>{user_name}</b> | Generated: {datetime.now().strftime('%B %d, %Y')}",
        subtitle_style
    ))
    story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#1E40AF')))
    story.append(Spacer(1, 0.2 * inch))
    
    # ── Executive Summary ─────────────────────────────────────────────────────
    story.append(Paragraph("Executive Summary", section_header_style))
    
    if recommendations:
        top = recommendations[0]
        summary = (
            f"Based on analysis of your <b>{len(user_skills)}</b> documented skills, "
            f"our AI engine identified <b>{len(recommendations)}</b> strong career matches. "
            f"Your highest match is <b>{top['role']}</b> at <b>{top['match_percentage']}%</b> compatibility. "
            f"This report provides detailed recommendations, skill gap analysis, and learning roadmaps."
        )
    else:
        summary = "No career recommendations could be generated. Please add more skills to your profile."
    
    story.append(Paragraph(summary, body_style))
    story.append(Spacer(1, 0.15 * inch))
    
    # ── Current Skills Summary ────────────────────────────────────────────────
    story.append(Paragraph("Your Current Skills", section_header_style))
    
    if user_skills:
        # Create a skills grid (4 columns)
        skills_data = []
        row = []
        for i, skill in enumerate(sorted(user_skills)):
            row.append(Paragraph(f"✓ {skill}", body_style))
            if len(row) == 4:
                skills_data.append(row)
                row = []
        if row:
            while len(row) < 4:
                row.append(Paragraph("", body_style))
            skills_data.append(row)
        
        if skills_data:
            skills_table = Table(skills_data, colWidths=[1.7 * inch] * 4)
            skills_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F0F9FF')),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E0F2FE')),
                ('ROWBACKGROUNDS', (0, 0), (-1, -1), [
                    colors.HexColor('#F0F9FF'), colors.HexColor('#E0F2FE')
                ]),
                ('PADDING', (0, 0), (-1, -1), 8),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            story.append(skills_table)
    else:
        story.append(Paragraph("No skills recorded.", small_style))
    
    story.append(Spacer(1, 0.2 * inch))
    
    # ── Career Recommendations ────────────────────────────────────────────────
    story.append(Paragraph("Top Career Recommendations", section_header_style))
    
    rank_colors = ['#10B981', '#3B82F6', '#8B5CF6']
    rank_labels = ['🥇 Best Match', '🥈 Strong Match', '🥉 Good Match']
    
    for idx, career in enumerate(recommendations):
        rank_color = rank_colors[idx] if idx < len(rank_colors) else '#6B7280'
        rank_label = rank_labels[idx] if idx < len(rank_labels) else f'#{idx+1} Match'
        
        # Career header with match percentage
        header_data = [[
            Paragraph(
                f"<b>{career['role']}</b>  <font color='#64748B' size='10'>({career['category']})</font>",
                career_title_style
            ),
            Paragraph(
                f"<font color='{rank_color}'><b>{career['match_percentage']}%</b></font><br/>"
                f"<font size='8' color='#64748B'>{rank_label}</font>",
                ParagraphStyle('right', parent=styles['Normal'], alignment=TA_RIGHT, fontSize=16)
            )
        ]]
        
        header_table = Table(header_data, colWidths=[4.5 * inch, 2.5 * inch])
        header_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F8FAFC')),
            ('PADDING', (0, 0), (-1, -1), 10),
            ('LINEBELOW', (0, 0), (-1, -1), 1, colors.HexColor(rank_color)),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        story.append(header_table)
        
        # Description
        story.append(Paragraph(career['description'], body_style))
        
        # Salary & Growth
        meta_data = [[
            Paragraph(f"💰 <b>Salary:</b> {career['avg_salary']}", body_style),
            Paragraph(f"📈 <b>Growth Rate:</b> {career['growth_rate']}", body_style),
        ]]
        meta_table = Table(meta_data, colWidths=[3.5 * inch, 3.5 * inch])
        meta_table.setStyle(TableStyle([
            ('PADDING', (0, 0), (-1, -1), 4),
        ]))
        story.append(meta_table)
        
        # Skill Gap Analysis (per career)
        if include_skill_gap:
            gap_content = []
            
            if career['matching_skills']:
                gap_content.append(Paragraph(
                    f"<b>✅ Matching Skills:</b> {', '.join(career['matching_skills'])}",
                    ParagraphStyle('green', parent=styles['Normal'], fontSize=9,
                                   textColor=colors.HexColor('#065F46'), spaceAfter=4)
                ))
            
            if career['missing_skills']:
                gap_content.append(Paragraph(
                    f"<b>❌ Missing Skills:</b> {', '.join(career['missing_skills'])}",
                    ParagraphStyle('red', parent=styles['Normal'], fontSize=9,
                                   textColor=colors.HexColor('#991B1B'), spaceAfter=4)
                ))
            
            if gap_content:
                gap_data = [[item] for item in gap_content]
                gap_table = Table(gap_data, colWidths=[7 * inch])
                gap_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#FAFAFA')),
                    ('PADDING', (0, 0), (-1, -1), 8),
                    ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#E5E7EB')),
                ]))
                story.append(gap_table)
        
        # Learning Roadmap
        if include_roadmap and career.get('roadmap'):
            story.append(Paragraph("📍 Learning Roadmap:", 
                ParagraphStyle('roadmap_header', parent=styles['Normal'],
                               fontSize=10, fontName='Helvetica-Bold',
                               textColor=colors.HexColor('#1E40AF'),
                               spaceBefore=8, spaceAfter=4)))
            
            roadmap_data = []
            for step_idx, step in enumerate(career['roadmap'], 1):
                roadmap_data.append([
                    Paragraph(f"<b>{step_idx}</b>", 
                        ParagraphStyle('step_num', parent=styles['Normal'],
                                       fontSize=9, alignment=TA_CENTER,
                                       textColor=colors.white)),
                    Paragraph(step, small_style)
                ])
            
            roadmap_table = Table(roadmap_data, colWidths=[0.3 * inch, 6.7 * inch])
            roadmap_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#1E40AF')),
                ('BACKGROUND', (1, 0), (1, -1), colors.HexColor('#EFF6FF')),
                ('ROWBACKGROUNDS', (1, 0), (1, -1), [
                    colors.HexColor('#EFF6FF'), colors.HexColor('#DBEAFE')
                ]),
                ('PADDING', (0, 0), (-1, -1), 6),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#BFDBFE')),
            ]))
            story.append(roadmap_table)
        
        story.append(Spacer(1, 0.2 * inch))
    
    # ── Footer ────────────────────────────────────────────────────────────────
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E5E7EB')))
    story.append(Spacer(1, 0.1 * inch))
    story.append(Paragraph(
        f"Generated by Career AI Platform | {datetime.now().strftime('%Y-%m-%d %H:%M')} UTC",
        ParagraphStyle('footer', parent=styles['Normal'],
                       fontSize=8, textColor=colors.HexColor('#9CA3AF'),
                       alignment=TA_CENTER)
    ))
    
    # Build PDF
    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    
    return pdf_bytes
