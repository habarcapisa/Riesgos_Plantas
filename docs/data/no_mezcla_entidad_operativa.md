# No mezcla de entidad operativa

## Regla funcional

`unidad_operativa` es un agrupador. Sirve para filtrar familias de nodos como SAFE, SANEFRO, ALMACENES o PLANTAS.

`entidad_operativa_id` es el nodo especifico del visual. Sirve para mapa, seleccion, tooltip, ranking contextual y panel de detalle.

Cuando el usuario selecciona `unidad_operativa = SAFE`, el tablero puede mostrar todos los centros SAFE. Pero cuando selecciona una entidad concreta, por ejemplo `SAFE_TLATILCO`, todo el detalle debe limitarse a esa entidad.

## Llave correcta

Para `unidad_operativa = PLANTAS`, `plant_id` y `entidad_operativa_id` pueden representar el mismo nodo.

Para `unidad_operativa != PLANTAS`, `plant_id` normalmente representa la planta homologada o agrupador tecnico. No debe usarse como llave unica de detalle porque puede mezclar varias entidades dentro de la misma unidad operativa.

La llave visual recomendada es:

```text
visual_node_id = entidad_operativa_id
visual_node_name = entidad_operativa_nombre
```

## Que se corrigio

El endpoint de detalle ya no usa `plant_id` como respaldo cuando existe `entidad_operativa_id`. Esto evita que un detalle de `SAFE_TLATILCO` consulte todas las filas con `plant_id = SAFE`.

El frontend manda `entidad_operativa_id` en la llamada al detalle y la usa en la llave de cache del panel y del tooltip.

## Validacion

Usar:

```text
sql/quality/validar_no_mezcla_entidad_operativa.sql
```

La validacion compara Tlatilco y Monterrey, revisa el color final por entidad y detecta proyectos de otros centros dentro del detalle de Tlatilco.

## Nota sobre SRAM

SRAM permanece como contexto. Si la fuente SRAM no trae entidad operativa especifica, su granularidad puede seguir siendo por planta homologada. Esa informacion no debe usarse como disparador principal de foco ni como evidencia exclusiva de una entidad SAFE especifica.
