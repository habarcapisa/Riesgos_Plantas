CREATE OR REPLACE VIEW \psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual\ AS
WITH ultimo_corte AS (
  SELECT
    MAX(fecha_mes) AS fecha_mes
  FROM \psa-intreg-aad.riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes\
  WHERE mostrar_en_visuales = 1
    AND es_ultimo_mes_visible_actual = 1
),

estado_actual AS (
  SELECT e.*
  FROM \psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes\ e
  INNER JOIN ultimo_corte c
    ON e.fecha_mes = c.fecha_mes
),

estado_regulatorio_actual AS (
  SELECT r.*
  FROM \psa-intreg-aad.riesgos_plantas_gold.vw_estado_regulatorio_planta_mes\ r
  INNER JOIN ultimo_corte c
    ON r.fecha_mes = c.fecha_mes
),

-- --- INICIO: LÓGICA DE CASOS CRISIS ---
crisis_raw AS (
  SELECT
    c.*,
    dim.entidad_operativa_id
  FROM \psa-intreg-aad.care_app.vw_riesgos_casos_crisis\ c
  LEFT JOIN \psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa_alias\ alias
    ON LOWER(TRIM(c.Planta)) = LOWER(TRIM(alias.alias_origen))
  LEFT JOIN \psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa\ dim
    ON alias.entidad_operativa_id = dim.entidad_operativa_id
  WHERE dim.entidad_operativa_id IS NOT NULL
),
crisis_logic AS (
  SELECT
    entidad_operativa_id,
    Status,
    Caso,
    CASE WHEN LOWER(Status) IN ('concluido', 'cerrado', 'completado') THEN 0 ELSE 1 END as is_critico,
    CASE WHEN LOWER(Status) IN ('concluido', 'cerrado', 'completado') THEN 1 ELSE 0 END as is_menor,
    CASE WHEN LOWER(Status) IN ('concluido', 'cerrado', 'completado') THEN 'green' ELSE 'red' END as crisis_color,
    CASE WHEN LOWER(Status) IN ('concluido', 'cerrado', 'completado') THEN 'green' ELSE 'red_on' END as crisis_evento_color,
    CASE WHEN LOWER(Status) IN ('concluido', 'cerrado', 'completado') THEN 'Crisis controlada: ' || CAST(Caso AS STRING) ELSE 'Riesgo crítico por crisis activa: ' || CAST(Caso AS STRING) END as crisis_reason,
    CASE WHEN LOWER(Status) IN ('concluido', 'cerrado', 'completado') THEN 'Menor' ELSE 'Critico' END as nivel_riesgo
  FROM crisis_raw
),
crisis_agg AS (
  SELECT
    entidad_operativa_id,
    COUNT(*) as total_crisis,
    SUM(is_critico) as total_criticos,
    SUM(is_menor) as total_menores,
    CASE WHEN SUM(is_critico) > 0 THEN 'red' ELSE 'green' END as color_dominante,
    CASE WHEN SUM(is_critico) > 0 THEN 'red_on' ELSE 'green' END as evento_color_dominante,
    STRING_AGG(crisis_reason, ' | ') as all_reasons,
    ARRAY_AGG(
      STRUCT(
        CAST('Casos Crisis: ' || IFNULL(CAST(Caso AS STRING), '') AS STRING) AS riesgo, 
        CAST(CASE WHEN is_critico = 1 THEN '1. Critico' ELSE '4. Menor' END AS STRING) AS riesgo_ordenado, 
        CAST(nivel_riesgo AS STRING) AS nivel_de_riesgo, 
        CAST('Crisis' AS STRING) AS tipo_de_proyecto, 
        CAST('Crisis' AS STRING) AS tipo_de_proyecto_final, 
        CAST('Crisis' AS STRING) AS clasificacion_de_proyecto, 
        CAST(Status AS STRING) AS estatus_riesgo, 
        CAST(NULL AS FLOAT64) AS avance_real, 
        CAST(NULL AS FLOAT64) AS plan_esperado, 
        CAST(NULL AS FLOAT64) AS gap_vs_plan, 
        CAST(0 AS INT64) AS total_proyectos, 
        CAST(0 AS INT64) AS proyectos_atrasados, 
        CAST(0 AS INT64) AS proyectos_sin_proyecto, 
        CAST([] AS ARRAY<STRING>) AS nombres_proyecto
      )
    ) as crisis_riesgos_array
  FROM crisis_logic
  GROUP BY entidad_operativa_id
),
-- --- FIN: LÓGICA DE CASOS CRISIS ---

