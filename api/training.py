import json
from pathlib import Path

from fastapi import APIRouter, HTTPException

router = APIRouter()

BASE_DIR = Path(__file__).resolve().parent.parent
HISTORY_PATH = BASE_DIR / "training_history.json"


@router.get("/training/history")
def get_training_history():

    if not HISTORY_PATH.exists():
        raise HTTPException(
            status_code=404,
            detail="Training history not found"
        )

    with open(HISTORY_PATH, "r", encoding="utf-8") as file:
        history = json.load(file)

    return history