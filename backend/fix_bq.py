import os
from google.cloud import bigquery

client = bigquery.Client(project='psa-intreg-aad')
table = client.get_table('psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual')
view_query = table.view_query

new_union_block = '''  FROM estado_regulatorio_actual
  UNION ALL
  SELECT
    unidad_negocio, licencia_sanitaria, establecimiento, licencia_establecimiento,
    unidad_operativa, entidad_operativa_id, entidad_operativa_nombre,
    tipo_entidad_operativa, plant_id, planta_homologada, planta,
    marco_sanitario, complejidad_operativa, fecha_mes, clasificacion,
    total_riesgos, riesgos_criticos, riesgos_mayores, riesgos_menores,
    riesgos_sin_nivel, max_peso_nivel_riesgo, nivel_riesgo_dominante,
    total_proyectos, proyectos_completados, proyectos_atrasados,
    proyectos_sin_proyecto, proyectos_en_tiempo, avance_real,
    avance_plan, diferencia_vs_plan, avance_real_promedio,
    plan_promedio, gap_promedio, base_color, base_reason,
    base_attention_score, foco_prendido, evento_color,
    total_sram, total_sram_validas, max_severidad_s,
    max_factor_cluster_f, max_nrt_evento, eventos_relevantes,
    motivo_evento_sram, total_riesgos_nuevos, total_riesgos_nuevos_criticos,
    total_riesgos_nuevos_mayores, total_riesgos_nuevos_menores,
    total_riesgos_nuevos_sin_nivel, fecha_ultimo_riesgo_nuevo,
    nivel_riesgo_nuevo_dominante, riesgos_nuevos_relevantes, motivo_evento,
    estado_final, motivo_color_final, accion_sugerida, riesgos_relevantes,
    proyectos_detalle, nivel_atencion_final
  FROM psa-intreg-aad.riesgos_plantas_gold.vw_estado_crisis_planta_mes
),'''

# Let's fix the backticks in Python itself
new_union_block = new_union_block.replace('FROM psa-intreg-aad', 'FROM psa-intreg-aad')
new_union_block = new_union_block.replace('mes\n', 'mes\n')


lineas = view_query.split('\n')
idx_from = -1
for i, l in enumerate(lineas):
    if 'FROM estado_regulatorio_actual' in l:
        idx_from = i
        break

if idx_from != -1:
    old_block = lineas[idx_from] + '\n' + lineas[idx_from+1]
    view_query = view_query.replace(old_block, new_union_block)
    
    table.view_query = view_query
    client.update_table(table, ['view_query'])
    print('EXITO')
else:
    print('ERROR no se hallo')
