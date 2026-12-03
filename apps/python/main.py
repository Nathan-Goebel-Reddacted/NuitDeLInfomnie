from fastapi import FastAPI

import ai

app = FastAPI(title="Nuit de l'info — Python")

if ai.AI_ENABLED:
    app.include_router(ai.router)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Hello from Python 🐍"}
