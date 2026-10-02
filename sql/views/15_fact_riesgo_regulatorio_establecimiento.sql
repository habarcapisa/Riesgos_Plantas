-- Silver: riesgos regulatorios distribuidos a entidad/planta.
-- La distribucion se hace por evidencia de licencia sanitaria y aliases
-- existentes, sin modificar dim_entidad_operativa_alias.

CREATE OR REPLACE VIEW `psa-intreg-aad.riesgos_plantas_silver.fact_riesgo_regulatorio_establecimiento`
OPTIONS (
  description = 'Vista Silver que homologa riesgos regulatorios de establecimiento a entidad operativa/planta usando licencia sanitaria y aliases validados.'
)
AS
WITH src AS (
  SELECT *
  FROM `psa-intreg-aad.riesgos_plantas_bronze.vw_riesgos_regulatorios_establecimientos_tipado`
  WHERE no_id IS NOT NULL
),

mapeo_origen AS (
  SELECT
    s.*,
    CASE
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Edificio A, B, C , y E')
        THEN '14 097 02 0004'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Penicilinicos & Liofilizados Edificio H')
        THEN '14 097 02 0006'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Oncologicos')
        THEN '14 097 02 0007'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Pisa Biotec')
        THEN '14 039 02 0016'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Pisa Calle 7')
        THEN '14 039 02 0010'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Peni Orales Calle 6 2924')
        THEN '14 039 02 0009'
      ELSE NULL
    END AS licencia_sanitaria_mapeada,
    CASE
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Edificio A, B, C , y E')
        THEN 'Licencia compartida validada: Tlajomulco Edif. A, B, C y E.'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Penicilinicos & Liofilizados Edificio H')
        THEN 'Licencia validada: Tlajomulco Edif. H.'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Oncologicos')
        THEN 'Licencia validada: Tlajomulco Edif. I / ONCO INMUNO.'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Pisa Biotec')
        THEN 'Licencia validada: Calle 6 Biotec.'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Pisa Calle 7')
        THEN 'Licencia validada: Calle 7.'
      WHEN empresa_norm = `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`('Peni Orales Calle 6 2924')
        THEN 'Licencia validada: Calle 6 Penicilinicos.'
      ELSE NULL
    END AS evidencia_homologacion_manual
  FROM src s
),

alias_exact AS (
  SELECT
    alias_origen_norm,
    entidad_operativa_id,
    plant_id,
    prioridad_match
  FROM `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias`
  WHERE activo = TRUE
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY alias_origen_norm
    ORDER BY prioridad_match DESC, entidad_operativa_id
  ) = 1
),

entidades AS (
  SELECT *
  FROM `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa`
  WHERE activo = TRUE
),

homologado AS (
  SELECT
    m.*,
    COALESCE(eo_lic.unidad_negocio, eo_alias.unidad_negocio) AS unidad_negocio,
    COALESCE(eo_lic.licencia_sanitaria, eo_alias.licencia_sanitaria) AS licencia_sanitaria,
    COALESCE(eo_lic.establecimiento, eo_alias.establecimiento) AS establecimiento,
    COALESCE(eo_lic.licencia_establecimiento, eo_alias.licencia_establecimiento) AS licencia_establecimiento,
    COALESCE(eo_lic.unidad_operativa, eo_alias.unidad_operativa) AS unidad_operativa,
    COALESCE(eo_lic.entidad_operativa_id, eo_alias.entidad_operativa_id) AS entidad_operativa_id,
    COALESCE(eo_lic.entidad_operativa_nombre, eo_alias.entidad_operativa_nombre) AS entidad_operativa_nombre,
    COALESCE(eo_lic.tipo_entidad_operativa, eo_alias.tipo_entidad_operativa) AS tipo_entidad_operativa,
    COALESCE(eo_lic.plant_id, eo_alias.plant_id) AS plant_id,
    COALESCE(eo_lic.planta_homologada, eo_alias.planta_homologada) AS planta_homologada,
    COALESCE(eo_lic.marco_sanitario, eo_alias.marco_sanitario) AS marco_sanitario,
    COALESCE(eo_lic.complejidad_operativa, eo_alias.complejidad_operativa) AS complejidad_operativa,
    CASE
      WHEN eo_lic.entidad_operativa_id IS NOT NULL THEN 'Licencia sanitaria'
      WHEN eo_alias.entidad_operativa_id IS NOT NULL THEN 'Alias exacto existente'
      ELSE 'Sin homologacion'
    END AS metodo_homologacion,
    CASE
      WHEN eo_lic.entidad_operativa_id IS NOT NULL THEN 'Alta'
      WHEN eo_alias.entidad_operativa_id IS NOT NULL THEN 'Alta'
      ELSE 'Pendiente'
    END AS confianza_homologacion,
    COALESCE(m.evidencia_homologacion_manual, 'Alias existente en dim_entidad_operativa_alias.') AS evidencia_homologacion,
    COUNT(DISTINCT COALESCE(eo_lic.entidad_operativa_id, eo_alias.entidad_operativa_id)) OVER (
      PARTITION BY m.no_id
    ) AS total_entidades_distribuidas
  FROM mapeo_origen m
  LEFT JOIN alias_exact a
    ON m.licencia_sanitaria_mapeada IS NULL
   AND m.empresa_norm = a.alias_origen_norm
  LEFT JOIN entidades eo_alias
    ON a.entidad_operativa_id = eo_alias.entidad_operativa_id
  LEFT JOIN entidades eo_lic
    ON m.licencia_sanitaria_mapeada IS NOT NULL
   AND m.licencia_sanitaria_mapeada = eo_lic.licencia_sanitaria
)

SELECT
  CONCAT('REG-', CAST(no_id AS STRING), '-', IFNULL(entidad_operativa_id, 'SIN_ENTIDAD')) AS riesgo_regulatorio_planta_id,
  no_id,
  no_id_raw,
  empresa AS empresa_origen,
  empresa_norm,
  ubicacion_raw,
  proceso_documento,
  anio,
  causa,
  efecto,
  control_existente,
  control_propuesto,
  tipo_de_tramite_propuesto,
  responsable_sensible,
  fecha_de_ejecucion_raw,
  fecha_ejecucion_ts,
  fecha_ejecucion_date,
  probabilidad_p_raw,
  probabilidad_norm,
  probabilidad_score,
  impacto_i_raw,
  impacto_norm,
  impacto_score,
  pxi,
  pxi_score,
  nivel_de_riesgo_raw,
  nivel_riesgo_regulatorio_norm,
  severidad_regulatoria_peso,
  estado_regulatorio,
  atencion_prioritaria,
  status_raw,
  riesgo_final_raw,
  riesgo_residual_raw,
  fecha_mes_ingestion,
  ingestion_date,

  unidad_negocio,
  licencia_sanitaria,
  establecimiento,
  licencia_establecimiento,
  unidad_operativa,
  entidad_operativa_id,
  entidad_operativa_nombre,
  tipo_entidad_operativa,
  plant_id,
  planta_homologada,
  marco_sanitario,
  complejidad_operativa,
  metodo_homologacion,
  confianza_homologacion,
  evidencia_homologacion,
  total_entidades_distribuidas,
  entidad_operativa_id IS NULL
    OR marco_sanitario NOT IN ('Nacional', 'Internacional') AS requiere_validacion_homologacion
FROM homologado;
