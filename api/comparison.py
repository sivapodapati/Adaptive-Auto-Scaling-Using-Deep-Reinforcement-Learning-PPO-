import csv
from pathlib import Path

from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/comparison", tags=["Comparison"])

BASE_DIR = Path(__file__).resolve().parent.parent

SUMMARY_FILE = BASE_DIR / "autoscaler_comparison_summary.csv"
DETAILS_FILE = BASE_DIR / "autoscaler_comparison.csv"


def read_csv_file(file_path):
    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"File not found: {file_path.name}"
        )

    with open(file_path, "r", newline="", encoding="utf-8-sig") as file:
        return list(csv.DictReader(file))


@router.get("/summary")
def get_comparison_summary():
    rows = read_csv_file(SUMMARY_FILE)

    return {
        "summary": rows
    }


@router.get("/details")
def get_comparison_details():
    rows = read_csv_file(DETAILS_FILE)

    return {
        "details": rows
    }