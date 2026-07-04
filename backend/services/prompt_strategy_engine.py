"""
Prompt Strategy Engine — selects the optimal prompt engineering strategy
based on task domain, complexity, and context.

Strategies:
  - direct: Simple, one-shot instruction prompt
  - role_based: Give the AI a specific role/persona
  - structured: Use sections/headings for organized output
  - reasoning: Chain-of-thought, step-by-step reasoning
  - multi_step: Break into sequential subtasks
  - context_heavy: Rich background context + detailed instructions
  - agentic: Multi-tool, autonomous workflow style
"""

import json
import re
from typing import Tuple, Dict
from backend.services.ai_service import generate_json_text

SYSTEM_PROMPT = """You are a prompt engineering expert.
Your job is to select the most effective prompting strategy for a given task.
Return ONLY valid JSON, nothing else."""

STRATEGIES: Dict[str, str] = {
    "direct": "Simple, clear instruction. Best for straightforward tasks with obvious outputs.",
    "role_based": "Assign the AI a specific expert role. Best for tasks requiring domain expertise or perspective.",
    "structured": "Use sections, headings, and bullet points. Best for reports, analyses, and organized content.",
    "reasoning": "Chain-of-thought with step-by-step breakdown. Best for complex problems requiring logic.",
    "multi_step": "Decompose into sequential subtasks. Best for large, multi-phase projects.",
    "context_heavy": "Rich background + detailed constraints. Best for specialized or technical domains.",
    "agentic": "Multi-tool, autonomous workflow with decision points. Best for automation and pipelines.",
}

# Domain → recommended strategy mapping
DOMAIN_STRATEGY_MAP: Dict[str, str] = {
    "research": "structured",
    "coding": "role_based",
    "writing": "role_based",
    "analysis": "reasoning",
    "planning": "multi_step",
    "automation": "agentic",
    "creative": "role_based",
    "business": "structured",
    "education": "context_heavy",
    "general": "direct",
}


async def select_strategy(
    user_input: str,
    domain: str,
    context_answers: str = "",
) -> Tuple[str, str]:
    """
    Select the optimal prompt strategy for the task.

    Args:
        user_input: Original user request + clarification answers
        domain: Detected intent domain
        context_answers: User's answers to clarifying questions

    Returns:
        Tuple of (strategy_name, explanation)
    """
    full_context = user_input
    if context_answers:
        full_context += f"\n\nAdditional context from user:\n{context_answers}"

    strategy_list = "\n".join(
        [f'  "{k}": "{v}"' for k, v in STRATEGIES.items()]
    )

    prompt = f"""You are selecting the best prompt engineering strategy for a user task.

Task description:
"{full_context}"

Detected domain: {domain}

Available strategies:
{strategy_list}

Select the single best strategy for this task.

Return JSON:
{{
  "strategy": "<strategy key>",
  "explanation": "<one sentence why this strategy fits best>",
  "complexity": "<simple|moderate|complex>"
}}

Return ONLY the JSON, no other text."""

    try:
        raw = await generate_json_text(prompt, system_instruction=SYSTEM_PROMPT)
        raw = re.sub(r"```(?:json)?\s*", "", raw).strip().rstrip("```").strip()
        data = json.loads(raw)

        strategy = data.get("strategy", "")
        if strategy not in STRATEGIES:
            strategy = DOMAIN_STRATEGY_MAP.get(domain, "direct")

        explanation = data.get("explanation", STRATEGIES.get(strategy, ""))
        return strategy, explanation

    except Exception:
        # Fallback to domain mapping
        strategy = DOMAIN_STRATEGY_MAP.get(domain, "direct")
        return strategy, STRATEGIES.get(strategy, "")


def get_strategy_description(strategy: str) -> str:
    """Get human-readable description for a strategy."""
    return STRATEGIES.get(strategy, "Direct instruction prompt")