estado_establecimiento AS (
  SELECT
    e.* REPLACE (
      IFNULL(e.total_riesgos, 0) + IFNULL(c.total_crisis, 0) AS total_riesgos,
      IFNULL(e.riesgos_criticos, 0) + IFNULL(c.total_criticos, 0) AS riesgos_criticos,
      IFNULL(e.riesgos_menores, 0) + IFNULL(c.total_menores, 0) AS riesgos_menores,
      CASE 
        WHEN IFNULL(c.total_criticos, 0) > 0 THEN 'Critico' 
        ELSE e.nivel_riesgo_dominante 
      END AS nivel_riesgo_dominante,
      CASE
        WHEN c.color_dominante = 'red' THEN 'red'
        WHEN e.base_color = 'red' THEN 'red'
        WHEN c.color_dominante = 'yellow' OR e.base_color = 'yellow' THEN 'yellow'
        WHEN c.color_dominante = 'green' AND e.base_color = 'green' THEN 'green'
        ELSE e.base_color
      END AS base_color,
      CASE 
        WHEN c.all_reasons IS NOT NULL THEN c.all_reasons || ' | ' || IFNULL(e.base_reason, '')
        ELSE e.base_reason
      END AS base_reason,
      IF(IFNULL(c.total_criticos, 0) > 0 OR e.foco_prendido, TRUE, e.foco_prendido) AS foco_prendido,
      CASE 
        WHEN c.evento_color_dominante = 'red_on' THEN 'red_on'
        WHEN e.evento_color = 'red_on' THEN 'red_on'
        WHEN c.evento_color_dominante = 'yellow_on' OR e.evento_color = 'yellow_on' THEN 'yellow_on'
        ELSE e.evento_color
      END AS evento_color,
      CASE
        WHEN c.color_dominante = 'red' THEN 'red'
        WHEN e.estado_final = 'red' THEN 'red'
        WHEN c.color_dominante = 'yellow' OR e.estado_final = 'yellow' THEN 'yellow'
        WHEN c.color_dominante = 'green' AND e.estado_final = 'green' THEN 'green'
        ELSE e.estado_final
      END AS estado_final,
      CASE 
        WHEN c.all_reasons IS NOT NULL THEN c.all_reasons || ' | ' || IFNULL(e.motivo_color_final, '')
        ELSE e.motivo_color_final
      END AS motivo_color_final,
      IF(c.crisis_riesgos_array IS NOT NULL, ARRAY_CONCAT(c.crisis_riesgos_array, IFNULL(e.riesgos_relevantes, [])), e.riesgos_relevantes) AS riesgos_relevantes
    )
  FROM estado_actual e
  LEFT JOIN crisis_agg c ON e.entidad_operativa_id = c.entidad_operativa_id
  WHERE e.clasificacion = 'Establecimiento'
),

estado_categoria AS (
  SELECT * FROM estado_establecimiento
  UNION ALL
  SELECT * FROM estado_actual WHERE clasificacion = 'Producto'
  UNION ALL
  SELECT * FROM estado_regulatorio_actual
),

categorias AS (
  SELECT 1 AS categoria_orden, 'Establecimiento' AS clasificacion
  UNION ALL SELECT 2, 'Producto'
  UNION ALL SELECT 3, 'Regulatorio'
),

entity_rows AS (
  SELECT DISTINCT
    e.unidad_negocio,
    e.licencia_sanitaria,
    e.establecimiento,
    e.licencia_establecimiento,
    e.unidad_operativa,
    e.entidad_operativa_id,
    e.entidad_operativa_nombre,
    e.tipo_entidad_operativa,
    e.plant_id AS plant_id_homologado,
    e.planta_homologada,
    e.marco_sanitario,
    e.complejidad_operativa
  FROM estado_categoria e
  WHERE e.entidad_operativa_id IS NOT NULL
),

