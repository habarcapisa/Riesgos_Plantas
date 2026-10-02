-- Gold: estado regulatorio por entidad/planta y corte mensual.
-- El corte se alinea al ultimo mes visible de riesgos/proyectos para que el
-- anillo Regulatorio pueda convivir con Establecimiento y Producto en el mapa.

CREATE OR REPLACE VIEW `psa-intreg-aad.riesgos_plantas_gold.vw_estado_regulatorio_planta_mes`
OPTIONS (
  description = 'Vista Gold que calcula el estado del anillo Regulatorio por planta/mes usando riesgos regulatorios de establecimientos.'
)
AS
WITH ultimo_corte AS (
  SELECT
    MAX(fecha_mes) AS fecha_mes
  FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
  WHERE mostrar_en_visuales = 1
    AND es_ultimo_mes_visible_actual = 1
),

unidad_negocio_actual AS (
  SELECT
    entidad_operativa_id,
    ARRAY_AGG(unidad_negocio ORDER BY registros DESC, unidad_negocio LIMIT 1)[SAFE_OFFSET(0)] AS unidad_negocio_actual
  FROM (
    SELECT
      e.entidad_operativa_id,
      e.unidad_negocio,
      COUNT(*) AS registros
    FROM `psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes` e
    INNER JOIN ultimo_corte c
      ON e.fecha_mes = c.fecha_mes
    WHERE e.entidad_operativa_id IS NOT NULL
      AND e.unidad_negocio IS NOT NULL
      AND e.mostrar_en_visuales = 1
      AND e.es_ultimo_mes_visible_actual = 1
    GROUP BY e.entidad_operativa_id, e.unidad_negocio
  )
  GROUP BY entidad_operativa_id
),

base AS (
  SELECT
    f.* EXCEPT(unidad_negocio),
    COALESCE(
      una.unidad_negocio_actual,
      f.unidad_negocio,
      IF(f.unidad_operativa = 'PLANTAS', 'Farma', NULL)
    ) AS unidad_negocio,
    (SELECT fecha_mes FROM ultimo_corte) AS fecha_mes
  FROM `psa-intreg-aad.riesgos_plantas_silver.fact_riesgo_regulatorio_establecimiento` f
  LEFT JOIN unidad_negocio_actual una
    ON f.entidad_operativa_id = una.entidad_operativa_id
  WHERE f.entidad_operativa_id IS NOT NULL
),

