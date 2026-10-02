from app.core.settings import settings

BIGQUERY_SOURCE = "bigquery"
MOCK_SOURCE = "mock"


def current_data_source() -> str:
    return MOCK_SOURCE if settings.is_mock_mode else BIGQUERY_SOURCE


def assert_mock_allowed(context: str) -> None:
    if not settings.is_mock_mode:
        raise RuntimeError(f"Mock data is not allowed in {settings.app_mode} mode: {context}")


def assert_source_allowed(source: str, context: str) -> None:
    if source == MOCK_SOURCE and not settings.is_mock_mode:
        raise RuntimeError(f"Mock source is not allowed in {settings.app_mode} mode: {context}")
