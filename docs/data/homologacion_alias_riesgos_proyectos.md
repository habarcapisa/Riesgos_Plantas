# Homologacion de alias para riesgos/proyectos

## Objetivo

Agregar reglas de homologacion de plantas que aplican solo al origen de riesgos/proyectos estrategicos del Monitor de Riesgos en Plantas.

Estas reglas no deben afectar SRAM, margen mensual ni otros origenes, porque los alias solicitados tienen sentido funcional dentro de la base de riesgos/proyectos y podrian tener otra lectura en otros dominios.

## Decision tecnica

Se inspecciono `psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias` y existe el campo `fuente_alias`.

Tambien se inspecciono `vw_sram_normalizadas` y se encontro que SRAM consume `dim_planta_alias` sin filtrar por fuente. Por lo tanto, insertar los alias de riesgos/proyectos en la tabla global podria afectar SRAM, aunque el registro llevara una fuente marcada.

La estrategia propuesta es usar una tabla aislada:

`psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`

Regla de uso:

1. Insertar los alias nuevos en `dim_planta_alias_origen` con `fuente_origen = 'riesgos_proyectos'`.
2. Ajustar la vista `vw_riesgos_proyectos_planta_mes` para que primero busque alias especificos de riesgos/proyectos en esa tabla.
3. Usar `dim_planta_alias` como fallback global solo cuando no exista match especifico.
4. Conservar multi-mapping cuando un alias especifico apunte a mas de un `plant_id`.

## Caso especial ABCE

`ABCE` no representa una sola planta para este origen. En riesgos/proyectos debe expandirse a cuatro plantas:

| Alias origen | Plantas destino |
|---|---|
| ABCE | ELECTROLIT |
| ABCE | FORMAS_SOLIDAS |
| ABCE | LIQUIDOS |
| ABCE | LIOFILIZADOS_NO_ONCO |

Esto permite que el mismo riesgo aparezca en las cuatro plantas dentro del mapa, ranking y vistas por planta.

La vista Silver no debe usar `ROW_NUMBER()` para elegir una sola planta en este caso. Debe conservar los cuatro `plant_id` distintos.

## Alias solicitados

| Alias | Plant ID destino |
|---|---|
| ABCE | ELECTROLIT, FORMAS_SOLIDAS, LIQUIDOS, LIOFILIZADOS_NO_ONCO |
| Centro de Mezclas Tampico | SAFE |
| Peni Orales | PENICILINICOS_ORALES |
| Cefalosporinicos | CEFALOS |
| Centro de Mezclas Merida | SAFE |
| Centro de Mezclas Tlatilco | SAFE |
| Centro de Mezclas Culiacan | SAFE |
| Centro de Mezclas Guadalajara | SAFE |
| Centro de Mezclas Hospital Espanol | SAFE |
| Centro de Mezclas Monterrey | SAFE |
| CDN SMO | ALMACENES |
| CDN TLJ1 | ALMACENES |
| CDN Alamo | ALMACENES |
| Laboratorio Tlatilco | SAFE |
| STELLAB | CEDE |
| FLP Av. 8 De Julio | FARMACIAS_LA_PAZ |
| FLP Av. Espana | FARMACIAS_LA_PAZ |
| IGEIA | IGEIA |
| Rehidratacion | REHIDRATACION |
| SANEFRO Cd. Guzman | SANEFRO |
| SANEFRO Colima | SANEFRO |
| SANEFRO Irapuato | SANEFRO |
| SANEFRO La Paz | SANEFRO |
| SANEFRO Leon | SANEFRO |
| SANEFRO Manzanillo | SANEFRO |
| SANEFRO Moctezuma | SANEFRO |

El SQL operativo tambien contempla variantes con acentos y variantes con caracteres danados para los alias sensibles.

## Manejo de acentos y caracteres danados

La comparacion usa `psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto`.

Sin embargo, durante la inspeccion se observo que la normalizacion no siempre vuelve equivalentes los textos con acento, sin acento y mojibake. Por eso el MERGE preparado incluye variantes explicitas, por ejemplo:

- Merida / Merida con acento / variante danada.
- Culiacan / Culiacan con acento / variante danada.
- Espana / Espana con enie / variante danada.
- Alamo / Alamo con acento / variante danada.
- Rehidratacion / Rehidratacion con acento / variante danada.
- Guzman / Guzman con acento / variante danada.
- Leon / Leon con acento / variante danada.

No se modifica la funcion global de normalizacion para evitar impactos no controlados en SRAM, margen u otros procesos.

## Plantas faltantes detectadas

En la inspeccion de `dim_planta`, ya existen:

- CEFALOS
- ELECTROLIT
- FORMAS_SOLIDAS
- LIOFILIZADOS_NO_ONCO
- LIQUIDOS
- PENICILINICOS_ORALES
- SAFE

No aparecieron en la inspeccion inicial:

- ALMACENES
- CEDE
- FARMACIAS_LA_PAZ
- IGEIA
- REHIDRATACION
- SANEFRO

Estas plantas deben validarse antes de insertarse en `dim_planta`. El SQL preparado no ejecuta altas automaticas de plantas.

## Archivos relacionados

- `sql/views/05_vw_riesgos_proyectos_planta_mes.sql`
- `sql/views/alias_riesgos_proyectos_origen.sql`
- `sql/quality/validar_alias_riesgos_proyectos.sql`

## Validaciones esperadas

1. ABCE aparece en cuatro `plant_id`: ELECTROLIT, FORMAS_SOLIDAS, LIQUIDOS y LIOFILIZADOS_NO_ONCO.
2. Los alias especificos quedan con `fuente_origen = 'riesgos_proyectos'`.
3. Los alias especificos no afectan SRAM ni margen.
4. Los alias normales no multiplican riesgos hacia mas de una planta.
5. Los alias con destinos faltantes no se aplican hasta que el `plant_id` exista en `dim_planta`.
6. Gold y mapa reciben los `plant_id` homologados desde Silver.

## Pendientes

- Validar con negocio si ALMACENES, CEDE, FARMACIAS_LA_PAZ, IGEIA, REHIDRATACION y SANEFRO deben agregarse a `dim_planta`.
- Definir `marco_sanitario`, `complejidad_operativa`, `es_planta_mapa` y `clasificacion_validada` para esas plantas.
- Reejecutar el MERGE de alias despues de resolver o aceptar los plant_id pendientes, para activar los alias que hoy se omiten por no tener destino en `dim_planta`.

## Estado aplicado el 2026-07-30

Se conecto correctamente a BigQuery con el proyecto `psa-intreg-aad`.

Se creo la tabla aislada:

`psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias_origen`

Se ejecuto MERGE de alias especificos para `fuente_origen = 'riesgos_proyectos'`.

Resultado:

- 18 alias activos insertados o actualizados.
- `dim_planta_alias` global no recibio alias con fuente `riesgos_proyectos`.
- `vw_riesgos_proyectos_planta_mes` fue reemplazada para usar primero `dim_planta_alias_origen` y despues fallback global.
- ABCE quedo validado en cuatro plantas: ELECTROLIT, FORMAS_SOLIDAS, LIQUIDOS y LIOFILIZADOS_NO_ONCO.
- Centro de Mezclas Culiacan y Centro de Mezclas Hospital Espanol quedaron validados hacia SAFE.

No se insertaron nuevos registros en `dim_planta`.

Siguen pendientes porque no existen todavia como `plant_id` activos:

- ALMACENES
- CEDE
- FARMACIAS_LA_PAZ
- IGEIA
- REHIDRATACION
- SANEFRO
