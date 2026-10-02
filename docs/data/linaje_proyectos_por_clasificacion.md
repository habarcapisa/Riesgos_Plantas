# Linaje de proyectos por clasificacion

## Origen anterior

La Bronze `psa-intreg-aad.riesgos_plantas_bronze.vw_src_proyectos_estrategicos_agrupados` apuntaba a:

`psa-intreg-aad.torre_de_control.vw_proyectos_estrategicos_agrupados_ogb`

Esa fuente ya venia agregada y no conservaba todos los campos necesarios para separar el monitor por `unidad_negocio` y `clasificacion`.

## Nuevo origen directo

La nueva Bronze de detalle es:

`psa-intreg-aad.riesgos_plantas_bronze.vw_src_proyectos_estrategicos_detalle`

Fuente:

`psa-cs-logistica-pharma-dev-qa.pharma_silver.proyectos_estrategicos`

El esquema fue validado en BigQuery e incluye `nombre_proyecto`, `riesgo`, `unidad_negocio`, `planta`, `clasificacion` y `clasificacion_de_proyecto`.

## Razon del cambio

El monitor necesita calcular estado y foco por categoria funcional:

- Establecimiento.
- Producto.
- Regulatorio pendiente de fuente real.

Para eso no basta la vista agregada legacy. La logica anterior de numeracion, agregacion, semaforo operativo, corte visible y ultimo mes visible se reconstruyo dentro del linaje `riesgos_plantas` partiendo de la tabla Silver directa.

## Campos nuevos agregados al linaje

- `nombre_proyecto`.
- `unidad_negocio`.
- `clasificacion`.
- `nombres_proyecto`.
- `ids_proyecto`.
- `proyectos_detalle`.
- `categorias_riesgo` en el mapa Gold.

## Clasificacion vs clasificacion_de_proyecto

`clasificacion` es la categoria funcional del alcance del monitor: Establecimiento, Producto o una futura fuente Regulatoria.

`clasificacion_de_proyecto` clasifica la naturaleza del proyecto, por ejemplo operativo o inversion. No se usa para separar los circulos del mapa ejecutivo.

## Nueva granularidad

Las vistas Gold de estado base, foco por riesgo nuevo y estado final tienen granularidad:

`plant_id`, `planta`, `fecha_mes`, `unidad_negocio`, `clasificacion`.

El mapa actual conserva compatibilidad con una fila por `plant_id` y `unidad_negocio`, y agrega `categorias_riesgo` con tres elementos:

- Establecimiento: calculado solo con `clasificacion = 'Establecimiento'`.
- Producto: calculado solo con `clasificacion = 'Producto'`.
- Regulatorio: `gray`, foco apagado y mensaje de fuente pendiente.

## Logica de circulos

Para cada planta y categoria:

- Sin datos: `gray`.
- Sin riesgo nuevo: se conserva el color base de la categoria.
- Riesgo nuevo no critico: `yellow_on`, salvo que la base sea roja.
- Base roja con riesgo nuevo: `red_on`.
- Riesgo nuevo critico: `red_on`.

El foco principal depende de `DATE(fecha_inicio_del_riesgo) > DATE '2026-01-31'` dentro de la misma categoria. SRAM permanece como contexto y no prende el foco principal.

## Validaciones SQL

Las consultas de control estan en:

`sql/quality/validar_clasificacion_unidad_negocio.sql`

Incluyen distribuciones de `unidad_negocio`, `clasificacion`, conteos por planta/categoria y estado final por categoria.
