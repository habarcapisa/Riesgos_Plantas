import os, sys, json
sys.path.append(os.path.join(os.getcwd(), 'backend'))
os.environ["GCP_PROJECT_ID"] = "psa-intreg-aad"
from backend.app.services.n1_general_service import get_n1_general_map_from_bigquery
try:
    rows = get_n1_general_map_from_bigquery()
    print("ROWS LENGTH:", len(rows) if rows else "NONE")
except Exception as e:
    print("ERROR:", e)