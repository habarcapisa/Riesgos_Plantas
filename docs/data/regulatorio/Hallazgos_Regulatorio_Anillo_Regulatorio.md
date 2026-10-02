# Hallazgos regulatorios candidatos para el Anillo Regulatorio del Monitor de Riesgos

**Subtitulo:** Analisis inicial de informacion disponible en la plataforma de tramites regulatorios  
**Fecha:** 12 de agosto de 2026  
**Documento de trabajo para validacion funcional con Direccion de Regulatorio.**

## 1. Resumen ejecutivo

Se reviso la informacion disponible de la plataforma de tramites regulatorios con el objetivo de identificar senales que puedan alimentar el anillo **Regulatorio** del Monitor de Riesgos en Plantas.

El analisis identifico informacion potencialmente util relacionada con registros sanitarios, establecimientos, licencias sanitarias, tramites, prevenciones, productos problema, tramites controlados y planeacion regulatoria. Estos hallazgos todavia requieren validacion funcional para confirmar si deben considerarse riesgos regulatorios, que severidad deben tener y bajo que umbrales deben mostrarse en el monitor.

El valor esperado del anillo Regulatorio es dar una lectura ejecutiva, por planta o unidad operativa, de senales regulatorias relevantes que hoy podrian estar dispersas en distintas fuentes. La intencion no es reemplazar el criterio del area regulatoria, sino convertir informacion disponible en alertas claras, trazables y utiles para priorizar seguimiento.

La decision que se requiere de Direccion de Regulatorio es seleccionar cuales de estos hallazgos si representan riesgos regulatorios relevantes, cuales deben mostrarse solo como contexto, que severidad corresponde a cada uno y que reglas de umbral deben aplicarse.

## 2. Alcance del analisis

El analisis considero informacion disponible relacionada con:

- Registros sanitarios.
- Establecimientos.
- Licencias sanitarias.
- Tramites regulatorios.
- Prevenciones y seguimiento.
- Planeacion de tramites sanitarios.
- Posibles relaciones entre licencias, plantas, establecimientos y unidades operativas.

Este analisis no modifica la fuente original ni integra todavia los datos al monitor; su proposito es validar con Regulatorio que hallazgos tienen valor para convertirse en indicadores de riesgo.

El documento esta enfocado en hallazgos de negocio y no en la implementacion tecnica. Los nombres de fuentes se incluyen unicamente para trazabilidad.

## 3. Fuentes revisadas

| Fuente revisada | Informacion que contiene | Valor potencial para Regulatorio |
|---|---|---|
| `vw_trs_tramite_registro` | Relacion de tramites con registros | Seguimiento de tramites y senales de riesgo |
| `vw_rgs_registro_sanitario` | Informacion de registros sanitarios | Vencimientos, vigencias y seguimiento de registros |
| `vw_establecimientos` | Informacion de establecimientos | Identificacion y seguimiento de establecimientos |
| `vw_est_tramites` | Tramites asociados a establecimientos | Riesgo por tramite o gestion pendiente |
| `vw_pts_planificacion_tramites_sanitarios` | Planeacion de tramites sanitarios | Compromisos, fechas y planeacion vencida |
| `vw_est_prevenciones_seguimiento` | Seguimiento de prevenciones | Prevenciones abiertas o recurrentes |
| `vw_licencias_sanitarias_plantas` | Licencias sanitarias asociadas a plantas | Seguimiento de licencias |
| `vw_relacion_titular_planta_establecimiento` | Relacion entre titular, planta y establecimiento | Base para conectar regulacion con unidades operativas |

## 4. Hallazgos principales de negocio

