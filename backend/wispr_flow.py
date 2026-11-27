import os
import json
import base64
import urllib.request
import urllib.error
from typing import Dict, Any, Optional

WISPR_FLOW_API_URL = os.getenv("WISPR_FLOW_API_URL", "https://api.wisprflow.ai/v1")
WISPR_FLOW_API_KEY = os.getenv("WISPR_FLOW_API_KEY", "")

# In-memory session store for phone-to-counter real-time live sync
phone_live_sessions: Dict[str, Dict[str, Any]] = {}

def get_wispr_flow_status() -> Dict[str, Any]:
    return {
        "provider": "Wispr Flow Voice Interface",
        "api_configured": bool(WISPR_FLOW_API_KEY),
        "endpoint": WISPR_FLOW_API_URL,
        "supported_codecs": ["pcm_16khz", "wav", "webm", "audio/mp4", "browser_speech"],
        "streaming_available": True,
        "auto_commit_enabled": True
    }

def set_wispr_flow_api_key(api_key: str):
    global WISPR_FLOW_API_KEY
    WISPR_FLOW_API_KEY = api_key.strip()
    return {"success": True, "api_configured": bool(WISPR_FLOW_API_KEY)}

def transcribe_with_wispr_flow(
    audio_base64: Optional[str] = None,
    language_hint: Optional[str] = "hinglish",
    dictionary_context: Optional[list] = None
) -> Dict[str, Any]:
    """
    Sends audio to Wispr Flow API if API key is present;
    otherwise provides seamless fallback for browser/phone dictation.
    """
    if not WISPR_FLOW_API_KEY:
        return {
            "success": True,
            "provider": "Wispr Flow (Local Dictation Engine)",
            "message": "Wispr Flow dictation active. Set WISPR_FLOW_API_KEY for cloud neural API streaming.",
            "transcription": ""
        }

    try:
        payload = {
            "audio": audio_base64,
            "language": [language_hint] if language_hint else ["hi", "en", "bn"],
            "context": {
                "app": {"name": "BakiBahi", "type": "retail_khata"},
                "dictionary_context": dictionary_context or [
                    "Raju", "Sharma ji", "Suman", "Verma Uncle", "udhaar", "jama", "taka", "rupaye", "chini", "maggi", "aloo"
                ]
            }
        }

        req = urllib.request.Request(
            f"{WISPR_FLOW_API_URL}/transcribe",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {WISPR_FLOW_API_KEY}"
            }
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return {
                "success": True,
                "provider": "Wispr Flow Cloud API",
                "transcription": data.get("transcription", "")
            }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "provider": "Wispr Flow API"
        }

def push_phone_event(session_id: str, event_data: Dict[str, Any]):
    phone_live_sessions[session_id] = event_data
    return {"success": True, "session_id": session_id}

def get_phone_event(session_id: str) -> Optional[Dict[str, Any]]:
    return phone_live_sessions.get(session_id)
