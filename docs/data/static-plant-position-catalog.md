# Catálogo Fijo De Posición De Plantas

## Propósito

El mapa ejecutivo necesita que las plantas aparezcan siempre en la misma posición. Para lograrlo se define un catálogo dimensional independiente de la fuente de riesgos.

Este catálogo no sustituye la tabla de riesgos ni modifica la fuente. Solo aporta posición visual, marco sanitario, complejidad e ingresos relativos para el mapa ejecutivo.

## Tabla Futura Sugerida

`PROJECT_ID.DATASET_ID.dim_matriz_riesgos_plantas_posicion`

## Campos

| Campo | Tipo sugerido | Uso |
|---|---|---|
| plant_id | STRING | Identificador estable para joins y UI |
| plant_name | STRING | Nombre de planta mostrado al usuario |
| marco_sanitario | STRING | Nacional o Internacional |
| complexity_band | STRING | Baja, Media o Alta |
| x_position | FLOAT64 | Posición fija en eje de complejidad |
| y_position | FLOAT64 | Posición fija en eje de marco sanitario |
| revenue_size | FLOAT64 | Ingresos relativos o proxy aprobado |
| bubble_size | FLOAT64 | Tamaño normalizado para visualización |
| display_order | INT64 | Orden estable para tablas y leyendas |
| is_active | BOOL | Permite ocultar plantas retiradas sin borrar trazabilidad |
| created_at | TIMESTAMP | Fecha de alta del registro |
| updated_at | TIMESTAMP | Última actualización |

## Catálogo Mock Del MVP

| plant_id | Planta | Marco sanitario | Complejidad |
|---|---|---|---|
| f_solidas | F. Sólidas | Internacional | Media |
| electrolit | Electrolit | Internacional | Alta |
| biotec | Biotec | Internacional | Alta |
| onco_inmuno | Onco Inmuno | Internacional | Alta |
| liquidos | Líquidos | Nacional | Media |
| calle_7 | Calle 7 | Nacional | Alta |
| lno | LNO | Nacional | Alta |
| cefas | Cefas | Nacional | Media |
| peni_iny | Peni Iny | Nacional | Alta |
| aissa | AISSA | Nacional | Baja |
| peni_o | Peni O | Nacional | Baja |
| amsa | AMSA | Nacional | Media |

## Reglas De Uso

- La posición de la burbuja no debe recalcularse con filtros.
- Si una planta no tiene datos de riesgo, se mantiene visible en gris.
- El tamaño por ingresos puede ser mock hasta confirmar fuente financiera o proxy aprobado.
- Los nombres visibles pueden ser alias ejecutivos; los joins deben usar `plant_id`.
- La dimensión debe versionarse o auditarse si negocio cambia posición, marco sanitario o tamaño relativo.
