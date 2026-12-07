
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.simulation import router as simulation_router
from api.comparison import router as comparison_router
from api import training
from api.live_metrics import router as live_metrics_router


app = FastAPI(
    title="Adaptive AutoScaling API",
    description="PPO Based Cloud AutoScaling Simulation",
    version="1.0.0"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Simulation API
app.include_router(simulation_router)
app.include_router(comparison_router)
app.include_router(training.router, prefix="/api", tags=["Training"])
app.include_router(live_metrics_router)

@app.get("/")
def home():
    return {
        "message": "Adaptive AutoScaling API is running"
    }


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "project": "Adaptive AutoScaling Using PPO"
    }


