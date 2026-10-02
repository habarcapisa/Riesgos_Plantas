# Modelo de unidad operativa

## Proposito

Se agrega `unidad_operativa` para separar la planta homologada del nodo operativo que debe verse en el dashboard.

Antes, algunos nombres de origen se homologaban directo a un nombre agregado, por ejemplo `SAFE`, `SANEFRO` o `FARMACIAS_LA_PAZ`. Eso servia para agrupar, pero eliminaba granularidad visual.

Con este cambio, el modelo conserva el nombre original del nodo cuando no se trata de una planta productiva tradicional.

## Jerarquia funcional

1. Unidad de negocio.
2. Licencia / establecimiento.
3. Unidad operativa.
4. Entidad operativa o nodo visual.
5. Clasificacion del riesgo: Establecimiento, Producto o Regulatorio.

## Campos principales

| Campo | Uso |
|---|---|
| `unidad_negocio` | Primer agrupador de negocio. |
| `licencia_establecimiento` | Agrupador sanitario cuando la relacion existe. |
| `unidad_operativa` | Agrupador operativo: PLANTAS, SAFE, SANEFRO, ALMACENES, FARMACIAS_LA_PAZ, CEDE, IGEIA o REHIDRATACION. |
| `entidad_operativa_id` | Identificador del nodo visual. Debe usarse para mapa, filtros y detalle. |
| `entidad_operativa_nombre` | Nombre visible del nodo operativo. |
| `plant_id` | Planta o agrupador homologado para compatibilidad con logicas existentes. |
| `planta_homologada` | Nombre homologado asociado al `plant_id`. |

## Diferencia clave

`plant_id` ya no debe usarse siempre como nodo visual.

Ejemplos:

| Origen | unidad_operativa | entidad_operativa_nombre | plant_id |
|---|---|---|---|
| Centro de Mezclas Tlatilco | SAFE | Centro de Mezclas Tlatilco | SAFE |
| SANEFRO Leon | SANEFRO | SANEFRO Leon | SANEFRO |
| FLP Av. Espana | FARMACIAS_LA_PAZ | FLP Av. Espana | FARMACIAS_LA_PAZ |
| ELECTROLIT | PLANTAS | ELECTROLIT | ELECTROLIT |

## Comportamiento de PLANTAS

La vista principal del dashboard inicia con `unidad_operativa = PLANTAS`.

Para PLANTAS, `entidad_operativa_id` coincide con `plant_id`. Esto mantiene el mapa ejecutivo actual, posiciones fijas, margen por planta y semaforos existentes.

## Comportamiento de otras unidades

Para SAFE, SANEFRO, FARMACIAS_LA_PAZ, ALMACENES, CEDE, IGEIA y REHIDRATACION:

- Se conserva el nodo original de la fuente.
- No se colapsa todo al nombre del agrupador.
- Si no existe posicion de mapa validada, la vista Gold marca `sin_posicion_mapa = true`.
- La posicion visual usa una cuadricula temporal deterministica en Gold para evitar encimamientos.
- La cuadricula temporal queda marcada como `layout_temporal_unidad_operativa_por_validar`.

## MAQ

MAQ se conserva como `unidad_operativa = PLANTAS` porque se observo dato vigente en la fuente de riesgos. Si negocio decide que MAQ debe tratarse como unidad operativa separada, se debe ajustar la dimension sin inventar riesgos.

## Objetos agregados

- `riesgos_plantas_silver.dim_entidad_operativa`
- `riesgos_plantas_silver.dim_entidad_operativa_alias`

## Vistas actualizadas

- `riesgos_plantas_silver.vw_riesgos_proyectos_planta_mes`
- `riesgos_plantas_gold.vw_estado_base_planta_mes`
- `riesgos_plantas_gold.vw_estado_evento_riesgo_nuevo_planta_mes`
- `riesgos_plantas_gold.vw_estado_final_planta_mes`
- `riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`

## Validacion

Usar:

`sql/quality/validar_unidad_operativa_linaaje.sql`

Ese archivo valida distribucion de fuente, Silver, PLANTAS, SAFE, Farmacias La Paz, MAQ, Gold y mapa final.

Para validar posiciones temporales y correcciones de AISSA, CALLE 7 y WACO usar:

`sql/quality/validar_unidad_operativa_posiciones.sql`