agregado AS (
  SELECT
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
    entidad_operativa_nombre AS planta,
    marco_sanitario,
    complejidad_operativa,
    fecha_mes,
    'Regulatorio' AS clasificacion,

    COUNT(DISTINCT no_id) AS total_riesgos,
    COUNT(DISTINCT IF(nivel_riesgo_regulatorio_norm = 'Critico', no_id, NULL)) AS riesgos_criticos,
    COUNT(DISTINCT IF(nivel_riesgo_regulatorio_norm = 'Alto', no_id, NULL)) AS riesgos_mayores,
    COUNT(DISTINCT IF(nivel_riesgo_regulatorio_norm IN ('Moderado', 'Bajo'), no_id, NULL)) AS riesgos_menores,
    COUNT(DISTINCT IF(nivel_riesgo_regulatorio_norm = 'Sin clasificar', no_id, NULL)) AS riesgos_sin_nivel,
    MAX(severidad_regulatoria_peso) AS max_peso_nivel_riesgo,
    ARRAY_AGG(
      nivel_riesgo_regulatorio_norm
      ORDER BY severidad_regulatoria_peso DESC, IFNULL(pxi_score, 0) DESC, no_id
      LIMIT 1
    )[OFFSET(0)] AS nivel_riesgo_dominante,

    ARRAY_AGG(
      estado_regulatorio
      ORDER BY
        CASE estado_regulatorio
          WHEN 'red_on' THEN 6
          WHEN 'red' THEN 5
          WHEN 'yellow_on' THEN 4
          WHEN 'yellow' THEN 3
          WHEN 'green' THEN 2
          ELSE 1
        END DESC,
        IFNULL(pxi_score, 0) DESC,
        no_id
      LIMIT 1
    )[OFFSET(0)] AS estado_final,

    ARRAY_AGG(
      STRUCT(
        CONCAT('Riesgo regulatorio ', CAST(no_id AS STRING), ': ', IFNULL(proceso_documento, 'Sin proceso')) AS riesgo,
        CONCAT('REG ', CAST(no_id AS STRING)) AS riesgo_ordenado,
        nivel_riesgo_regulatorio_norm AS nivel_de_riesgo,
        'Regulatorio' AS tipo_de_proyecto,
        IFNULL(tipo_de_tramite_propuesto, 'Sin tramite propuesto') AS tipo_de_proyecto_final,
        IFNULL(proceso_documento, 'Sin proceso/documento') AS clasificacion_de_proyecto,
        IFNULL(status_raw, 'Sin estatus') AS estatus_riesgo,
        CAST(NULL AS FLOAT64) AS avance_real,
        CAST(NULL AS FLOAT64) AS plan_esperado,
        CAST(NULL AS FLOAT64) AS gap_vs_plan,
        CAST(0 AS INT64) AS total_proyectos,
        CAST(0 AS INT64) AS proyectos_atrasados,
        CAST(0 AS INT64) AS proyectos_sin_proyecto,
        ARRAY(
          SELECT value
          FROM UNNEST([
            IF(control_propuesto IS NOT NULL, CONCAT('Control propuesto: ', control_propuesto), NULL),
            IF(causa IS NOT NULL, CONCAT('Causa: ', causa), NULL),
            IF(efecto IS NOT NULL, CONCAT('Efecto: ', efecto), NULL),
            IF(pxi_score IS NOT NULL, CONCAT('P x I: ', CAST(pxi_score AS STRING)), NULL)
          ]) AS value
          WHERE value IS NOT NULL
        ) AS nombres_proyecto
      )
      ORDER BY severidad_regulatoria_peso DESC, IFNULL(pxi_score, 0) DESC, no_id
      LIMIT 5
    ) AS riesgos_relevantes,

    MAX(ingestion_date) AS fecha_actualizacion_fuente
  FROM base
  GROUP BY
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
    fecha_mes
)

