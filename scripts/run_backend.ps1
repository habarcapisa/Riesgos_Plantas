cd C:\dev\matriz-riesgos-plantas\backend

if (!(Test-Path ".venv")) {
    python -m venv .venv
}

.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

if (!(Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
}

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