entity_scope_seed AS (
  SELECT
    er.*,
    pos.x_position AS posicion_oficial_x,
    pos.y_position AS posicion_oficial_y,
    pos.display_order AS posicion_oficial_orden,
    ROW_NUMBER() OVER (
      ORDER BY
        er.unidad_negocio,
        er.unidad_operativa,
        er.entidad_operativa_nombre,
        er.entidad_operativa_id
    ) AS orden_entidad_global,
    SUM(IF(er.unidad_operativa != 'PLANTAS', 1, 0)) OVER (
      ORDER BY
        er.unidad_negocio,
        er.unidad_operativa,
        er.entidad_operativa_nombre,
        er.entidad_operativa_id
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS orden_entidad_no_plant_global,
    ROW_NUMBER() OVER (
      PARTITION BY
        IF(
          er.unidad_operativa != 'PLANTAS',
          IF(er.marco_sanitario = 'Internacional', 'Internacional', 'Nacional'),
          'PLANTAS'
        )
      ORDER BY
        er.unidad_negocio,
        er.unidad_operativa,
        er.entidad_operativa_nombre,
        er.entidad_operativa_id
    ) AS orden_entidad_no_plant_marco,
    ROW_NUMBER() OVER (
      PARTITION BY
        IF(er.unidad_operativa = 'PLANTAS' AND pos.plant_id IS NULL, 'PLANTAS_SIN_POSICION', 'OTROS')
      ORDER BY
        er.unidad_negocio,
        er.entidad_operativa_nombre,
        er.entidad_operativa_id
    ) AS orden_planta_sin_posicion,
    COALESCE(
      pos.display_order,
      1000 + ROW_NUMBER() OVER (
        PARTITION BY er.unidad_operativa
        ORDER BY er.unidad_negocio, er.entidad_operativa_nombre
      )
    ) AS display_order_base
  FROM entity_rows er
  LEFT JOIN \psa-intreg-aad.riesgos_plantas_silver.dim_planta_mapa_posicion\ pos
    ON er.unidad_operativa = 'PLANTAS'
   AND er.entidad_operativa_id = pos.plant_id
   AND pos.activo = TRUE
),

entity_scope AS (
  SELECT
    unidad_negocio,
    licencia_sanitaria,
    establecimiento,
    licencia_establecimiento,
    unidad_operativa,
    entidad_operativa_id,
    entidad_operativa_nombre,
    tipo_entidad_operativa,
    plant_id_homologado,
    planta_homologada,
    marco_sanitario,
    complejidad_operativa,
    CASE
      WHEN unidad_operativa = 'PLANTAS' AND posicion_oficial_x IS NOT NULL THEN posicion_oficial_x
      WHEN unidad_operativa = 'PLANTAS' THEN ROUND(0.78 + MOD(orden_planta_sin_posicion - 1, 2) * 3.14, 3)
      ELSE ROUND(0.74 + MOD(orden_entidad_no_plant_marco - 1, 8) * 0.43, 3)
    END AS x_position,
    CASE
      WHEN unidad_operativa = 'PLANTAS' AND posicion_oficial_y IS NOT NULL THEN posicion_oficial_y
      WHEN unidad_operativa = 'PLANTAS' AND marco_sanitario = 'Internacional' THEN ROUND(2.28 - DIV(orden_planta_sin_posicion - 1, 2) * 0.22, 3)
      WHEN unidad_operativa = 'PLANTAS' THEN ROUND(1.36 - DIV(orden_planta_sin_posicion - 1, 2) * 0.22, 3)
      WHEN marco_sanitario = 'Internacional' THEN ROUND(2.28 - DIV(orden_entidad_no_plant_marco - 1, 8) * 0.3, 3)
      ELSE ROUND(1.38 - DIV(orden_entidad_no_plant_marco - 1, 8) * 0.26, 3)
    END AS y_position,
    CASE
      WHEN unidad_operativa = 'PLANTAS' THEN display_order_base
      ELSE 2000 + orden_entidad_no_plant_global
    END AS display_order,
    unidad_operativa != 'PLANTAS'
      OR posicion_oficial_x IS NULL
      OR posicion_oficial_y IS NULL AS sin_posicion_mapa,
    unidad_operativa = 'PLANTAS'
      AND posicion_oficial_x IS NOT NULL
      AND posicion_oficial_y IS NOT NULL AS clasificacion_validada,
    IF(
      unidad_operativa = 'PLANTAS'
        AND posicion_oficial_x IS NOT NULL
        AND posicion_oficial_y IS NOT NULL,
      'dim_planta_mapa_posicion',
      'layout_temporal_unidad_operativa_por_validar'
    ) AS fuente_definicion
  FROM entity_scope_seed
),

entity_category AS (
  SELECT
    es.*,
    c.categoria_orden,
    c.clasificacion AS clasificacion_categoria,
    COALESCE(e.fecha_mes, (SELECT fecha_mes FROM ultimo_corte)) AS fecha_mes,

    COALESCE(e.base_color, 'gray') AS base_color_categoria,
    COALESCE(e.base_reason, 'Sin datos visibles del corte actual para clasificar la categoria.') AS base_reason_categoria,
    IFNULL(e.foco_prendido, FALSE) AS foco_prendido_categoria,
    e.evento_color AS evento_color_categoria,
    COALESCE(e.estado_final, 'gray') AS estado_final_categoria,
    COALESCE(e.motivo_color_final, 'Sin datos visibles del corte actual para clasificar la categoria.') AS motivo_color_final_categoria,
    COALESCE(e.accion_sugerida, 'Validar disponibilidad de datos para el corte mensual.') AS accion_sugerida_categoria,
    IFNULL(e.nivel_atencion_final, 0) AS nivel_atencion_categoria,

    IFNULL(e.total_riesgos, 0) AS total_riesgos_categoria,
    IFNULL(e.riesgos_criticos, 0) AS riesgos_criticos_categoria,
    IFNULL(e.riesgos_mayores, 0) AS riesgos_mayores_categoria,
    IFNULL(e.riesgos_menores, 0) AS riesgos_menores_categoria,
    IFNULL(e.riesgos_sin_nivel, 0) AS riesgos_sin_nivel_categoria,
    IFNULL(e.nivel_riesgo_dominante, 'Sin clasificar') AS nivel_riesgo_dominante_categoria,
    IFNULL(e.total_proyectos, 0) AS total_proyectos_categoria,
    IFNULL(e.proyectos_completados, 0) AS proyectos_completados_categoria,
    IFNULL(e.proyectos_atrasados, 0) AS proyectos_atrasados_categoria,
    IFNULL(e.proyectos_sin_proyecto, 0) AS proyectos_sin_proyecto_categoria,
    IFNULL(e.proyectos_en_tiempo, 0) AS proyectos_en_tiempo_categoria,

    e.avance_real AS avance_real_categoria,
    e.avance_plan AS avance_plan_categoria,
    e.diferencia_vs_plan AS diferencia_vs_plan_categoria,

    IFNULL(e.total_riesgos_nuevos, 0) AS total_riesgos_nuevos_categoria,
    IFNULL(e.total_riesgos_nuevos_criticos, 0) AS total_riesgos_nuevos_criticos_categoria,
    IFNULL(e.total_riesgos_nuevos_mayores, 0) AS total_riesgos_nuevos_mayores_categoria,
    IFNULL(e.total_riesgos_nuevos_menores, 0) AS total_riesgos_nuevos_menores_categoria,
    IFNULL(e.total_riesgos_nuevos_sin_nivel, 0) AS total_riesgos_nuevos_sin_nivel_categoria,
    e.fecha_ultimo_riesgo_nuevo AS fecha_ultimo_riesgo_nuevo_categoria,
    e.nivel_riesgo_nuevo_dominante AS nivel_riesgo_nuevo_dominante_categoria,

    COALESCE(e.motivo_evento, 'Sin riesgos nuevos detectados en la categoria.') AS motivo_evento_categoria,

    IFNULL(e.total_sram, 0) AS total_sram_categoria,
    IFNULL(e.total_sram_validas, 0) AS total_sram_validas_categoria,
    e.max_severidad_s,
    e.max_factor_cluster_f,
    e.max_nrt_evento,
    e.eventos_relevantes,
    e.motivo_evento_sram,

    IFNULL(e.riesgos_relevantes, []) AS riesgos_relevantes_categoria,
    IFNULL(e.riesgos_nuevos_relevantes, []) AS riesgos_nuevos_relevantes_categoria,
    IFNULL(e.proyectos_detalle, []) AS proyectos_detalle_categoria

  FROM entity_scope es
  CROSS JOIN categorias c
  LEFT JOIN estado_categoria e
    ON es.entidad_operativa_id = e.entidad_operativa_id
   AND IFNULL(es.unidad_negocio, '') = IFNULL(e.unidad_negocio, '')
   AND c.clasificacion = e.clasificacion
),

categoria_agregada AS (
  SELECT
    unidad_negocio,
    licencia_sanitaria,
    establecimiento,
    licencia_establecimiento,
    unidad_operativa,
    entidad_operativa_id,
    entidad_operativa_nombre,
    tipo_entidad_operativa,
    plant_id_homologado,
    planta_homologada,
    marco_sanitario,
    complejidad_operativa,
    x_position,
    y_position,
    display_order,
    sin_posicion_mapa,
    clasificacion_validada,
    fuente_definicion,
    fecha_mes,

    ARRAY_AGG(
      STRUCT(
        clasificacion_categoria AS clasificacion,
        estado_final_categoria AS estado_final,
        base_color_categoria AS base_color,
        foco_prendido_categoria AS foco_prendido,
        evento_color_categoria AS evento_color,
        total_riesgos_categoria AS total_riesgos,
        riesgos_criticos_categoria AS riesgos_criticos,
        riesgos_mayores_categoria AS riesgos_mayores,
        riesgos_menores_categoria AS riesgos_menores,
        riesgos_sin_nivel_categoria AS riesgos_sin_nivel,
        nivel_riesgo_dominante_categoria AS nivel_riesgo_dominante,
        total_proyectos_categoria AS total_proyectos,
        proyectos_atrasados_categoria AS proyectos_atrasados,
        proyectos_sin_proyecto_categoria AS proyectos_sin_proyecto,
        avance_real_categoria AS avance_real,
        avance_plan_categoria AS avance_plan,
        diferencia_vs_plan_categoria AS diferencia_vs_plan,
        total_riesgos_nuevos_categoria AS total_riesgos_nuevos,
        total_riesgos_nuevos_criticos_categoria AS total_riesgos_nuevos_criticos,
        total_riesgos_nuevos_mayores_categoria AS total_riesgos_nuevos_mayores,
        total_riesgos_nuevos_menores_categoria AS total_riesgos_nuevos_menores,
        total_riesgos_nuevos_sin_nivel_categoria AS total_riesgos_nuevos_sin_nivel,
        fecha_ultimo_riesgo_nuevo_categoria AS fecha_ultimo_riesgo_nuevo,
        nivel_riesgo_nuevo_dominante_categoria AS nivel_riesgo_nuevo_dominante,
        motivo_evento_categoria AS motivo_evento,
        motivo_color_final_categoria AS motivo_color_final,
        accion_sugerida_categoria AS accion_sugerida,
        riesgos_relevantes_categoria AS riesgos_relevantes,
        riesgos_nuevos_relevantes_categoria AS riesgos_nuevos_relevantes,
        proyectos_detalle_categoria AS proyectos_detalle
      )
      ORDER BY categoria_orden
    ) AS categorias_riesgo,

    ARRAY_AGG(
      STRUCT(
        CASE estado_final_categoria
          WHEN 'red_on' THEN 6
          WHEN 'red' THEN 5
          WHEN 'yellow_on' THEN 4
          WHEN 'yellow' THEN 3
          WHEN 'green' THEN 2
          ELSE 1
        END AS peso,
        estado_final_categoria AS estado
      )
      ORDER BY
        CASE estado_final_categoria
          WHEN 'red_on' THEN 6
          WHEN 'red' THEN 5
          WHEN 'yellow_on' THEN 4
          WHEN 'yellow' THEN 3
          WHEN 'green' THEN 2
          ELSE 1
        END DESC
      LIMIT 1
    )[OFFSET(0)].estado AS estado_final,

    ARRAY_AGG(
      STRUCT(
        CASE base_color_categoria
          WHEN 'red' THEN 3
          WHEN 'yellow' THEN 2
          WHEN 'green' THEN 1
          ELSE 0
        END AS peso,
        base_color_categoria AS estado
      )
      ORDER BY
        CASE base_color_categoria
          WHEN 'red' THEN 3
          WHEN 'yellow' THEN 2
          WHEN 'green' THEN 1
          ELSE 0
        END DESC
      LIMIT 1
    )[OFFSET(0)].estado AS base_color,

    LOGICAL_OR(foco_prendido_categoria) AS foco_prendido,
    CASE
      WHEN COUNTIF(evento_color_categoria = 'red_on') > 0 THEN 'red_on'
      WHEN COUNTIF(evento_color_categoria = 'yellow_on') > 0 THEN 'yellow_on'
      ELSE NULL
    END AS evento_color,

    SUM(total_riesgos_categoria) AS total_riesgos,
    SUM(riesgos_criticos_categoria) AS riesgos_criticos,
    SUM(riesgos_mayores_categoria) AS riesgos_mayores,
    SUM(riesgos_menores_categoria) AS riesgos_menores,
    SUM(riesgos_sin_nivel_categoria) AS riesgos_sin_nivel,
    ARRAY_AGG(
      STRUCT(
        CASE nivel_riesgo_dominante_categoria
          WHEN 'Critico' THEN 3
          WHEN 'Mayor' THEN 2
          WHEN 'Alto' THEN 2
          WHEN 'Moderado' THEN 1
          WHEN 'Menor' THEN 1
          WHEN 'Bajo' THEN 1
          ELSE 0
        END AS peso,
        nivel_riesgo_dominante_categoria AS nivel
      )
      ORDER BY
        CASE nivel_riesgo_dominante_categoria
          WHEN 'Critico' THEN 3
          WHEN 'Mayor' THEN 2
          WHEN 'Alto' THEN 2
          WHEN 'Moderado' THEN 1
          WHEN 'Menor' THEN 1
          WHEN 'Bajo' THEN 1
          ELSE 0
        END DESC
      LIMIT 1
    )[OFFSET(0)].nivel AS nivel_riesgo_dominante,
    SUM(IF(clasificacion_categoria != 'Regulatorio', total_proyectos_categoria, 0)) AS total_proyectos,
    SUM(IF(clasificacion_categoria != 'Regulatorio', proyectos_completados_categoria, 0)) AS proyectos_completados,
    SUM(IF(clasificacion_categoria != 'Regulatorio', proyectos_atrasados_categoria, 0)) AS proyectos_atrasados,
    SUM(IF(clasificacion_categoria != 'Regulatorio', proyectos_sin_proyecto_categoria, 0)) AS proyectos_sin_proyecto,
    SUM(IF(clasificacion_categoria != 'Regulatorio', proyectos_en_tiempo_categoria, 0)) AS proyectos_en_tiempo,

    AVG(IF(clasificacion_categoria != 'Regulatorio' AND total_riesgos_categoria > 0, avance_real_categoria, NULL)) AS avance_real_promedio,
    AVG(IF(clasificacion_categoria != 'Regulatorio' AND total_riesgos_categoria > 0, avance_plan_categoria, NULL)) AS plan_promedio,
    AVG(IF(clasificacion_categoria != 'Regulatorio' AND total_riesgos_categoria > 0, diferencia_vs_plan_categoria, NULL)) AS gap_promedio,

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
    CAST(NULL AS STRING) AS motivo_evento_sram,

    SUM(IF(clasificacion_categoria != 'Regulatorio', total_riesgos_nuevos_categoria, 0)) AS total_riesgos_nuevos,
    SUM(IF(clasificacion_categoria != 'Regulatorio', total_riesgos_nuevos_criticos_categoria, 0)) AS total_riesgos_nuevos_criticos,
    SUM(IF(clasificacion_categoria != 'Regulatorio', total_riesgos_nuevos_mayores_categoria, 0)) AS total_riesgos_nuevos_mayores,
    SUM(IF(clasificacion_categoria != 'Regulatorio', total_riesgos_nuevos_menores_categoria, 0)) AS total_riesgos_nuevos_menores,
    SUM(IF(clasificacion_categoria != 'Regulatorio', total_riesgos_nuevos_sin_nivel_categoria, 0)) AS total_riesgos_nuevos_sin_nivel,
    MAX(IF(clasificacion_categoria != 'Regulatorio', fecha_ultimo_riesgo_nuevo_categoria, NULL)) AS fecha_ultimo_riesgo_nuevo,
    ARRAY_AGG(
      STRUCT(
        CASE nivel_riesgo_nuevo_dominante_categoria
          WHEN 'Critico' THEN 3
          WHEN 'Mayor' THEN 2
          WHEN 'Menor' THEN 1
          WHEN 'Sin clasificar' THEN 0
          ELSE -1
        END AS peso,
        nivel_riesgo_nuevo_dominante_categoria AS nivel
      )
      ORDER BY
        CASE nivel_riesgo_nuevo_dominante_categoria
          WHEN 'Critico' THEN 3
          WHEN 'Mayor' THEN 2
          WHEN 'Menor' THEN 1
          WHEN 'Sin clasificar' THEN 0
          ELSE -1
        END DESC
      LIMIT 1
    )[OFFSET(0)].nivel AS nivel_riesgo_nuevo_dominante,
    ARRAY_CONCAT_AGG(IFNULL(riesgos_relevantes_categoria, []) LIMIT 20) AS riesgos_relevantes,
    ARRAY_CONCAT_AGG(IFNULL(riesgos_nuevos_relevantes_categoria, []) LIMIT 10) AS riesgos_nuevos_relevantes,
    ARRAY_CONCAT_AGG(IFNULL(proyectos_detalle_categoria, []) LIMIT 200) AS proyectos_detalle,

    STRING_AGG(
      IF(
        total_riesgos_categoria > 0,
        CONCAT(clasificacion_categoria, ': ', motivo_color_final_categoria),
        NULL
      ),
      ' '
      ORDER BY categoria_orden
    ) AS motivo_color_final_real,
    STRING_AGG(
      IF(
        total_riesgos_nuevos_categoria > 0 OR foco_prendido_categoria,
        CONCAT(clasificacion_categoria, ': ', motivo_evento_categoria),
        NULL
      ),
      ' '
      ORDER BY categoria_orden
    ) AS motivo_evento_real,
    ARRAY_AGG(accion_sugerida_categoria ORDER BY nivel_atencion_categoria DESC LIMIT 1)[OFFSET(0)] AS accion_sugerida,
    MAX(nivel_atencion_categoria) AS nivel_atencion_final

  FROM entity_category
  GROUP BY
    unidad_negocio,
    licencia_sanitaria,
    establecimiento,
    licencia_establecimiento,
    unidad_operativa,
    entidad_operativa_id,
    entidad_operativa_nombre,
    tipo_entidad_operativa,
    plant_id_homologado,
    planta_homologada,
    marco_sanitario,
    complejidad_operativa,
    x_position,
    y_position,
    display_order,
    sin_posicion_mapa,
    clasificacion_validada,
    fuente_definicion,
    fecha_mes
),

margen_latest AS (
  SELECT *
  FROM \psa-intreg-aad.riesgos_plantas_silver.fact_margen_planta_mes\
  WHERE activo = TRUE
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY plant_id
    ORDER BY fecha_mes DESC
  ) = 1
),

