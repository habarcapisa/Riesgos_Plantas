# Supuestos de la primera iteración

## Datos y cálculo

- El MVP local usa `APP_MODE=mock` y no consulta BigQuery.
- Los avances mock están en escala 0-1. La escala real 0-1 o 0-100 sigue pendiente de validación con negocio.
- La exposición residual es aproximada: `peso_nivel_riesgo * (1 - avg_avance_real_ajustado)`. No representa riesgo residual formal porque no existen probabilidad e impacto explícitos.
- El mapa de burbujas usa severidad (`peso_nivel_riesgo`) contra desempeño (`gap_vs_plan`), no una matriz formal probabilidad x impacto.
- El ranking accionable usa `score_prioridad` como criterio principal de intervención.

## Reglas de visibilidad

- Estado actual debe filtrar `es_ultimo_mes_visible_actual = 1` y `mostrar_en_visuales = 1`.
- Histórico debe filtrar `mostrar_en_visuales = 1` sin filtrar `es_ultimo_mes_visible_actual`.
- No se aplicó `COALESCE(mostrar_en_visuales, 1) = 1`; ese cambio requiere validación/documentación de negocio.

## Conexión BigQuery

- Los nombres reales de dataset, tabla agrupada y tabla silver siguen como variables de entorno.
- La API prepara consultas contra `BQ_VIEW_ACTUAL` y `BQ_VIEW_HISTORICO`; no hardcodea nombres reales de tablas.
- Los filtros de API están preparados para modo mock y para BigQuery con parámetros.

## Plantas

- La columna `Plantas` puede contener múltiples valores separados por coma.
- La vista por planta separa esos valores y agrega métricas por planta normalizada con `TRIM`.
