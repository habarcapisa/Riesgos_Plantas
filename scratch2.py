import os, sys, json
sys.path.append(os.path.join(os.getcwd(), 'backend'))
os.environ["GCP_PROJECT_ID"] = "psa-intreg-aad"
from backend.app.api.risks import safe_call
from backend.app.services.n1_general_service import get_n1_general_map_from_bigquery
try:
    response = safe_call(lambda: get_n1_general_map_from_bigquery())
    print("response keys:", response.keys())
    print("status:", response["status"])
    print("data is none?", response["data"] is None)
except Exception as e:
    print("ERROR:", e)