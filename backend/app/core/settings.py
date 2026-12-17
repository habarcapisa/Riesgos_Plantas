from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_mode: str = "mock"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000"
    cors_origin_regex: str = (
        r"^http://("
        r"localhost|127\.0\.0\.1|"
        r"10(?:\.\d{1,3}){3}|"
        r"192\.168(?:\.\d{1,3}){2}|"
        r"172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2}"
        r"):(?:3000|5173|5174|5180|5181|5182)$"
    )

    gcp_project_id: str = "psa-intreg-aad"
    bq_project_id: str = "psa-intreg-aad"
    bq_dataset_id: str = "TODO_DATASET"
    bq_dataset_gold: str = "riesgos_plantas_gold"
    bq_table_riesgos_agrupada: str = "TODO_TABLE"
    bq_table_riesgos_silver: str = "TODO_SILVER_TABLE"
    bq_view_actual: str = "vw_matriz_riesgos_actual"
    bq_view_historico: str = "vw_matriz_riesgos_historico"
    bq_view_mapa_actual: str = "vw_mapa_burbujas_plantas_actual"
    bq_dataset_silver: str = "riesgos_plantas_silver"
    bq_view_riesgos_planta_mes: str = "vw_riesgos_proyectos_planta_mes"
    bq_project_torre_control: str = "psa-intreg-aad"
    bq_dataset_torre_control: str = "torre_de_control"
    bq_view_proyectos_agrupados: str = "vw_proyectos_estrategicos_agrupados_ogb"
    bq_dim_planta_alias: str = "dim_planta_alias"
    bq_view_n2_proyectos: str = "dim_riesgos_plantas_proyectos_estrategicos"

    # Microsoft Entra ID / OAuth 2.0 Settings
    secret_manager_resource_id: str = "projects/410321980140/secrets/riesgos-plantas-logging/versions/latest"
    ms_tenant_id: str = "c69af4b4-d53d-465a-bdcf-7041701dc879"
    ms_client_id: str = "e9b05834-91d6-40ff-a12d-ff7889826f3f"
    ms_client_secret: str = ""
    default_redirect_uri: str = "https://riesgos-plantas.careapp.app/api/auth/callback"
    local_redirect_uri: str = "http://localhost:8011/api/auth/callback"
    jwt_secret_key: str = "pisa-matriz-riesgos-session-secret-key-2026-secure"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 480

    @property
    def cors_origins_list(self) -> list[str]:
        return [x.strip() for x in self.cors_origins.split(",") if x.strip()]

    @property
    def view_actual_fqn(self) -> str:
        return f"`{self.gcp_project_id}.{self.bq_dataset_id}.{self.bq_view_actual}`"

    @property
    def view_historico_fqn(self) -> str:
        return f"`{self.gcp_project_id}.{self.bq_dataset_id}.{self.bq_view_historico}`"

    @property
    def executive_map_view_ref(self) -> str:
        return f"{self.bq_project_id}.{self.bq_dataset_gold}.{self.bq_view_mapa_actual}"

    @property
    def executive_map_view_fqn(self) -> str:
        return f"`{self.executive_map_view_ref}`"

    @property
    def projects_view_ref(self) -> str:
        return f"{self.bq_project_torre_control}.{self.bq_dataset_torre_control}.{self.bq_view_proyectos_agrupados}"

    @property
    def projects_view_fqn(self) -> str:
        return f"`{self.projects_view_ref}`"

    @property
    def plant_alias_dim_ref(self) -> str:
        return f"{self.bq_project_id}.{self.bq_dataset_silver}.{self.bq_dim_planta_alias}"

    @property
    def plant_alias_dim_fqn(self) -> str:
        return f"`{self.plant_alias_dim_ref}`"

    @property
    def risk_plant_month_view_ref(self) -> str:
        return f"{self.bq_project_id}.{self.bq_dataset_silver}.{self.bq_view_riesgos_planta_mes}"

    @property
    def risk_plant_month_view_fqn(self) -> str:
        return f"`{self.risk_plant_month_view_ref}`"

    @property
    def n2_projects_view_fqn(self) -> str:
        return f"`{self.bq_project_id}.{self.bq_dataset_silver}.{self.bq_view_n2_proyectos}`"

    @property
    def normalize_text_function_fqn(self) -> str:
        return f"`{self.bq_project_id}.{self.bq_dataset_silver}.fn_normaliza_texto`"

    @property
    def is_mock_mode(self) -> bool:
        return self.app_mode.strip().lower() in {"mock", "local", "dev", "development"}

    @property
    def legacy_risk_views_configured(self) -> bool:
        placeholders = {"", "TODO_DATASET", "TODO_TABLE", "TODO_SILVER_TABLE"}
        return (
            self.bq_dataset_id.strip() not in placeholders
            and self.bq_view_actual.strip() not in placeholders
            and self.bq_view_historico.strip() not in placeholders
        )

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
