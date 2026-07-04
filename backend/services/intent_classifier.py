"""
Intent Classifier — detects the task domain from the user's raw input.

Domains: research | coding | writing | analysis | planning | automation | creative | business | education | general
"""

import json
import re
from typing import Tuple
from backend.services.ai_service import generate_json_text

SYSTEM_PROMPT = """You are an intent classification engine for a prompt engineering assistant.
Your job is to analyze user input and classify it into one of the following task domains.
Return ONLY valid JSON, nothing else."""

DOMAINS = [
    "research",
    "coding",
    "writing",
    "analysis",
    "planning",
    "automation",
    "creative",
    "business",
    "education",
    "general",
]

DOMAIN_DESCRIPTIONS = {
    "research": "Academic research, literature review, finding sources, surveys, scientific topics",
    "coding": "Programming, debugging, code generation, software architecture, algorithms",
    "writing": "Blog posts, essays, articles, emails, reports, copywriting, content creation",
    "analysis": "Data analysis, insights, trends, comparisons, evaluation, decision support",
    "planning": "Project planning, schedules, roadmaps, goals, strategies, timelines",
    "automation": "Workflow automation, scripts, pipelines, AI agents, process optimization",
    "creative": "Storytelling, brainstorming, ideation, creative writing, design concepts",
    "business": "Business proposals, marketing, presentations, sales, strategy, operations",
    "education": "Teaching, lesson plans, explanations, tutoring, study guides, learning",
    "general": "General-purpose or multi-domain tasks not fitting the above",
}


async def classify_intent(user_input: str) -> Tuple[str, float, str]:
    """
    Classify the intent of the user's input.

    Returns:
        Tuple of (domain, confidence, reasoning)
    """
    domain_list = "\n".join(
        [f'  "{d}": "{DOMAIN_DESCRIPTIONS[d]}"' for d in DOMAINS]
    )

    prompt = f"""Analyze the following user task description and classify it.

User input:
"{user_input}"

Available domains:
{domain_list}

Return a JSON object with exactly these fields:
{{
  "domain": "<one of the domain keys above>",
  "confidence": <float between 0.0 and 1.0>,
  "reasoning": "<one sentence explaining why>"
}}

Return ONLY the JSON object, no other text."""

    try:
        raw = await generate_json_text(prompt, system_instruction=SYSTEM_PROMPT)
        # Strip markdown code fences if present
        raw = re.sub(r"```(?:json)?\s*", "", raw).strip().rstrip("```").strip()
        data = json.loads(raw)

        domain = data.get("domain", "general")
        if domain not in DOMAINS:
            domain = "general"

        confidence = float(data.get("confidence", 0.8))
        reasoning = data.get("reasoning", "")
        return domain, confidence, reasoning

    except Exception:
        # Fallback: simple keyword matching
        return _keyword_classify(user_input)


def _keyword_classify(text: str) -> Tuple[str, float, str]:
    """Fallback keyword-based classifier when AI is unavailable."""
    text_lower = text.lower()

    keyword_map = {
        "coding": ["code", "program", "function", "bug", "debug", "api", "algorithm", "python", "javascript"],
        "research": ["research", "paper", "study", "literature", "academic", "journal", "survey", "seminar"],
        "writing": ["write", "blog", "article", "essay", "email", "report", "content", "copy"],
        "analysis": ["analyze", "analysis", "data", "trend", "compare", "evaluate", "insight"],
        "planning": ["plan", "schedule", "roadmap", "timeline", "strategy", "goal", "project"],
        "automation": ["automate", "workflow", "pipeline", "script", "agent", "process"],
        "creative": ["story", "creative", "brainstorm", "idea", "design", "imagine"],
        "business": ["business", "marketing", "sales", "proposal", "presentation", "brand"],
        "education": ["teach", "learn", "lesson", "explain", "tutor", "student", "course"],
    }

    scores = {domain: 0 for domain in keyword_map}
    for domain, keywords in keyword_map.items():
        for kw in keywords:
            if kw in text_lower:
                scores[domain] += 1

    best = max(scores, key=scores.get)
    if scores[best] == 0:
        return "general", 0.5, "No strong domain signals detected"

    return best, 0.7, f"Matched keywords for {best} domain"
