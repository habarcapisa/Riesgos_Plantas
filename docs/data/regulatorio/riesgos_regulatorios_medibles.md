# Riesgos regulatorios medibles

Fecha de auditoria: 2026-08-11

## Nota de uso

La severidad siguiente es preliminar. Debe validarse con Regulatorio antes de convertirla en regla oficial del anillo.

Niveles usados:

- Critico
- Mayor
- Menor
- Sin nivel asignado

## Matriz de riesgos candidatos

| Riesgo regulatorio | Segmento | Regla propuesta | Campos requeridos | Tablas fuente | Granularidad | Nivel sugerido | Viabilidad | Limitaciones |
|---|---|---|---|---|---|---|---|---|
| Registro sanitario vencido | Registros sanitarios | `rgs_vigencia < CURRENT_DATE()` | `rgs_vigencia`, `rgs_id` | `vw_rgs_registro_sanitario` | Registro | Critico | Calculable ahora: 61 casos | Validar si todos los vencidos siguen vigentes operativamente. |
| Registro sanitario por vencer <= 90 dias | Registros sanitarios | Vigencia entre hoy y 90 dias | `rgs_vigencia` | `vw_rgs_registro_sanitario` | Registro | Mayor | Calculable ahora: 4 casos | Validar umbral. |
| Registro sanitario por vencer <= 180 dias | Registros sanitarios | Vigencia entre hoy y 180 dias | `rgs_vigencia` | `vw_rgs_registro_sanitario` | Registro | Menor | Calculable ahora: 11 casos | Puede duplicar lectura de 90 dias; definir prioridad. |
| Registro marcado con riesgo | Registros sanitarios | `rgs_riesgo = TRUE` | `rgs_riesgo`, `rgs_id` | `vw_rgs_registro_sanitario` | Registro | Mayor | Calculable ahora: 78 casos | Validar significado funcional de la bandera. |
| Registro controlado | Controlados | `rgs_controlado = TRUE` | `rgs_controlado` | `vw_rgs_registro_sanitario` | Registro | Mayor | Calculable ahora: 31 casos | Puede ser segmentacion, no necesariamente riesgo. |
| Registro internacional | Registros sanitarios | `rgs_internacional = TRUE` | `rgs_internacional` | `vw_rgs_registro_sanitario` | Registro | Sin nivel asignado | Calculable ahora: 20 casos | No debe verse como riesgo sin regla de negocio. |
| Cambio de titularidad | Registros sanitarios | `rgs_cambio_titularidad = TRUE` | `rgs_cambio_titularidad` | `vw_rgs_registro_sanitario` | Registro | Menor | Calculable ahora: 26 casos | Validar si representa riesgo, tramite o seguimiento. |
| Licencia sanitaria vencida | Licencias sanitarias | Licencia con vigencia menor a hoy | `EST_Documento_Tramite`, `EST_Fecha_vigencia` | `vw_establecimientos` | Licencia | Critico | No viable con datos actuales | 1,672 licencias tienen vigencia nula. |
| Licencia sanitaria por vencer | Licencias sanitarias | Licencia con vigencia dentro de 180 dias | `EST_Fecha_vigencia` | `vw_establecimientos` | Licencia | Mayor | No viable con datos actuales | Vigencia nula para licencias; requiere validacion de fuente. |
| Establecimiento sin licencia vigente | Establecimientos | Planta/establecimiento sin licencia vigente asociada | licencia, establecimiento, vigencia | `vw_establecimientos`, puente licencia-planta | Establecimiento | Critico | Requiere validacion | No se puede calcular si la vigencia de licencia viene nula. |
| Tramite con riesgo regulatorio | Tramites | `TRS_RIESGO_REGULATORIO = TRUE` | `TRS_RIESGO_REGULATORIO` | `VW_TRS_TRAMITE_REGISTRO` | Tramite | Mayor | Calculable ahora: 240 casos | Validar definicion de la bandera. |
| Producto problema | Productos problema | `TRS_PRODUCTO_PROBLEMA = TRUE` | `TRS_PRODUCTO_PROBLEMA`, `RGS_ID` | `VW_TRS_TRAMITE_REGISTRO` | Tramite/registro | Mayor | Calculable ahora: 127 casos | Evitar exponer nombre de producto sin aprobacion. |
| Tramite controlado | Controlados | `TRS_CONTROLADO = TRUE` | `TRS_CONTROLADO` | `VW_TRS_TRAMITE_REGISTRO` | Tramite | Mayor | Calculable ahora: 131 casos | Puede ser segmentacion regulatoria. |
| Tramite prioritario | Tramites | `TRS_TRAMITES_PRIORITARIO = TRUE` | `TRS_TRAMITES_PRIORITARIO` | `VW_TRS_TRAMITE_REGISTRO` | Tramite | Menor | Calculable ahora: 42 casos | Prioridad no necesariamente riesgo. |
| Tramite con prevencion | Prevenciones | `TRS_FECHA_PREVENCION IS NOT NULL` | `TRS_FECHA_PREVENCION` | `VW_TRS_TRAMITE_REGISTRO` | Tramite | Mayor | Calculable ahora: 494 casos | Validar si prevencion cerrada debe seguir contando. |
| Prevencion sin respuesta interna | Prevenciones | Fecha de prevencion con respuesta nula | `est_fecha_pre_seg`, `est_fecha_respuesta` | `vw_est_prevenciones_seguimiento` | Prevencion | Mayor | Calculable ahora: 246 casos | Confirmar flujo y responsable. |
| Prevencion sin respuesta de autoridad | Prevenciones | Fecha de prevencion con respuesta autoridad nula | `est_fecha_autoridad_respuesta_pre_seg` | `vw_est_prevenciones_seguimiento` | Prevencion | Menor | Calculable ahora: 235 casos | Puede no depender de planta. |
| Tramite abierto sin autorizacion | Tramites | Ingreso con autorizacion nula | `TRS_FECHA_INGRESO`, `TRS_FECHA_AUTORIZACION` | `VW_TRS_TRAMITE_REGISTRO` | Tramite | Menor | Calculable ahora: 517 casos | Requiere excluir tramites cerrados por otro estatus. |
| Tramite excede dias contra RIS | Tramites | `TRS_DIFERENCIA_DE_DIAS_CONTRA_RIS > 0` | `TRS_DIFERENCIA_DE_DIAS_CONTRA_RIS` | `VW_TRS_TRAMITE_REGISTRO` | Tramite | Mayor | Calculable ahora: 2,426 casos | Validar umbrales: >0, >30, >90. |
| Estatus COFEPRIS critico | Tramites | Catalogo de estatus definido por negocio | `TRS_ESTATUS_COFEPRIS` | `VW_TRS_TRAMITE_REGISTRO` | Tramite | Sin nivel asignado | Requiere validacion | Falta matriz de estatus critico/no favorable. |
| Planificacion vencida sin ingreso real | Planeacion / seguimiento | Fecha programada o reprogramada menor a hoy con ingreso real nulo | `PTS_FECHA_PROGRAMADA_INGRESO`, `PTS_FECHA_REPROGRAMADA_INGRESO`, `PTS_FECHA_REAL_INGRESO` | `vw_pts_planificacion_tramites_sanitarios` | Plan de tramite | Mayor | Calculable ahora: 21,288 casos | PTS_ID no es unico; validar granularidad. |
| Registro sin establecimiento asociado | Relaciones | Registro sin puente a licencia/planta | `rgs_id`, `plt_id_fabricante`, puente | `vw_rgs_registro_sanitario`, puente futuro | Registro | Sin nivel asignado | Requiere puente | No inventar relacion sin evidencia. |
| Tramite sin registro | Relaciones | Tramite sin `RGS_ID` o sin match a registro | `RGS_ID` | `VW_TRS_TRAMITE_REGISTRO`, `vw_rgs_registro_sanitario` | Tramite | Menor | Requiere validacion | Puede ser valido dependiendo del tipo de tramite. |

## Reglas preliminares de severidad

| Condicion | Nivel preliminar |
|---|---|
| Documento regulatorio critico vencido y vigente para operacion | Critico |
| Registro sanitario vencido | Critico |
| Licencia sanitaria vencida con vigencia confirmada | Critico |
| Registro por vencer <= 90 dias | Mayor |
| Registro por vencer <= 180 dias | Menor |
| Tramite con prevencion abierta | Mayor |
| Tramite marcado como riesgo regulatorio | Mayor |
| Producto problema | Mayor |
| Tramite excede RIS por umbral validado | Mayor o Menor |
| Riesgo sin regla validada | Sin nivel asignado |

## Recomendacion

La primera version del anillo Regulatorio no debe prender color por todas las banderas. Debe empezar con riesgos de alta trazabilidad:

1. Registro sanitario vencido.
2. Registro sanitario por vencer.
3. Tramite con riesgo regulatorio.
4. Producto problema.
5. Tramite con prevencion.
6. Exceso contra RIS con umbral aprobado.
7. Planeacion vencida sin ingreso real, solo despues de validar granularidad.
