"""
Conversation Orchestrator — manages the full AI conversation pipeline.

Pipeline:
1. Receive user message
2. Classify intent
3. Decide if clarification is needed
4. Generate clarifying questions OR proceed to prompt generation
5. On sufficient context: select strategy → build prompt variants
6. Return appropriate response
"""

from typing import List, Dict, Optional, Tuple
from backend.services.intent_classifier import classify_intent
from backend.services.clarification_engine import (
    generate_clarifying_questions,
    should_ask_clarification,
)
from backend.services.prompt_strategy_engine import select_strategy
from backend.services.prompt_builder import build_prompts

CLARIFICATION_MARKER = "[CLARIFICATION_NEEDED]"
PROMPT_READY_MARKER = "[PROMPT_READY]"


async def process_message(
    user_message: str,
    conversation_history: List[Dict],
    clarification_round: int = 0,
) -> Dict:
    """
    Process a user message through the full AI pipeline.

    Args:
        user_message: Current user message
        conversation_history: Full conversation history as list of {role, content}
        clarification_round: How many clarification rounds have occurred (0 = first message)

    Returns:
        Dict with:
          - type: "clarification" | "prompt_output" | "chat"
          - content: Response text to display
          - intent: Detected domain (if classified)
          - strategy: Selected strategy (if prompt was generated)
          - variants: {short, detailed, expert} (if prompt generated)
    """
    # Build context string from history
    context_str = _build_context_string(conversation_history)

    # Step 1: Classify intent (always on first message, cache after)
    domain, confidence, reasoning = await classify_intent(
        _extract_initial_request(conversation_history) or user_message
    )

    # Step 2: Determine if we need clarification
    # - First message AND short input → ask clarification
    # - Already asked once → proceed to generation
    # - User explicitly says "generate" / "that's all" → proceed
    should_clarify = (
        clarification_round == 0
        and await should_ask_clarification(user_message, domain)
        and not _user_wants_direct_generation(user_message)
    )

    if should_clarify:
        questions = await generate_clarifying_questions(
            user_message,
            domain,
            conversation_history,
            max_questions=3,
        )
        formatted_questions = _format_clarification_response(domain, questions)
        return {
            "type": "clarification",
            "content": formatted_questions,
            "intent": domain,
            "strategy": None,
            "variants": None,
        }

    # Step 3: Generate prompts
    # Gather all context from conversation
    full_context = _extract_full_context(user_message, conversation_history)

    # Select strategy
    strategy, strategy_explanation = await select_strategy(
        full_context["task"],
        domain,
        context_answers=full_context["answers"],
    )

    # Build prompt variants
    variants = await build_prompts(
        user_input=full_context["task"],
        domain=domain,
        strategy=strategy,
        context_answers=full_context["answers"],
        conversation_context=context_str,
    )

    response_text = _format_prompt_output_message(strategy, strategy_explanation, domain)

    return {
        "type": "prompt_output",
        "content": response_text,
        "intent": domain,
        "strategy": strategy,
        "variants": variants,
    }


def _extract_initial_request(history: List[Dict]) -> Optional[str]:
    """Get the first user message in the conversation."""
    for msg in history:
        if msg.get("role") == "user":
            return msg.get("content", "")
    return None


def _extract_full_context(current_message: str, history: List[Dict]) -> Dict:
    """Extract task and answers from conversation history."""
    task = ""
    answers_parts = []

    # First user message = the main task
    for msg in history:
        if msg.get("role") == "user":
            task = msg.get("content", "")
            break

    # Subsequent user messages = answers to clarifying questions
    user_messages = [m for m in history if m.get("role") == "user"]
    if len(user_messages) > 1:
        for msg in user_messages[1:]:
            answers_parts.append(msg.get("content", ""))

    # Include current message if it's an answer (not the first)
    if history and current_message not in [history[0].get("content", "")]:
        answers_parts.append(current_message)

    return {
        "task": task or current_message,
        "answers": "\n".join(answers_parts) if answers_parts else "",
    }


def _build_context_string(history: List[Dict]) -> str:
    """Build a readable context string from conversation history."""
    return "\n".join(
        [f"{m['role'].upper()}: {m['content']}" for m in history[-10:]]
    )


def _user_wants_direct_generation(message: str) -> bool:
    """Check if user explicitly wants to skip clarification."""
    trigger_phrases = [
        "generate", "create the prompt", "make the prompt", "just generate",
        "skip", "proceed", "go ahead", "that's all", "that is all",
        "no more questions", "just do it", "create it now",
    ]
    msg_lower = message.lower()
    return any(phrase in msg_lower for phrase in trigger_phrases)


def _format_clarification_response(domain: str, questions: List[str]) -> str:
    """Format clarifying questions into a friendly message."""
    domain_label = domain.replace("_", " ").title()
    intro = (
        f"I've identified this as a **{domain_label}** task. "
        "To generate the most effective prompt for you, I have a few quick questions:\n\n"
    )
    numbered = "\n".join([f"{i+1}. {q}" for i, q in enumerate(questions)])
    outro = (
        "\n\nFeel free to answer all of them in one message, "
        "or type **'generate'** if you'd like me to proceed with what I have!"
    )
    return intro + numbered + outro


def _format_prompt_output_message(strategy: str, explanation: str, domain: str) -> str:
    """Format the message that accompanies the generated prompts."""
    strategy_label = strategy.replace("_", " ").title()
    domain_label = domain.replace("_", " ").title()
    return (
        f"✅ I've generated your optimized prompts using the **{strategy_label}** strategy.\n\n"
        f"**Why this strategy?** {explanation}\n\n"
        f"**Domain detected:** {domain_label}\n\n"
        "You'll find **3 variants** below — Short, Detailed, and Expert. "
        "Choose the one that best fits your needs, or copy and customize any of them!"
    )
