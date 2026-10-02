# Matriz De Eventos Detonadores

## Propósito

Los eventos detonadores son señales que prenden el foco de una planta o intensifican su nivel de atención. No sustituyen el riesgo base ni cambian el avance de mitigación. Funcionan como una capa ejecutiva para priorizar revisión, evidencia y escalamiento.

## Regla General

1. Primero se evalúa el riesgo vigente de la planta.
2. Después se evalúa si existe evento detonador activo.
3. Finalmente se calcula el estado oficial con `calculatePlantRiskState`.

## Eventos Oficiales

| Evento | Etiqueta de negocio | Ponderación | Severidad | Prende foco | Puede llevar a rojo |
|---|---|---:|---|---|---|
| RAM | RAM | 1.00 | Alta | Sí | Sí |
| SRAM | SRAM | 1.00 | Alta | Sí | Sí |
| FALSIFICADO | Falsificado | 1.00 | Alta | Sí | Sí |
| QUEJA_CRITICA_CALIDAD | Queja crítica de calidad | 0.85 | Media/alta | Sí | Sí |
| CASO_CRISIS | Caso de crisis | 0.90 | Alta | Sí | Sí |
| CCILE | CCILE | 0.65 | Media | Sí | No necesariamente |
| DESVIACION_RECURRENTE | Desviación recurrente | 0.60 | Media | Sí | No necesariamente |
| CIERRE_RID_FUERA_TIEMPO | Cierre RID fuera de tiempo | 0.55 | Media | Sí | No necesariamente |
| EVENTO_BAJA_PONDERACION | Evento de baja ponderación | 0.35 | Baja | Sí | No |
| NINGUNO | Sin evento detonador | 0.00 | Ninguna | No | No |

## Interpretación

- RAM, SRAM, falsificado y crisis alta pueden activar `Rojo prendido` incluso si no existe una gran cantidad de riesgos operativos.
- Queja crítica de calidad puede elevar la atención por su potencial impacto regulatorio o de calidad.
- CCILE, desviación recurrente y cierre RID fuera de tiempo prenden foco porque muestran una señal activa que debe revisarse.
- Un evento de baja ponderación prende foco, pero normalmente se mantiene en `Amarillo prendido` salvo que conviva con riesgo crítico.

## Gobierno De Datos

- La matriz debe vivir centralizada en backend y frontend para que el mock y la UI compartan el mismo criterio.
- En BigQuery futuro, los eventos deben conservar identificador, fecha, tipo, subtipo, estatus, planta vinculada y evidencia de origen.
- No se deben hardcodear nombres reales de tablas; se usarán variables de entorno y placeholders hasta confirmar fuente oficial.

## Trazabilidad

El panel de detalle debe mostrar el motivo del color en lenguaje de negocio:

- Evento detonador principal.
- Motivo del color.
- Riesgos asociados.
- Acción sugerida.

La lógica numérica puede existir en la capa semántica, pero no debe dominar la lectura visible del usuario de negocio.
