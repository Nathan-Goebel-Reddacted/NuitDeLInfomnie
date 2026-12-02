from fastapi import FastAPI

app = FastAPI(title="Nuit de l'info — Python")


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Hello from Python 🐍"}