| Hallazgo | Que significa | Valor potencial | Validacion requerida |
|---|---|---|---|
| Tramites con riesgo regulatorio | Hay tramites marcados con una bandera de riesgo regulatorio. | Puede servir como senal directa para priorizar seguimiento. | Confirmar que significa la bandera y cuando debe considerarse riesgo. |
| Tramites con producto problema | Existen tramites asociados a un producto identificado como problema. | Ayuda a ubicar productos que requieren atencion regulatoria. | Confirmar si siempre implica riesgo o si depende del estatus del tramite. |
| Tramites controlados | Hay tramites relacionados con productos o procesos controlados. | Permite segmentar tramites de mayor sensibilidad regulatoria. | Confirmar si controlado es riesgo o solo clasificacion. |
| Tramites con prevencion | Hay tramites con prevencion registrada. | Puede indicar necesidad de respuesta, seguimiento o cierre oportuno. | Confirmar si la prevencion abierta debe prender alerta y por cuanto tiempo. |
| Registros sanitarios vencidos | Existen registros cuya fecha de vigencia parece haber concluido. | Podria ser senal prioritaria si el registro esta asociado a operacion activa. | Confirmar si la fecha disponible representa la vigencia oficial. |
| Registros sanitarios por vencer | Hay registros con vigencia cercana a vencer. | Permite anticipar renovaciones y evitar seguimiento reactivo. | Definir umbrales: 90 dias, 180 dias u otro criterio. |
| Licencias sanitarias asociadas a establecimientos | Se identificaron licencias relacionadas con establecimientos y plantas. | Permite lectura regulatoria por planta o unidad operativa. | Confirmar relacion correcta entre licencia, establecimiento y planta. |
| Licencias sanitarias sin vigencia clara | Las licencias revisadas no muestran fecha de vigencia capturada. | Es una alerta de calidad de informacion antes de medir vencimientos. | Confirmar si la licencia no vence o si la fecha no esta disponible. |
| Planeacion vencida o sin ingreso real | Existen compromisos de ingreso planeado sin ingreso real. | Puede anticipar atrasos regulatorios o compromisos no ejecutados. | Confirmar alcance y unidad correcta de medicion. |
| Exceso contra RIS | Hay tramites con diferencia positiva contra dias esperados. | Puede servir como indicador de atraso regulatorio. | Definir umbrales y excepciones por tipo de tramite. |
| Prevenciones sin respuesta | Existen prevenciones sin respuesta interna o de autoridad. | Ayuda a priorizar seguimiento documental. | Confirmar si el riesgo depende de planta, autoridad o equipo regulatorio. |

## 5. Riesgos regulatorios candidatos

| Riesgo candidato | Segmento | Regla preliminar | Severidad sugerida | Valor para direccion | Requiere validacion |
|---|---|---|---|---|---|
| Registro sanitario vencido | Registros sanitarios | Registro con vigencia menor a la fecha actual. | Critico | Senala posible exposicion regulatoria prioritaria. | Si |
| Registro sanitario proximo a vencer | Registros sanitarios | Registro con vencimiento en ventana definida. | Mayor o Menor | Permite anticipar renovacion y evitar vencimiento. | Si |
| Tramite con prevencion abierta | Prevenciones | Tramite con prevencion registrada y sin cierre confirmado. | Mayor | Indica seguimiento pendiente que puede requerir intervencion. | Si |
| Tramite con riesgo regulatorio | Tramites | Tramite marcado como riesgo regulatorio. | Mayor | Ayuda a priorizar tramites sensibles. | Si |
| Producto problema | Productos problema | Tramite asociado a producto problema. | Mayor | Permite seguimiento ejecutivo por producto de atencion. | Si |
| Tramite controlado | Controlados | Tramite marcado como controlado. | Mayor | Permite lectura de tramites de mayor sensibilidad. | Si |
| Planeacion regulatoria vencida | Planeacion / seguimiento | Fecha programada o reprogramada vencida sin ingreso real. | Mayor | Detecta compromisos no ejecutados. | Si |
| Exceso contra RIS | Tramites | Tramite con dias por encima del tiempo esperado. | Mayor o Menor | Monitorea atrasos regulatorios. | Si |
| Licencia sanitaria sin vigencia clara | Licencias sanitarias | Licencia sin fecha de vigencia disponible. | Sin nivel asignado | Muestra una brecha de informacion relevante. | Si |
| Establecimiento sin relacion regulatoria completa | Establecimientos | Sin relacion confiable con licencia o entidad operativa. | Sin nivel asignado | Mejora trazabilidad antes de prender alertas. | Si |

## 6. Que podria mostrarse en el Anillo Regulatorio

El anillo Regulatorio podria mostrar, por planta o unidad operativa, si existen senales regulatorias relevantes asociadas a registros, tramites, licencias o establecimientos.

La lectura esperada seria:

- **Rojo:** senal critica validada por Regulatorio.
- **Amarillo:** senal mayor bajo seguimiento.
- **Verde:** senal menor o controlada.
- **Gris:** sin datos suficientes, sin fuente confiable o pendiente de relacion.