SELECT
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
  planta,
  marco_sanitario,
  complejidad_operativa,
  fecha_mes,
  clasificacion,

  total_riesgos,
  riesgos_criticos,
  riesgos_mayores,
  riesgos_menores,
  riesgos_sin_nivel,
  max_peso_nivel_riesgo,
  nivel_riesgo_dominante,

  CAST(0 AS INT64) AS total_proyectos,
  CAST(0 AS INT64) AS proyectos_completados,
  CAST(0 AS INT64) AS proyectos_atrasados,
  CAST(0 AS INT64) AS proyectos_sin_proyecto,
  CAST(0 AS INT64) AS proyectos_en_tiempo,

  CAST(NULL AS FLOAT64) AS avance_real,
  CAST(NULL AS FLOAT64) AS avance_plan,
  CAST(NULL AS FLOAT64) AS diferencia_vs_plan,
  CAST(NULL AS FLOAT64) AS avance_real_promedio,
  CAST(NULL AS FLOAT64) AS plan_promedio,
  CAST(NULL AS FLOAT64) AS gap_promedio,

  CASE WHEN estado_final = 'red_on' THEN 'red' ELSE estado_final END AS base_color,
  CONCAT(
    'Regulatorio: ',
    CAST(total_riesgos AS STRING),
    ' riesgo(s) asociado(s) a la licencia/establecimiento. Nivel dominante: ',
    nivel_riesgo_dominante,
    '.'
  ) AS base_reason,
  CASE
    WHEN estado_final = 'red_on' THEN 260
    WHEN estado_final = 'red' THEN 200
    WHEN estado_final = 'yellow' THEN 120
    WHEN estado_final = 'green' THEN 30
    ELSE 0
  END AS base_attention_score,

  estado_final = 'red_on' AS foco_prendido,
  IF(estado_final = 'red_on', 'red_on', NULL) AS evento_color,

  CAST(0 AS INT64) AS total_sram,
  CAST(0 AS INT64) AS total_sram_validas,
  CAST(NULL AS INT64) AS max_severidad_s,
  CAST(NULL AS FLOAT64) AS max_factor_cluster_f,
  CAST(NULL AS FLOAT64) AS max_nrt_evento,
  CAST([] AS ARRAY<STRUCT<
    evento_id STRING,
    case_number STRING,
    producto STRING,
    lote STRING,
    fecha_evento DATE,
    estatus_salesforce STRING,
    severidad_origen STRING,
    prioridad_origen STRING,
    motivo_evento STRING
  >>) AS eventos_relevantes,
  'SRAM se conserva como contexto separado; no es disparador del anillo Regulatorio.' AS motivo_evento_sram,

  CAST(0 AS INT64) AS total_riesgos_nuevos,
  CAST(0 AS INT64) AS total_riesgos_nuevos_criticos,
  CAST(0 AS INT64) AS total_riesgos_nuevos_mayores,
  CAST(0 AS INT64) AS total_riesgos_nuevos_menores,
  CAST(0 AS INT64) AS total_riesgos_nuevos_sin_nivel,
  CAST(NULL AS DATE) AS fecha_ultimo_riesgo_nuevo,
  CAST(NULL AS STRING) AS nivel_riesgo_nuevo_dominante,
  CAST([] AS ARRAY<STRUCT<
    riesgo STRING,
    riesgo_ordenado STRING,
    nivel_de_riesgo STRING,
    tipo_de_proyecto STRING,
    tipo_de_proyecto_final STRING,
    clasificacion_de_proyecto STRING,
    estatus_riesgo STRING,
    fecha_inicio_riesgo_date DATE,
    avance_real FLOAT64,
    plan_esperado FLOAT64,
    gap_vs_plan FLOAT64,
    total_proyectos INT64,
    proyectos_atrasados INT64,
    proyectos_sin_proyecto INT64,
    nombres_proyecto ARRAY<STRING>
  >>) AS riesgos_nuevos_relevantes,
  IF(
    estado_final = 'red_on',
    CONCAT('Atencion prioritaria regulatoria por ', CAST(riesgos_criticos AS STRING), ' riesgo(s) critico(s).'),
    'Sin atencion prioritaria regulatoria critica en el corte.'
  ) AS motivo_evento,

  estado_final,
  CONCAT(
    'Regulatorio: estado ',
    estado_final,
    ' por matriz P x I. Total riesgos: ',
    CAST(total_riesgos AS STRING),
    '; criticos: ',
    CAST(riesgos_criticos AS STRING),
    '; altos: ',
    CAST(riesgos_mayores AS STRING),
    '.'
  ) AS motivo_color_final,
  CASE
    WHEN estado_final = 'red_on' THEN 'Escalar revision regulatoria prioritaria del establecimiento/licencia.'
    WHEN estado_final = 'red' THEN 'Revisar controles regulatorios de riesgo alto.'
    WHEN estado_final = 'yellow' THEN 'Dar seguimiento regulatorio al control propuesto.'
    WHEN estado_final = 'green' THEN 'Mantener monitoreo regulatorio ordinario.'
    ELSE 'Validar disponibilidad de datos regulatorios.'
  END AS accion_sugerida,

  riesgos_relevantes,
  CAST([] AS ARRAY<STRUCT<
    id_proyecto STRING,
    nombre_proyecto STRING,
    tarea STRING,
    planta STRING,
    estatus STRING,
    avance_real_final FLOAT64,
    plan_relativo_anio FLOAT64,
    avance_real_ajustado FLOAT64,
    fecha_objetivo_final DATE,
    tipo_de_proyecto STRING,
    clasificacion STRING,
    clasificacion_de_proyecto STRING,
    nivel_de_riesgo STRING
  >>) AS proyectos_detalle,

  CASE
    WHEN estado_final = 'red_on' THEN 260
    WHEN estado_final = 'red' THEN 200
    WHEN estado_final = 'yellow' THEN 120
    WHEN estado_final = 'green' THEN 30
    ELSE 0
  END + total_riesgos AS nivel_atencion_final,
  fecha_actualizacion_fuente
FROM agregado;
