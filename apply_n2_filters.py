import os
import re

# 1. Update risk_service.py
file_service = "backend/app/services/risk_service.py"
with open(file_service, "r", encoding="utf-8") as f:
    content = f.read()

target_query = r'''    query = f\'\'\'
    SELECT 
      planta,
      riesgo,
      CAST\(fecha_caducidad AS STRING\) as fecha_caducidad,
      ponderacion_riesgo,
      impacto_financiero,
      nivel_riesgo,
      relacion_otro_riesgo,
      detectabilidad,
      impacto_regulatorio,
      impacto_negocio,
      impacto_paciente,
      impacto_reputacion,
      riesgo_de_negocio
    FROM \{settings\.n2_projects_view_fqn\}
    \{where_sql\}
    \'\'\''''

replacement_query = r'''    query = f\'\'\'
    WITH base_data AS (
        SELECT 
          n2.planta,
          n2.planta AS Plantas,
          d.unidad_operativa,
          d.unidad_negocio,
          n2.riesgo,
          CAST(n2.fecha_caducidad AS STRING) as fecha_caducidad,
          n2.ponderacion_riesgo,
          n2.impacto_financiero,
          n2.nivel_riesgo,
          n2.relacion_otro_riesgo,
          n2.detectabilidad,
          n2.impacto_regulatorio,
          n2.impacto_negocio,
          n2.impacto_paciente,
          n2.impacto_reputacion,
          n2.riesgo_de_negocio
        FROM {settings.n2_projects_view_fqn} n2
        LEFT JOIN `psa-intreg-aad.riesgos_plantas_bronze.dim_entidad_operativa` d
          ON LOWER(TRIM(n2.planta)) = LOWER(TRIM(d.entidad_operativa_nombre_norm))
    )
    SELECT *
    FROM base_data
    {where_sql}
    \'\'\''''

content = re.sub(target_query, replacement_query, content)
with open(file_service, "w", encoding="utf-8") as f:
    f.write(content)


# 2. Update frontend/src/api/risks.ts
file_api = "frontend/src/api/risks.ts"
with open(file_api, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace(
    'export async function getN2Proyectos() {\n  return getArrayJson<any>("/api/risks/n2-proyectos");\n}',
    'export async function getN2Proyectos(filters?: DashboardFilters) {\n  const query = buildFiltersQuery(filters);\n  return getArrayJson<any>(`/api/risks/n2-proyectos${query}`);\n}'
)
with open(file_api, "w", encoding="utf-8") as f:
    f.write(content)

# 3. Update frontend/src/components/n2/N2DashboardView.tsx
file_n2 = "frontend/src/components/n2/N2DashboardView.tsx"
with open(file_n2, "r", encoding="utf-8") as f:
    content = f.read()

if 'import type { DashboardFilters }' not in content:
    content = content.replace('import { N2RiskData } from "../../types/n2";', 'import { N2RiskData } from "../../types/n2";\nimport type { DashboardFilters } from "../../types/risk";')

content = content.replace('export function N2DashboardView() {', 'export function N2DashboardView({ filters }: { filters: DashboardFilters }) {')
content = content.replace('getN2Proyectos().then((res) => {', 'getN2Proyectos(filters).then((res) => {')
content = content.replace('}, []);', '}, [filters]);') # Update useEffect dependency array

with open(file_n2, "w", encoding="utf-8") as f:
    f.write(content)


# 4. Update frontend/src/Dashboard.tsx
file_dashboard = "frontend/src/Dashboard.tsx"
with open(file_dashboard, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace('<N2DashboardView />', '<N2DashboardView filters={filters} />')

with open(file_dashboard, "w", encoding="utf-8") as f:
    f.write(content)

print("Patch applied")
