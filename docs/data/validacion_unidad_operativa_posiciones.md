# Validacion de posiciones por unidad operativa

## Problema detectado

Las entidades cuya `unidad_operativa` no es `PLANTAS` llegaban al mapa con `x_position` y `y_position` en `NULL`.

Al llegar sin coordenadas, el backend usaba un fallback por marco sanitario y complejidad operativa. Ese fallback era estable, pero no distinguia cada entidad dentro de SAFE, SANEFRO, ALMACENES o FARMACIAS_LA_PAZ, por lo que varios nodos quedaban visualmente en el mismo punto.

## Correccion aplicada

La vista `riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual` ahora separa dos comportamientos:

| Caso | Regla de posicion |
|---|---|
| `unidad_operativa = PLANTAS` con posicion oficial | Usa la posicion oficial de `dim_planta_mapa_posicion`. |
| `unidad_operativa = PLANTAS` sin posicion oficial | Usa una posicion temporal, estable y marcada por validar. |
| `unidad_operativa != PLANTAS` | Usa una cuadricula temporal, estable y deterministica calculada en Gold. |

La cuadricula temporal:

- no usa `RAND()`;
- se ordena por unidad de negocio, unidad operativa, nombre e identificador de entidad;
- evita coordenadas repetidas entre entidades no `PLANTAS`;
- mantiene `sin_posicion_mapa = TRUE`;
- marca `fuente_definicion = layout_temporal_unidad_operativa_por_validar`.

Esto permite visualizar los nodos sin encimamiento mientras negocio valida posiciones oficiales para cada unidad operativa.

## Correcciones de unidad de negocio

Se incorporo normalizacion de negocio para tres entidades:

| Entidad | Unidad de negocio | Unidad operativa |
|---|---|---|
| AISSA | Farma | PLANTAS |
| CALLE 7 | Farma | PLANTAS |
| WACO | Electrolit | PLANTAS |

La correccion vive en:

- `sql/views/12_dim_entidad_operativa.sql`
- `sql/views/05_vw_riesgos_proyectos_planta_mes.sql`

No se corrigio en frontend, porque la asignacion debe venir desde el modelo de datos.

AISSA y WACO no tenian posicion oficial ni marco sanitario validado en el catalogo de posiciones. Para que puedan mostrarse y aparecer en filtros como PLANTAS, se usa temporalmente `Nacional` y `Media`, manteniendo `sin_posicion_mapa = TRUE` para dejar claro que su ubicacion debe validarse.

## Validacion SQL

Usar:

`sql/quality/validar_unidad_operativa_posiciones.sql`

La validacion revisa:

- asignacion de AISSA, CALLE 7 y WACO en Silver;
- asignacion de AISSA, CALLE 7 y WACO en Gold;
- coordenadas duplicadas en unidades distintas de `PLANTAS`;
- distribucion temporal de SAFE, SANEFRO, ALMACENES, FARMACIAS_LA_PAZ y otras unidades.

## Pendiente de negocio

La posicion temporal no debe considerarse coordenada oficial.

Sigue pendiente que negocio defina si cada unidad operativa no `PLANTAS` requiere:

- matriz propia;
- coordenadas oficiales por entidad;
- agrupacion visual por region, licencia, establecimiento o tipo de operacion.
