-- Validacion de la regla de color por nivel de riesgo.
-- Color base debe depender del nivel dominante del riesgo, no de avance, gap o proyectos.

-- 1. Distribucion de color base contra niveles de riesgo.
SELECT
  base_color,
  nivel_riesgo_dominante,
  SUM(total_riesgos) AS total_riesgos,
  SUM(riesgos_criticos) AS riesgos_criticos,
  SUM(riesgos_mayores) AS riesgos_mayores,
  SUM(riesgos_menores) AS riesgos_menores,
  SUM(riesgos_sin_nivel) AS riesgos_sin_nivel
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_estado_base_planta_mes`
GROUP BY
  base_color,
  nivel_riesgo_dominante
ORDER BY
  CASE base_color
    WHEN 'red' THEN 1
    WHEN 'yellow' THEN 2
    WHEN 'green' THEN 3
    WHEN 'gray' THEN 4
    ELSE 5
  END,
  nivel_riesgo_dominante;

-- 2. Casos que violarian la regla esperada.
SELECT
  entidad_operativa_id,
  entidad_operativa_nombre,
  clasificacion,
  fecha_mes,
  total_riesgos,
  riesgos_criticos,
  riesgos_mayores,
  riesgos_menores,
  riesgos_sin_nivel,
  nivel_riesgo_dominante,
  base_color,
  base_reason
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_estado_base_planta_mes`
WHERE
  (riesgos_criticos > 0 AND base_color != 'red')
  OR (riesgos_criticos = 0 AND riesgos_mayores > 0 AND base_color != 'yellow')
  OR (riesgos_criticos = 0 AND riesgos_mayores = 0 AND riesgos_menores > 0 AND base_color != 'green')
  OR (riesgos_criticos = 0 AND riesgos_mayores = 0 AND riesgos_menores = 0 AND riesgos_sin_nivel > 0 AND base_color != 'gray')
ORDER BY
  entidad_operativa_nombre,
  clasificacion;

-- 3. Estado final con riesgo nuevo.
SELECT
  plant_id,
  planta,
  base_color,
  estado_final,
  foco_prendido,
  total_riesgos_nuevos,
  total_riesgos_nuevos_criticos,
  total_riesgos_nuevos_mayores,
  total_riesgos_nuevos_menores,
  total_riesgos_nuevos_sin_nivel,
  nivel_riesgo_dominante,
  nivel_riesgo_nuevo_dominante,
  motivo_color_final
FROM `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`
ORDER BY
  foco_prendido DESC,
  total_riesgos_nuevos_criticos DESC,
  total_riesgos_nuevos DESC,
  planta;