margen_calc AS (
  SELECT
    m.*,
    MAX(mgn_mensual_mxn) OVER () AS max_mgn_mensual_mxn
  FROM margen_latest m
)

SELECT
  c.entidad_operativa_id AS plant_id,
  c.entidad_operativa_nombre AS planta,
  c.planta_homologada AS planta_grupo,
  c.marco_sanitario,
  c.complejidad_operativa,
  c.unidad_negocio,
  c.licencia_sanitaria,
  c.establecimiento,
  c.licencia_establecimiento,
  c.unidad_operativa,
  c.entidad_operativa_id,
  c.entidad_operativa_nombre,
  c.tipo_entidad_operativa,
  c.plant_id_homologado,
  c.planta_homologada,
  c.sin_posicion_mapa,

  c.x_position,
  c.y_position,
  c.display_order,

  c.fecha_mes,

  COALESCE(c.base_color, 'gray') AS base_color,
  COALESCE(c.motivo_color_final_real, 'Sin datos visibles del corte actual para clasificar el riesgo.') AS base_reason,
  IFNULL(c.foco_prendido, FALSE) AS foco_prendido,
  c.evento_color,
  COALESCE(c.estado_final, 'gray') AS estado_final,
  COALESCE(c.motivo_color_final_real, 'Sin datos visibles del corte actual para clasificar el riesgo.') AS motivo_color_final,
  COALESCE(c.accion_sugerida, 'Validar disponibilidad de datos para el corte mensual.') AS accion_sugerida,
  IFNULL(c.nivel_atencion_final, 0) AS nivel_atencion_final,

  IFNULL(c.total_riesgos, 0) AS total_riesgos,
  IFNULL(c.riesgos_criticos, 0) AS riesgos_criticos,
  IFNULL(c.riesgos_mayores, 0) AS riesgos_mayores,
  IFNULL(c.riesgos_menores, 0) AS riesgos_menores,
  IFNULL(c.riesgos_sin_nivel, 0) AS riesgos_sin_nivel,
  COALESCE(c.nivel_riesgo_dominante, 'Sin clasificar') AS nivel_riesgo_dominante,
  IFNULL(c.total_proyectos, 0) AS total_proyectos,
  IFNULL(c.proyectos_completados, 0) AS proyectos_completados,
  IFNULL(c.proyectos_atrasados, 0) AS proyectos_atrasados,
  IFNULL(c.proyectos_sin_proyecto, 0) AS proyectos_sin_proyecto,
  IFNULL(c.proyectos_en_tiempo, 0) AS proyectos_en_tiempo,

  c.avance_real_promedio,
  c.plan_promedio,
  c.gap_promedio,
  c.avance_real_promedio AS avance_real,
  c.plan_promedio AS avance_plan,
  c.gap_promedio AS diferencia_vs_plan,

  IFNULL(c.total_sram, 0) AS total_sram,
  IFNULL(c.total_sram_validas, 0) AS total_sram_validas,
  c.max_severidad_s,
  c.max_factor_cluster_f,
  c.max_nrt_evento,
  CAST(NULL AS STRING) AS motivo_evento_sram,
  c.eventos_relevantes,

  IFNULL(c.total_riesgos_nuevos, 0) AS total_riesgos_nuevos,
  IFNULL(c.total_riesgos_nuevos_criticos, 0) AS total_riesgos_nuevos_criticos,
  IFNULL(c.total_riesgos_nuevos_mayores, 0) AS total_riesgos_nuevos_mayores,
  IFNULL(c.total_riesgos_nuevos_menores, 0) AS total_riesgos_nuevos_menores,
  IFNULL(c.total_riesgos_nuevos_sin_nivel, 0) AS total_riesgos_nuevos_sin_nivel,
  c.fecha_ultimo_riesgo_nuevo,
  c.nivel_riesgo_nuevo_dominante,
  c.riesgos_nuevos_relevantes,
  COALESCE(c.motivo_evento_real, 'Sin riesgos nuevos detectados en el corte actual.') AS motivo_evento,

  c.riesgos_relevantes,
  c.proyectos_detalle,
  c.categorias_riesgo,

  m.mgn_bruto_pct,
  m.mgn_mensual_mxn,

  CASE
    WHEN m.mgn_mensual_mxn IS NULL THEN 28
    WHEN m.max_mgn_mensual_mxn IS NULL OR m.max_mgn_mensual_mxn = 0 THEN 28
    ELSE 24 + 76 * SQRT(CAST(m.mgn_mensual_mxn AS FLOAT64) / CAST(m.max_mgn_mensual_mxn AS FLOAT64))
  END AS bubble_size,

  IFNULL(c.total_riesgos, 0) = 0 AS sin_datos_riesgo,
  IFNULL(c.total_riesgos, 0) > 0 AS has_data,

  c.clasificacion_validada,
  c.fuente_definicion

FROM categoria_agregada c
LEFT JOIN margen_calc m
  ON c.plant_id_homologado = m.plant_id
ORDER BY c.unidad_negocio, c.unidad_operativa, c.display_order;
