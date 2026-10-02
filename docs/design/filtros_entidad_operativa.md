# Filtros por entidad operativa

## Comportamiento esperado

El usuario puede usar `unidad_operativa` para abrir una familia de nodos. Por ejemplo, al elegir SAFE se muestran las entidades SAFE disponibles.

Cuando el usuario elige una entidad especifica, el tablero debe comportarse como una vista de ese nodo:

- mapa: resalta el nodo seleccionado;
- tooltip: explica solo el nodo bajo hover;
- panel lateral: muestra riesgos y proyectos solo de esa entidad;
- filtros activos: muestran la entidad seleccionada;
- ranking contextual: respeta la entidad cuando aplica.

## Jerarquia de lectura

La lectura de filtros debe seguir esta jerarquia:

```text
unidad_negocio
licencia_establecimiento
unidad_operativa
entidad_operativa_id / entidad_operativa_nombre
clasificacion
riesgo / proyecto
```

`unidad_operativa` nunca debe reemplazar a `entidad_operativa_id` cuando ya se eligio una entidad.

## Contrato frontend/backend

El detalle usa el endpoint existente:

```text
GET /api/risks/plants/{plant_id}/detail
```

La llamada debe incluir, cuando exista:

```text
unidad_negocio
unidad_operativa
entidad_operativa_id
```

El backend debe aplicar `entidad_operativa_id` como filtro principal. `plant_id` solo es respaldo cuando no existe entidad informada.
