"""
Prompt Builder — the core engine that assembles the final optimized prompts.

Generates three variants:
  - short: Concise, minimal prompt
  - detailed: Full context, constraints, and instructions
  - expert: Professional-grade with role, context, format, and edge cases

Also supports formatting as: plain | json | xml
"""

import json
import re
from typing import Dict
from backend.services.ai_service import generate_text, generate_json_text

SYSTEM_PROMPT = """You are a world-class prompt engineer with deep expertise across all AI systems.
Your prompts consistently produce the best possible AI outputs.
You understand the nuances of different prompting strategies and apply them precisely."""

STRATEGY_INSTRUCTIONS: Dict[str, str] = {
    "direct": "Write a clear, direct instruction. No fluff. State exactly what needs to be done and what the output should be.",
    "role_based": "Start by assigning the AI a specific expert role (e.g., 'Act as a...'). Include the role's expertise and perspective. Then give the task.",
    "structured": "Use clear sections with headers. Include: Context, Task, Output Format, Constraints, and any Examples needed.",
    "reasoning": "Use chain-of-thought structure. Ask the AI to think step by step, show reasoning, and explain decisions before giving the final answer.",
    "multi_step": "Break the task into numbered sequential steps. Each step should have a clear input, process, and output. Use 'First...', 'Then...', 'Finally...' structure.",
    "context_heavy": "Provide rich background context, domain knowledge, constraints, and edge cases. Make the AI fully aware of the environment before giving the task.",
    "agentic": "Frame as an autonomous agent workflow. Define tools available, decision criteria, success conditions, and escalation paths. Use action-observation-decision format.",
}


async def build_prompts(
    user_input: str,
    domain: str,
    strategy: str,
    context_answers: str = "",
    conversation_context: str = "",
) -> Dict[str, str]:
    """
    Generate three prompt variants: short, detailed, and expert.

    Args:
        user_input: Original user request
        domain: Detected task domain
        strategy: Selected prompt strategy
        context_answers: User's answers to clarifying questions
        conversation_context: Full conversation history

    Returns:
        Dict with keys: short, detailed, expert
    """
    full_context = f"Task: {user_input}"
    if context_answers:
        full_context += f"\n\nUser-provided context:\n{context_answers}"
    if conversation_context:
        full_context += f"\n\nConversation history:\n{conversation_context}"

    strategy_instruction = STRATEGY_INSTRUCTIONS.get(strategy, STRATEGY_INSTRUCTIONS["direct"])

    prompt = f"""You are a professional prompt engineer. Generate three optimized prompt variants.

TASK INFORMATION:
{full_context}

DOMAIN: {domain}
STRATEGY: {strategy}
STRATEGY GUIDANCE: {strategy_instruction}

Generate exactly 3 prompt variants:

1. SHORT variant: A concise 1-3 sentence prompt. Captures the essential instruction. Useful for quick tasks.

2. DETAILED variant: A full prompt (5-10 sentences or structured sections). Includes context, clear instructions, output format, and any constraints. This is the most practical version.

3. EXPERT variant: A professional-grade prompt (10-20 sentences). Uses the {strategy} strategy fully. Includes role assignment (if applicable), rich context, explicit output format with examples, quality criteria, constraints, and edge case handling. This is the most powerful version.

Return ONLY a JSON object with exactly this structure:
{{
  "short": "< short prompt text here >",
  "detailed": "< detailed prompt text here >",
  "expert": "< expert prompt text here >"
}}

IMPORTANT: Each prompt must be ready to paste directly into an AI tool. Make them high quality."""

    try:
        raw = await generate_json_text(prompt, system_instruction=SYSTEM_PROMPT)
        raw = re.sub(r"```(?:json)?\s*", "", raw).strip().rstrip("```").strip()
        data = json.loads(raw)

        return {
            "short": data.get("short", "").strip(),
            "detailed": data.get("detailed", "").strip(),
            "expert": data.get("expert", "").strip(),
        }

    except Exception as e:
        # Fallback: generate a single prompt and derive variants
        fallback = await _generate_fallback_prompt(user_input, domain, strategy)
        return {
            "short": fallback[:200] + "..." if len(fallback) > 200 else fallback,
            "detailed": fallback,
            "expert": fallback,
        }


async def _generate_fallback_prompt(user_input: str, domain: str, strategy: str) -> str:
    """Fallback single-shot prompt generation."""
    strategy_instruction = STRATEGY_INSTRUCTIONS.get(strategy, STRATEGY_INSTRUCTIONS["direct"])

    prompt = f"""Generate an optimized AI prompt for this task:
"{user_input}"

Domain: {domain}
Strategy: {strategy_instruction}

Write a clear, detailed, actionable prompt ready to use in any AI tool."""

    return await generate_text(prompt, system_instruction=SYSTEM_PROMPT)


def format_as_json(variants: Dict[str, str], domain: str, strategy: str) -> str:
    """Format prompt variants as structured JSON."""
    output = {
        "prompt_architect": {
            "domain": domain,
            "strategy": strategy,
            "variants": {
                "short": variants.get("short", ""),
                "detailed": variants.get("detailed", ""),
                "expert": variants.get("expert", ""),
            },
            "usage_notes": {
                "short": "Use for quick tasks or when token limits are tight",
                "detailed": "Recommended for most use cases",
                "expert": "Use for complex tasks requiring maximum quality",
            },
        }
    }
    return json.dumps(output, indent=2)


def format_as_xml(variants: Dict[str, str], domain: str, strategy: str) -> str:
    """Format prompt variants as XML."""

    def escape_xml(text: str) -> str:
        return (
            text.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace('"', "&quot;")
            .replace("'", "&apos;")
        )

    short = escape_xml(variants.get("short", ""))
    detailed = escape_xml(variants.get("detailed", ""))
    expert = escape_xml(variants.get("expert", ""))

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<prompt_architect>
  <metadata>
    <domain>{domain}</domain>
    <strategy>{strategy}</strategy>
  </metadata>
  <variants>
    <short>
      <![CDATA[{variants.get("short", "")}]]>
    </short>
    <detailed>
      <![CDATA[{variants.get("detailed", "")}]]>
    </detailed>
    <expert>
      <![CDATA[{variants.get("expert", "")}]]>
    </expert>
  </variants>
</prompt_architect>"""