En una etapa posterior, si Regulatorio lo aprueba, el foco prendido podria indicar una senal regulatoria nueva o una senal que requiere atencion prioritaria en el corte mensual.

La definicion final de colores y severidades debe ser validada por Direccion de Regulatorio.

## 7. Decisiones solicitadas a Direccion de Regulatorio

| Decision requerida | Pregunta para Regulatorio |
|---|---|
| Validar valor del hallazgo | Este hallazgo debe considerarse riesgo regulatorio? |
| Definir severidad | Debe clasificarse como Critico, Mayor o Menor? |
| Definir umbral | A partir de cuantos dias o que condicion debe prender alerta? |
| Confirmar fuente oficial | La fuente identificada es confiable para este seguimiento? |
| Confirmar relacion con planta/unidad operativa | Como debe relacionarse con planta, establecimiento o licencia? |
| Definir accion esperada | Que accion deberia detonar este hallazgo? |
| Definir que no mostrar | Que senales no aportan valor para Direccion? |
| Confirmar confidencialidad | Que campos pueden mostrarse y cuales deben permanecer ocultos? |

## 8. Pendientes de validacion

### Pendientes funcionales

- Confirmar severidades.
- Confirmar umbrales de vencimiento y atraso.
- Confirmar que estatus son criticos o no favorables.
- Confirmar vigencia oficial de registros y licencias.
- Confirmar que hallazgos tienen valor para Direccion.
- Confirmar que hallazgos no deben mostrarse.
- Confirmar si producto problema y controlado son riesgos o segmentos.
- Confirmar si una prevencion cerrada debe seguir apareciendo en el mes actual.

### Pendientes tecnicos

- Crear una tabla puente entre informacion regulatoria y entidad operativa.
- Validar porcentaje de relacion entre registros, licencias, establecimientos y plantas.
- Construir las capas de datos definitivas.
- Integrar el contrato al backend.
- Mostrar el anillo Regulatorio en frontend.
- Definir reglas de seguridad para no exponer campos sensibles.

## 9. Propuesta de siguiente paso

Se recomienda realizar una sesion de validacion con Direccion de Regulatorio para revisar los hallazgos candidatos y seleccionar cuales deben avanzar a una primera version del anillo Regulatorio. Despues de esa validacion se podra construir el linaje de datos y definir las reglas de color y severidad.

Dinamica propuesta:

1. Revisar hallazgos.
2. Marcar cuales tienen valor.
3. Asignar severidad preliminar.
4. Definir umbrales.
5. Confirmar fuente oficial.
6. Priorizar el MVP del anillo Regulatorio.

## 10. Anexos

### Anexo A. Inventario de fuentes revisadas

Se revisaron 58 vistas disponibles. Para la primera fase, se priorizaron las fuentes relacionadas con registros sanitarios, tramites, establecimientos, licencias, prevenciones y planeacion regulatoria.

### Anexo B. Riesgos candidatos con informacion disponible

Los riesgos candidatos con mayor trazabilidad inicial son:

- Registro sanitario vencido.
- Registro sanitario proximo a vencer.
- Tramite con riesgo regulatorio.
- Producto problema.
- Tramite con prevencion.
- Tramite con exceso contra RIS.
- Planeacion regulatoria vencida.

### Anexo C. Consideraciones de calidad de datos

- Algunas licencias sanitarias no muestran fecha de vigencia capturada.
- Algunas llaves tecnicas no son unicas por si solas y requieren criterio adicional.
- La relacion entre informacion regulatoria y planta debe validarse con una tabla puente.
- Los campos sensibles no deben exponerse en visuales, reportes ni muestras.

### Anexo D. Contrato preliminar del anillo Regulatorio

El anillo Regulatorio deberia entregar, como minimo:

- Unidad de negocio.
- Licencia o establecimiento.
- Unidad operativa.
- Entidad operativa.
- Clasificacion fija: Regulatorio.
- Fecha de corte.
- Riesgo regulatorio.
- Segmento regulatorio.
- Severidad.
- Estado visual.
- Motivo del color.
- Accion sugerida.
- Fuente de informacion.
- Confianza de relacion.

## Cierre

Este documento presenta hallazgos candidatos, no reglas definitivas. La validacion de Direccion de Regulatorio es necesaria para convertirlos en indicadores oficiales del anillo Regulatorio del Monitor de Riesgos en Plantas.
