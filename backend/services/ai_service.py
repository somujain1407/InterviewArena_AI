import google.generativeai as genai
from dotenv import load_dotenv
import os
import asyncio
from typing import Optional

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# Configure the Gemini client
if GEMINI_API_KEY and GEMINI_API_KEY != "your_gemini_api_key_here":
    genai.configure(api_key=GEMINI_API_KEY)


def get_model(model_name: str = "gemini-1.5-flash"):
    """Get a configured Gemini model."""
    return genai.GenerativeModel(
        model_name=model_name,
        generation_config={
            "temperature": 0.7,
            "top_p": 0.9,
            "max_output_tokens": 2048,
        },
        safety_settings=[
            {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_NONE"},
            {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_NONE"},
            {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_NONE"},
            {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_NONE"},
        ],
    )


async def generate_text(prompt: str, system_instruction: Optional[str] = None) -> str:
    """
    Async wrapper around Gemini generation.
    Runs the blocking SDK call in a thread pool.
    """
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
        raise ValueError(
            "GEMINI_API_KEY is not configured. "
            "Please add your API key to backend/.env"
        )

    def _generate():
        model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            generation_config={
                "temperature": 0.7,
                "top_p": 0.9,
                "max_output_tokens": 2048,
            },
            system_instruction=system_instruction or "",
        )
        response = model.generate_content(prompt)
        return response.text

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _generate)


async def generate_json_text(prompt: str, system_instruction: Optional[str] = None) -> str:
    """Generate text that should be JSON — uses lower temperature for determinism."""
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
        raise ValueError("GEMINI_API_KEY is not configured.")

    def _generate():
        model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            generation_config={
                "temperature": 0.3,
                "top_p": 0.8,
                "max_output_tokens": 2048,
            },
            system_instruction=system_instruction or "",
        )
        response = model.generate_content(prompt)
        return response.text

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _generate)
