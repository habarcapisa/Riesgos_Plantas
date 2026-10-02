# Foco por riesgo nuevo

## Cambio funcional

La regla principal del foco prendido cambia de SRAM a riesgo nuevo.

Regla anterior:

- El foco del mapa se prendia principalmente por SRAM vigente, homologada y atribuible a planta.

Regla nueva:

- El foco se prende cuando una planta tiene al menos un riesgo nuevo.
- Un riesgo nuevo es cualquier riesgo con `fecha_inicio_del_riesgo` posterior al 31 de enero de 2026.
- La comparacion oficial es: `fecha_inicio_del_riesgo > 2026-01-31`.

## Definicion de riesgo nuevo

Un registro cuenta como riesgo nuevo si:

- Esta habilitado para visualizacion.
- Pertenece al ultimo mes visible actual.
- Tiene planta homologada.
- Tiene `fecha_inicio_del_riesgo`.
- La fecha de inicio, convertida a fecha calendario, es posterior a `DATE '2026-01-31'`.

En BigQuery:

```sql
DATE(fecha_inicio_del_riesgo) > DATE '2026-01-31'
```

Si el campo viene como texto:

```sql
DATE(SAFE_CAST(fecha_inicio_del_riesgo AS TIMESTAMP)) > DATE '2026-01-31'
```

## Color del evento

La vista `vw_estado_evento_riesgo_nuevo_planta_mes` calcula:

| Condicion | foco_prendido | evento_color |
|---|---:|---|
| Sin riesgos nuevos | FALSE | NULL |
| Al menos un riesgo nuevo no critico | TRUE | yellow_on |
| Al menos un riesgo nuevo critico | TRUE | red_on |

## Combinacion con color base

El foco no reemplaza el riesgo base. Lo intensifica.

El color base se calcula por nivel dominante del riesgo:

- Critico -> rojo.
- Mayor -> amarillo.
- Menor -> verde.
- Sin nivel o sin datos -> gris.

Avance, plan, diferencia contra plan y proyectos asociados quedan como contexto operativo; no determinan el color base.

| Color base | Riesgo nuevo | Riesgo nuevo critico | Estado final |
|---|---:|---:|---|
| green | No | No | green |
| yellow | No | No | yellow |
| red | No | No | red |
| gray o NULL | No | No | gray |
| green | Si | No | yellow_on |
| yellow | Si | No | yellow_on |
| gray o NULL | Si | No | yellow_on |
| red | Si | No o Si | red_on |
| cualquier color | Si | Si | red_on |

## SRAM en el modelo

SRAM no se elimina.

Permanece como contexto en:

- Tooltips del mapa.
- Panel lateral de detalle.
- Resumen SRAM.
- Validaciones de consistencia.

Pero SRAM ya no debe ser la causa principal de:

- `foco_prendido`.
- `evento_color`.
- `estado_final` prendido.

Una planta con SRAM pero sin riesgo nuevo debe quedar con foco apagado.

## Vistas involucradas

Vista nueva:

- `psa-intreg-aad.riesgos_plantas_gold.vw_estado_evento_riesgo_nuevo_planta_mes`

Vistas ajustadas:

- `psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes`
- `psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual`

Vista conservada:

- `psa-intreg-aad.riesgos_plantas_gold.vw_estado_evento_sram_planta_mes`

## Consultas de validacion

Las consultas estan en:

```text
sql/quality/validar_foco_riesgos_nuevos.sql
```

Validan:

- Riesgos nuevos por planta.
- Estado final del mapa con nueva regla.
- Casos con SRAM sin riesgo nuevo, que deben quedar con foco apagado.

## Pendientes de validacion de negocio

- Confirmar que el corte `31/01/2026` permanece fijo o si debe parametrizarse por ciclo PLP.
- Confirmar si un riesgo nuevo menor siempre debe prender amarillo o si algunos menores deben quedar solo como contexto.
- Confirmar si una planta sin color base pero con riesgo nuevo critico debe quedar siempre en rojo prendido.
