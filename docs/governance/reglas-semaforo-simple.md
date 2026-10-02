# Reglas simples del semaforo de riesgos

## Idea principal

El semaforo ayuda a leer rapidamente el estado de riesgo de una planta o riesgo.

Hay dos formas de verlo:

- **Semaforo apagado**: muestra el estado base del riesgo con la informacion de mitigacion, avance, plan y criticidad.
- **Semaforo prendido**: muestra que, ademas del riesgo base, existe una senal activa que requiere mas atencion, por ejemplo RAM, SRAM, queja critica, recurrencia o cierre fuera de tiempo.

El foco prendido **no reemplaza** el riesgo base. Solo lo intensifica para priorizar la revision.

## Tabla ejecutiva

| Estado visible | Tipo | Cuando aparece | Como explicarlo | Accion sugerida |
|---|---|---|---|---|
| Verde | Apagado | No hay riesgo mayor o critico vigente, o el avance va en linea con el plan. | La planta o riesgo no muestra una condicion relevante en este corte. | Mantener monitoreo. |
| Amarillo | Apagado | Existe un riesgo mayor vigente, atraso moderado o diferencia contra plan que requiere seguimiento. | Hay una condicion que debe vigilarse, pero sin senal detonadora activa. | Dar seguimiento y confirmar avance. |
| Rojo | Apagado | Existe un riesgo critico, un atraso relevante contra plan o falta de ruta clara de mitigacion. | Hay una condicion critica que requiere revision prioritaria. | Escalar, revisar plan y definir recuperacion. |
| Amarillo prendido | Prendido | Hay riesgo mayor o condicion de seguimiento y ademas existe un evento detonador activo. | El riesgo base no es el mas critico, pero una senal reciente prende el foco. | Revisar evento, evidencia y contencion. |
| Rojo prendido | Prendido | Hay riesgo critico con evento detonador, o un evento de alto impacto como SRAM, RAM relevante, crisis, falsificado o queja critica. | Es la condicion de mayor atencion: riesgo importante mas senal activa. | Priorizar revision ejecutiva y confirmar accion inmediata. |
| Gris | Sin datos | No hay informacion suficiente para clasificar el corte. | No se puede emitir lectura confiable con los datos disponibles. | Validar fuente, relacion o completitud de datos. |

## Diferencia entre apagado y prendido

| Pregunta | Semaforo apagado | Semaforo prendido |
|---|---|---|
| Que mide? | El estado base del riesgo. | El estado base mas una senal activa. |
| De que depende? | Criticidad, avance, plan, atrasos y ruta de mitigacion. | Eventos detonadores vigentes y atribuibles a planta, producto, lote o riesgo. |
| Cambia el riesgo original? | No. Solo lo clasifica. | No. Solo intensifica la prioridad. |
| Que significa visualmente? | Color sin ondas. | Color con foco/ondas. |
| Para que sirve? | Saber si el riesgo va bien, requiere seguimiento o es critico. | Saber si algo reciente obliga a revisar antes. |

## Eventos que pueden prender el foco

| Evento detonador | Puede prender foco? | Lectura simple |
|---|---|---|
| RAM | Si | Senal de farmacovigilancia que puede requerir revision de impacto. |
| SRAM | Si | Senal severa que requiere atencion prioritaria. |
| Queja critica | Si | Senal de calidad con posible impacto en producto o cumplimiento. |
| CCILE | Si | Senal institucional que requiere seguimiento. |
| Caso de crisis | Si | Evento activo que puede elevar la prioridad. |
| Falsificado | Si | Evento sensible por impacto regulatorio o reputacional. |
| Desviacion recurrente | Si | Repeticion de eventos que puede indicar falla no resuelta. |
| Cierre RID fuera de tiempo | Si | Seguimiento vencido que requiere cierre documental. |
| Evento menor | Puede prender foco amarillo | Senal de menor peso que debe monitorearse. |
| Sin evento | No | El foco permanece apagado. |

## Forma recomendada de explicarlo en reunion

> Primero calculamos el color base: verde, amarillo o rojo, segun criticidad, avance contra plan, atrasos y ruta de mitigacion.

> Despues revisamos si existe una senal detonadora activa, como RAM, SRAM, queja critica, recurrencia o cierre fuera de tiempo.

> Si no hay senal detonadora, el semaforo queda apagado. Si hay senal detonadora, el foco se prende y el riesgo puede mostrarse como amarillo prendido o rojo prendido.

> El foco no inventa un riesgo nuevo. Solo nos dice que ese riesgo o planta debe revisarse antes porque hay una senal activa que puede aumentar la prioridad.

## Regla corta para recordar

| Lectura | Significado |
|---|---|
| Verde | Sin senal relevante en el corte. |
| Amarillo | Requiere seguimiento. |
| Rojo | Requiere revision prioritaria. |
| Amarillo prendido | Seguimiento con senal activa. |
| Rojo prendido | Prioridad critica con senal activa. |
| Gris | No hay datos suficientes. |

