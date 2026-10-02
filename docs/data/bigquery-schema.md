# Esquema BigQuery â€” Matriz de Riesgos Plantas

## Tabla agrupada

Placeholder:

PROJECT_ID.DATASET_ID.TABLE_MATRIZ_RIESGOS_AGRUPADA

## Campo de mes actual

es_ultimo_mes_visible_actual = 1

## Campo de visualizaciÃ³n

mostrar_en_visuales = 1

## Esquema

| Campo | Tipo |
|---|---|
| riesgo | STRING |
| anio_plp | INTEGER |
| fecha_mes | DATE |
| mes | STRING |
| meta_adicional | STRING |
| fecha_inicio_del_riesgo | TIMESTAMP |
| indicador_calidad | STRING |
| unidad_negocio | STRING |
| Plantas | STRING |
| num_riesgo | INTEGER |
| riesgo_ordenado | STRING |
| tipo_de_proyecto | STRING |
| clasificacion_de_proyecto | STRING |
| nivel_de_riesgo | STRING |
| avg_avance_real_final | FLOAT |
| avg_plan_relativo_anio | FLOAT |
| avg_avance_real_ajustado | FLOAT |
| avg_ponderado_avance | FLOAT |
| total_proyectos | INTEGER |
| proyectos_completados | INTEGER |
| proyectos_atrasados | INTEGER |
| proyectos_sin_proyecto | INTEGER |
| proyectos_en_tiempo | INTEGER |
| fecha_objetivo_final | DATE |
| fecha_cuartil_real | DATE |
| lunes_mas_cercano_antes_del_7_habil | DATE |
| fecha_liberacion_visual | DATE |
| estatus_riesgo | STRING |
| es_muestra_cuartil | INTEGER |
| mostrar_en_visuales | INTEGER |
| es_ultimo_mes_visible_actual | INTEGER |
| ultimo_con_resultado_riesgo | INTEGER |
| tipo_de_proyecto_final | STRING |

## Reglas

- No modificar fuente.
- Crear vistas semÃ¡nticas.
- Usar SAFE_DIVIDE.
- Homologar nivel de riesgo.
- Documentar nulos.
- Separar actual vs histÃ³rico.
