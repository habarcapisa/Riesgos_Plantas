# Filtros por unidad operativa

## Objetivo UX

El dashboard debe permitir leer el riesgo desde lo macro hacia lo micro:

1. Unidad de negocio.
2. Licencia / establecimiento.
3. Unidad operativa.
4. Alcance del riesgo.
5. Estado o nivel de atencion.
6. Planta o entidad operativa.

## Valor del filtro

`unidad_operativa` permite distinguir si el usuario esta viendo:

- Plantas productivas.
- Centros SAFE.
- Farmacias La Paz.
- Unidades Sanefro.
- Almacenes.
- CEDE/STELLAB.
- IGEIA.
- Rehidratacion.

Esto evita que diferentes nodos se mezclen en una sola burbuja agregada.

## Default

La vista inicial usa:

`unidad_operativa = PLANTAS`

Esto conserva el mapa ejecutivo principal solicitado por negocio.

## Comportamiento esperado

| Seleccion | Resultado esperado |
|---|---|
| PLANTAS | Muestra plantas productivas con posiciones validadas. |
| SAFE | Muestra centros/laboratorios SAFE por nodo original. |
| FARMACIAS_LA_PAZ | Muestra farmacias o ubicaciones originales. |
| SANEFRO | Muestra unidades Sanefro originales. |
| ALMACENES | Muestra almacenes/CDN originales. |
| CEDE | Muestra CEDE/STELLAB si existe en datos. |
| IGEIA | Muestra IGEIA si existe en datos. |
| REHIDRATACION | Muestra Rehidratacion si existe en datos. |

## Posiciones de mapa

Para PLANTAS se usan posiciones validadas.

Si una planta esta en `PLANTAS` pero todavia no tiene posicion oficial, se muestra con posicion temporal separada y `sinPosicionMapa = true`. Esto evita perder nodos como AISSA o WACO mientras se valida su coordenada oficial.

Para otras unidades, si no hay posicion de mapa oficial, la vista Gold genera una distribucion temporal estable para evitar que los nodos se encimen. Esas filas conservan `sinPosicionMapa = true` y `fuente_definicion = layout_temporal_unidad_operativa_por_validar`.

La UI debe mostrar el nodo porque tiene datos reales, pero esas coordenadas no deben interpretarse como posicion oficial.

## Microcopy recomendado

- "Unidad operativa": agrupador del tipo de operacion.
- "Planta / entidad": nodo exacto que contiene los riesgos.
- "Sin posicion de mapa configurada": el nodo tiene datos, pero aun no cuenta con coordenada validada para el mapa.

## Regla visual

No cambiar la semantica del semaforo:

- Verde.
- Amarillo.
- Rojo.
- Amarillo prendido.
- Rojo prendido.
- Sin datos.

El filtro no cambia la regla de color; solo cambia el conjunto de nodos evaluados.
