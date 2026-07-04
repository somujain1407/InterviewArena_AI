"""
Clarification Engine — generates targeted follow-up questions to fill
information gaps before prompt generation.
"""

import json
import re
from typing import List, Dict
from backend.services.ai_service import generate_json_text

SYSTEM_PROMPT = """You are a prompt engineering consultant.
Your job is to ask smart, targeted clarifying questions to gather the missing context
needed to generate the perfect AI prompt.
Return ONLY valid JSON, nothing else."""

# Domain-specific question templates for quick fallback
DOMAIN_QUESTIONS: Dict[str, List[str]] = {
    "research": [
        "What level is this research for (undergraduate, postgraduate, professional)?",
        "What sources do you prefer — academic papers, industry reports, or both?",
        "Do you need recent sources (last 2–3 years) or a comprehensive historical overview?",
        "What output format do you need — literature review, annotated bibliography, summary?",
    ],
    "coding": [
        "Which programming language or framework should this be in?",
        "What is the experience level of the target audience (beginner, intermediate, expert)?",
        "Do you need working code, explanations only, or both?",
        "Are there any specific constraints — performance, security, compatibility?",
    ],
    "writing": [
        "Who is the target audience for this content?",
        "What tone do you prefer — formal, conversational, persuasive, informative?",
        "What is the approximate desired length?",
        "Are there any specific sections or structure requirements?",
    ],
    "analysis": [
        "What type of analysis is needed — descriptive, comparative, predictive, evaluative?",
        "What data or information sources should the analysis draw from?",
        "What decisions or actions should this analysis support?",
        "What format should the output be in — report, dashboard, bullet points?",
    ],
    "planning": [
        "What is the project scale — individual, team, or organizational?",
        "What is the timeframe or deadline?",
        "What are the key constraints — budget, resources, dependencies?",
        "What level of detail is needed — high-level roadmap or detailed task breakdown?",
    ],
    "automation": [
        "What tools or platforms are involved in this workflow?",
        "What is the trigger for this automation — scheduled, event-driven, manual?",
        "What are the inputs and expected outputs?",
        "Are there error handling or retry requirements?",
    ],
    "creative": [
        "What genre or style do you prefer?",
        "Who is the intended audience?",
        "Are there any themes, constraints, or references to follow?",
        "What length or format is expected?",
    ],
    "business": [
        "Who is the target audience — internal team, clients, investors?",
        "What is the primary goal — inform, persuade, propose, or report?",
        "What industry or sector is this for?",
        "What format is needed — slide deck, document, email, proposal?",
    ],
    "education": [
        "What is the learner's level — beginner, intermediate, advanced?",
        "How long should the lesson or explanation be?",
        "What learning outcome should be achieved?",
        "Should it include examples, exercises, or assessments?",
    ],
    "general": [
        "What is the main goal you want to achieve?",
        "Who will be using the output of this prompt?",
        "Are there any specific constraints or requirements?",
        "What format should the output be in?",
    ],
}


async def generate_clarifying_questions(
    user_input: str,
    domain: str,
    conversation_history: List[Dict] = None,
    max_questions: int = 3,
) -> List[str]:
    """
    Generate targeted clarifying questions based on the user's input and detected domain.

    Args:
        user_input: The user's original message
        domain: Detected intent domain
        conversation_history: Previous messages for context
        max_questions: Maximum number of questions to return

    Returns:
        List of question strings
    """
    history_text = ""
    if conversation_history:
        history_text = "\n".join(
            [f"{m['role'].upper()}: {m['content']}" for m in conversation_history[-6:]]
        )

    prompt = f"""You are analyzing a user's request to generate the best AI prompt for their task.

User's task description:
"{user_input}"

Detected task domain: {domain}

Previous conversation:
{history_text or "None"}

Generate {max_questions} targeted clarifying questions to gather missing context.
Focus on what is UNKNOWN or AMBIGUOUS in their request.
Do NOT ask about things already mentioned.
Questions should be specific, practical, and directly useful for prompt generation.

Return a JSON object:
{{
  "questions": [
    "Question 1?",
    "Question 2?",
    "Question 3?"
  ],
  "reasoning": "Brief explanation of why these questions are important"
}}

Return ONLY the JSON, no other text."""

    try:
        raw = await generate_json_text(prompt, system_instruction=SYSTEM_PROMPT)
        raw = re.sub(r"```(?:json)?\s*", "", raw).strip().rstrip("```").strip()
        data = json.loads(raw)
        questions = data.get("questions", [])
        return questions[:max_questions]
    except Exception:
        # Fallback to domain templates
        templates = DOMAIN_QUESTIONS.get(domain, DOMAIN_QUESTIONS["general"])
        return templates[:max_questions]


async def should_ask_clarification(user_input: str, domain: str) -> bool:
    """
    Determine if the input has enough context or needs clarification.
    Returns True if we should ask questions, False if we can generate directly.
    """
    # Simple heuristic: short inputs (< 50 words) usually need clarification
    word_count = len(user_input.split())
    if word_count < 20:
        return True
    if word_count > 80:
        return False  # Detailed input — generate directly

    # For medium-length inputs, check for key context markers
    has_audience = any(w in user_input.lower() for w in ["for", "audience", "users", "students", "team", "clients"])
    has_format = any(w in user_input.lower() for w in ["format", "json", "report", "essay", "code", "list"])
    has_goal = any(w in user_input.lower() for w in ["goal", "objective", "want", "need", "achieve", "help"])

    context_score = sum([has_audience, has_format, has_goal])
    return context_score < 2
