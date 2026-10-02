# Plantas de riesgos/proyectos y posición del mapa

Fecha de revisión: 2026-07-30

## Objetivo

Documentar la corrección para que el origen de riesgos/proyectos pueda representar plantas adicionales en el mapa ejecutivo sin afectar SRAM, margen u otros dominios.

## Diagnóstico

BigQuery ya contenía plantas con `complejidad_operativa = Alta`, pero el frontend usaba una escala horizontal demasiado amplia. Las posiciones reales del catálogo están en un dominio aproximado `1 = Baja`, `2 = Media`, `3 = Alta`, mientras que el mapa visual se estaba dibujando hasta `6.15`. Por eso algunas plantas con `x_position` alta se percibían dentro de Media.

Validación en `vw_mapa_burbujas_plantas_actual` después del ajuste:

| Complejidad | Plantas | Rango X |
|---|---:|---|
| Alta | 8 | 3.00 a 3.78 |
| Baja | 3 | 1.00 a 1.40 |
| Media | 11 | 1.80 a 2.90 |

## Plantas agregadas o habilitadas

Las siguientes plantas quedaron contempladas en `dim_planta` y `dim_planta_mapa_posicion` para poder aparecer en el mapa:

| Plant ID | Nombre visual | Marco sanitario | Complejidad | X | Y | Validación |
|---|---|---|---|---:|---:|---|
| ALMACENES | ALMACENES | Nacional | Alta | 3.65 | 1.00 | Por validar |
| CEDE | CEDE | Internacional | Alta | 3.70 | 2.00 | Por validar |
| FARMACIAS_LA_PAZ | FARMACIAS LA PAZ | Nacional | Media | 2.45 | 1.00 | Por validar |
| IGEIA | IGEIA | Nacional | Media | 2.55 | 1.00 | Por validar |
| REHIDRATACION | REHIDRATACION | Nacional | Media | 2.68 | 1.00 | Por validar |
| SANEFRO | SANEFRO | Nacional | Media | 2.90 | 1.00 | Por validar |
| MAQ | MAQ | Nacional | Alta | 3.78 | 1.00 | Por validar |
| SAFE | SAFE | Nacional | Alta | 3.52 | 1.00 | Por validar |

Se dejaron con `clasificacion_validada = false` porque la clasificación de marco sanitario y complejidad debe ser validada por negocio antes de considerarse oficial.

## Alcance de aliases

Los aliases nuevos se administran en:

`psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`

con:

`fuente_origen = 'riesgos_proyectos'`

Esto permite homologar nombres del origen de riesgos/proyectos sin modificar la tabla global `dim_planta_alias`. La vista Silver `vw_riesgos_proyectos_planta_mes` primero usa el alias por origen y después cae al alias global como respaldo.

Validación actual:

| Fuente origen | Aliases | Plantas destino |
|---|---:|---:|
| riesgos_proyectos | 38 | 13 |

## Evidencia de filas normalizadas

Después del ajuste, la vista Silver ya devuelve filas para estas plantas:

| Plant ID | Filas visibles/históricas en Silver |
|---|---:|
| ALMACENES | 66 |
| FARMACIAS_LA_PAZ | 12 |
| REHIDRATACION | 6 |
| SAFE | 306 |
| SANEFRO | 42 |

CEDE, IGEIA, MAQ quedaron en catálogo y posición de mapa, aunque no necesariamente tienen registros visibles en el corte consultado.

## Pendientes de homologación

Quedaron aliases del origen de riesgos/proyectos que aún requieren decisión de negocio:

| Alias pendiente | Registros |
|---|---:|
| Tlajomulco Electrolit | 24 |
| AISSA | 12 |
| Tlajomulco | 6 |
| SANEFRO Monterrey | 6 |
| SANEFRO Palomar | 6 |
| SANEFRO Tijuana | 6 |
| SANEFRO Venezuela | 6 |
| SANEFRO Zamora | 6 |

No se homologaron porque no estaban en la lista solicitada y podrían requerir reglas específicas.

## Archivos relacionados

- `sql/views/plantas_riesgos_proyectos_posicion_mapa.sql`
- `sql/views/alias_riesgos_proyectos_origen.sql`
- `sql/views/05_vw_riesgos_proyectos_planta_mes.sql`
- `frontend/src/components/charts/ExecutivePlantBubbleMap.tsx`
- `backend/app/services/risk_map_service.py`

