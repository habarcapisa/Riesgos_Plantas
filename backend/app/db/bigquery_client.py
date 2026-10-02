from google.cloud import bigquery

from app.core.settings import settings


def get_bigquery_client() -> bigquery.Client:
    return bigquery.Client(project=settings.bq_project_id)
