# Logica de color por nivel de riesgo

## Proposito

Esta regla define como se asigna el color base del Monitor de Riesgos en Plantas.

El color base representa la criticidad vigente del riesgo. No depende del avance del proyecto, del atraso contra plan ni del numero de proyectos. Esas variables se conservan como contexto operativo para explicar la situacion, pero no cambian el color principal.

## Regla oficial

| Condicion observada | Color base | Lectura ejecutiva |
|---|---|---|
| Existe al menos un riesgo critico vigente | Rojo | Requiere revision prioritaria |
| No hay criticos y existe al menos un riesgo mayor vigente | Amarillo | Requiere seguimiento |
| Solo existen riesgos menores vigentes | Verde | Monitoreo ordinario |
| Hay riesgo sin nivel asignado | Gris | Falta clasificacion para poder interpretar |
| No hay riesgos visibles en el corte | Gris | Sin datos visibles del corte |

## Jerarquia

Cuando una entidad tiene mas de un riesgo, domina el nivel mas alto:

1. Critico
2. Mayor
3. Menor
4. Sin clasificar

Ejemplo: si una planta tiene un riesgo menor y un riesgo mayor, el color base es amarillo. Si tiene un riesgo mayor y uno critico, el color base es rojo.

## Riesgo nuevo y color prendido

El riesgo nuevo no reemplaza el color base. Solo intensifica la lectura visual.

Un riesgo nuevo es un riesgo con:

```text
fecha_inicio_del_riesgo > 2026-01-31
```

| Color base | Riesgo nuevo | Riesgo nuevo critico | Estado visible |
|---|---:|---:|---|
| Verde | No | No | Verde |
| Amarillo | No | No | Amarillo |
| Rojo | No | No | Rojo |
| Gris | No | No | Gris |
| Verde | Si | No | Amarillo prendido |
| Amarillo | Si | No | Amarillo prendido |
| Gris | Si | No | Amarillo prendido |
| Rojo | Si | No | Rojo prendido |
| Cualquier color | Si | Si | Rojo prendido |

## Que variables ya no cambian el color

Estas variables se mantienen en el dashboard, pero como contexto:

- Avance real.
- Plan esperado.
- Diferencia contra plan.
- Proyectos atrasados.
- Proyectos sin ruta.
- Proyectos completados.
- Margen mensual.

Sirven para explicar que esta pasando y para priorizar accion, pero no determinan el color base.

## SRAM y otros eventos

SRAM, CCILE, crisis u otros eventos pueden mostrarse como contexto cuando existan fuentes disponibles. Sin embargo, en esta regla el halo principal del mapa depende de riesgos nuevos, no de SRAM.

