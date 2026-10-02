# Resumen ejecutivo directivo

## Objetivo de la vista

El mapa ejecutivo muestra donde esta concentrada la atencion de riesgo por planta o entidad operativa.

La lectura debe poder hacerse en menos de un minuto:

- Que entidad esta en rojo.
- Que entidad tiene riesgo nuevo.
- En que capa ocurre el riesgo: Establecimiento, Producto o Regulatorio.
- Cual es la accion sugerida.

## Lectura del mapa

Cada burbuja tiene tres capas:

| Capa | Que representa |
|---|---|
| Centro | Establecimiento |
| Anillo 1 | Producto |
| Anillo 2 | Regulatorio |

El color de cada capa se calcula por el nivel de riesgo dominante:

| Color | Significado |
|---|---|
| Verde | Riesgo menor o situacion bajo monitoreo ordinario |
| Amarillo | Riesgo mayor bajo seguimiento |
| Rojo | Riesgo critico vigente |
| Gris | Sin datos o pendiente de clasificacion/fuente |
| Amarillo prendido | Hay riesgo nuevo no critico |
| Rojo prendido | Hay riesgo nuevo critico o una condicion roja con riesgo nuevo |

## Halo visual

El halo indica que hay riesgo nuevo. No significa que SRAM sea el disparador principal.

La regla de riesgo nuevo es:

```text
fecha_inicio_del_riesgo posterior al 31 de enero de 2026
```

## Resumen directivo

La tarjeta de resumen arriba del mapa indica:

- Numero de entidades en rojo.
- Numero de entidades con riesgo nuevo.
- Entidad prioritaria para revisar primero.

Los chips del resumen tambien funcionan como filtros para explorar el dashboard.

## Ranking secundario

El ranking de riesgos permanece disponible como seccion secundaria debajo del mapa.

No compite con el mapa principal, pero permite abrir el detalle cuando la direccion quiera entender por que una entidad quedo priorizada.

