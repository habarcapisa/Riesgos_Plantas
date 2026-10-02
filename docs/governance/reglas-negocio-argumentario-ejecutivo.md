# Argumentario ejecutivo de reglas de negocio

Proyecto: Matriz de Riesgos Plantas  
Nombre ejecutivo: Cockpit de Desempeño de Riesgos en Plantas  
Audiencia: Gerencia de Riesgos, Gerencia de Monitores y KPIs, Dirección de Inteligencia  
Fecha: 2026-06-29  
Estado: Propuesta MVP con datos mock, preparada para conexión gobernada a BigQuery

## 1. Mensaje central

La propuesta no es construir un dashboard decorativo ni una matriz de burbujas aislada. La propuesta es construir un cockpit ejecutivo que convierta información de riesgos, avance de mitigación, señales regulatorias y datos de calidad en decisiones de priorización.

El valor principal es responder, en menos de un minuto:

- Qué riesgos siguen exponiendo a la operación.
- Qué riesgos críticos están fuera de plan.
- Qué plantas concentran mayor exposición.
- Qué eventos regulatorios o de calidad prenden focos de atención.
- Qué riesgos deben revisarse primero.
- Qué acción se recomienda para cada caso.

La lógica está diseñada para respetar trazabilidad, integridad de datos y gobierno de indicadores. No inventa probabilidad ni impacto cuando la fuente no los contiene; usa la criticidad disponible, el avance real, el plan, los atrasos, la falta de ruta y los detonantes regulatorios como señales objetivas de priorización.

## 2. Por qué esta propuesta es defendible

La propuesta se apoya en cuatro principios:

1. Gobierno de datos: cada indicador debe tener una regla visible, trazable y auditable.
2. Gestión de riesgo de calidad: los riesgos se monitorean por criticidad, mitigación y señales de deterioro.
3. Priorización ejecutiva: no basta con contar riesgos; hay que ordenar dónde intervenir.
4. Señales regulatorias y de calidad: eventos como RAM/SRAM, quejas críticas, recurrencias, fallas GMP/BPF o cierres RID fuera de tiempo intensifican la atención, sin reemplazar la evaluación base del riesgo.

La propuesta se alinea conceptualmente con:

- ICH Q9(R1): gestión de riesgo de calidad, monitoreo, revisión y comunicación del riesgo.
- ISO 31000: identificar, analizar, evaluar, tratar, monitorear y comunicar riesgos.
- COSO ERM: conectar riesgo con desempeño y toma de decisiones.
- ALCOA+ / Data Integrity: evitar cálculos ocultos, conservar trazabilidad y no modificar la fuente.

## 3. Qué problema resuelve para cada audiencia

### Gerencia de Riesgos

Necesita saber qué riesgos tienen mayor exposición y cuáles requieren intervención. Para esta audiencia, el cockpit ordena los riesgos con una lógica consistente: criticidad, avance pendiente, desviación contra plan, acciones atrasadas, acciones sin ruta y focos regulatorios.

Valor para Riesgos:

- Prioriza por exposición real de gestión, no solo por volumen de registros.
- Identifica riesgos críticos sin ruta de mitigación.
- Separa riesgos en control de riesgos que requieren escalamiento.
- Da una acción sugerida para iniciar conversación ejecutiva.

### Gerencia de Monitores y KPIs

Necesita indicadores gobernables, comparables y defendibles. Para esta audiencia, el cockpit define reglas claras para universo visible, normalización, tasas, brechas, semáforos y ranking.

Valor para Monitores y KPIs:

- Establece un denominador común: riesgos visibles del corte actual.
- Evita mezclar histórico con estado actual.
- Usa fórmulas simples y auditables.
- Permite revisar tendencia mensual.
- Deja preguntas pendientes documentadas antes de industrializar.

### Dirección de Inteligencia

Necesita convertir datos dispersos en inteligencia accionable. Para esta audiencia, el cockpit conecta datos de matriz de riesgos, avance, proyectos, plantas y señales regulatorias/calidad en un modelo de decisión.

Valor para Inteligencia:

- Estructura una capa semántica reusable para BigQuery.
- Prepara integración futura con fuentes regulatorias y de calidad.
- Permite explicar por qué un riesgo sube o baja en prioridad.
- Habilita una narrativa ejecutiva basada en datos, no en percepciones aisladas.

## 4. Decisión clave: no venderlo como matriz probabilidad x impacto

La fuente actual no contiene campos formales de probabilidad e impacto. Por eso, sería incorrecto presentar esta primera versión como una matriz clásica de riesgo `probabilidad x impacto`.

La lectura correcta es:

```text
Criticidad del riesgo x desempeño de mitigación
```

Esto permite una propuesta honesta y sólida:

- La criticidad viene del nivel de riesgo disponible.
- El desempeño viene de avance real contra plan.
- La exposición pendiente viene del avance que falta.
- La prioridad se intensifica por atrasos, falta de ruta y focos regulatorios.

Si más adelante se incorpora una fuente con probabilidad e impacto, el modelo puede evolucionar a una matriz formal. Hasta entonces, no se inventan esos campos.

## 5. Regla 1: universo visible del corte actual

### Regla

Para cualquier vista de estado actual:

```sql
WHERE es_ultimo_mes_visible_actual = 1
  AND mostrar_en_visuales = 1
```

### Por qué se hizo así

Esta regla protege la lectura ejecutiva. Sin ella, el tablero podría mezclar meses anteriores con el corte actual, duplicar riesgos históricos o mostrar registros que negocio no liberó para visualización.

### Valor de negocio

- Dirección ve el corte correcto.
- Riesgos no toma decisiones con datos vencidos.
- Monitores y KPIs conservan un denominador claro.
- Inteligencia puede auditar qué registros entran a visualización.

## 6. Regla 2: histórico separado del estado actual

### Regla

Para vista histórica:

```sql
WHERE mostrar_en_visuales = 1
```

No se filtra `es_ultimo_mes_visible_actual`.

### Por qué se hizo así

Si el histórico se filtrara por último mes visible, se perdería la evolución mensual. La regla separa dos preguntas distintas:

- Estado actual: cómo estamos hoy.
- Histórico: cómo hemos evolucionado.

### Valor de negocio

Permite revisar si la mitigación mejora o se deteriora con el tiempo, sin contaminar el corte actual.

## 7. Regla 3: normalización de nivel de riesgo

### Regla

Se crea `nivel_de_riesgo_norm`:

| Valor de origen | Valor normalizado |
|---|---|
| Critico / Crítico | Crítico |
| Mayor | Mayor |
| Menor | Menor |
| Nulo, vacío u otro | Sin clasificar |

### Por qué se hizo así

En fuentes reales puede haber diferencias de acento, mayúsculas, espacios o captura. Si no se normaliza, la misma criticidad puede aparecer como categorías distintas.

### Valor de negocio

- Evita conteos incorrectos.
- Mejora consistencia de KPIs.
- Permite comparar plantas y meses.
- Reduce discusión operativa sobre errores de captura.

## 8. Regla 4: peso de criticidad

### Regla

Se asigna `peso_nivel_riesgo`:

| Criticidad | Peso |
|---|---:|
| Crítico | 5 |
| Mayor | 3 |
| Menor | 1 |
| Sin clasificar | 0 |

### Por qué se hizo así

El peso convierte una categoría cualitativa en una señal ordinal para priorizar sin inventar probabilidad ni impacto. Un riesgo crítico debe pesar más que uno mayor, y uno mayor más que uno menor.

### Valor de negocio

Permite construir ranking, exposición pendiente y mapa de burbujas con una regla comprensible para dirección.

## 9. Regla 5: brecha contra plan

### Regla

Se calcula:

```sql
gap_vs_plan = avg_avance_real_ajustado - avg_plan_relativo_anio
```

Lectura:

| Resultado | Interpretación |
|---|---|
| Mayor o igual a 0 | El avance real está en línea o arriba del plan. |
| Menor a 0 | El avance real está debajo del plan. |
| Menor o igual a -0.15 | Atraso relevante inicial, pendiente de confirmación con negocio. |

### Por qué se hizo así

La brecha contra plan conecta el riesgo con desempeño de mitigación. No basta con saber que un riesgo es crítico; también importa si la organización está avanzando según lo comprometido.

### Valor de negocio

- Riesgos identifica desvíos tempranos.
- Monitores y KPIs tienen una señal cuantificable.
- Dirección puede pedir recuperación cuando la brecha se vuelve relevante.

## 10. Regla 6: tasas operativas

### Regla

Se calculan tasas sobre el total de proyectos asociados:

```sql
tasa_atraso = proyectos_atrasados / total_proyectos
tasa_completado = proyectos_completados / total_proyectos
tasa_sin_proyecto = proyectos_sin_proyecto / total_proyectos
tasa_en_tiempo = proyectos_en_tiempo / total_proyectos
```

En BigQuery se debe usar `SAFE_DIVIDE`.

### Por qué se hizo así

Las tasas permiten comparar riesgos con distinto número de proyectos. Un riesgo con 1 proyecto atrasado de 2 no tiene la misma lectura que 1 atrasado de 20.

### Valor de negocio

Permite priorizar por proporción y no solo por volumen absoluto.

## 11. Regla 7: exposición pendiente aproximada

### Regla

Se calcula:

```sql
exposicion_residual = peso_nivel_riesgo * (1 - avg_avance_real_ajustado)
```

Nombre sugerido para negocio:

```text
Exposición pendiente
```

### Por qué se hizo así

Un riesgo crítico con 20% de avance deja más exposición pendiente que un riesgo crítico con 90% de avance. Esta fórmula combina criticidad con mitigación faltante.

### Importante

No debe venderse como riesgo residual formal, porque no incluye probabilidad e impacto. Debe explicarse como una aproximación ejecutiva de exposición pendiente.

### Valor de negocio

Permite comparar plantas, riesgos y periodos con una métrica simple de cuánto queda por mitigar.

## 12. Regla 8: score de prioridad accionable

### Regla

Se calcula:

```sql
score_prioridad =
peso_nivel_riesgo
* (1 - avg_avance_real_ajustado)
* (1 + tasa_atraso)
* (1 + tasa_sin_proyecto)
```

### Por qué se hizo así

La prioridad debe subir cuando se combinan señales de atención:

- Mayor criticidad.
- Mayor avance pendiente.
- Más proporción de acciones atrasadas.
- Existencia de acciones sin ruta.

### Valor de negocio

Este score convierte el tablero en una herramienta de intervención. El mapa muestra el panorama; el ranking dice qué atender primero.

## 13. Regla 9: acción sugerida

### Regla

| Condición | Acción sugerida |
|---|---|
| Riesgo crítico con proyectos sin ruta | Asignar ruta de mitigación |
| Riesgo crítico con brecha <= -15 pp | Escalar a dirección |
| Proyectos atrasados y brecha negativa | Solicitar plan de recuperación |
| Fecha objetivo vencida y avance menor a 100% | Revisar vencimiento |
| Avance mayor o igual a 100% | Validar cierre documental |
| Otro caso | Monitorear |

### Por qué se hizo así

La dirección no solo necesita saber qué está mal; necesita saber cuál es el siguiente movimiento. La acción sugerida traduce el indicador en una conversación de gestión.

### Valor de negocio

- Reduce ambigüedad.
- Homologa criterios de escalamiento.
- Ayuda a preparar comités de seguimiento.
- Facilita rendición de cuentas por planta o dueño.

## 14. Regla 10: semáforo ejecutivo

### Regla base

| Semáforo | Condición |
|---|---|
| Rojo | Crítico sin ruta o crítico con brecha <= -15 pp |
| Amarillo | Brecha negativa o proyectos atrasados con brecha negativa |
| Verde | Brecha >= 0 |
| Gris | Datos insuficientes |

### Por qué se hizo así

El semáforo resume atención ejecutiva, no reemplaza el análisis. Se usa para lectura rápida, mientras el detalle explica la causa.

### Valor de negocio

Permite detectar en segundos riesgos que requieren revisión, sin ocultar los datos que explican el color.

## 15. Regla 11: capa de foco regulatorio

### Principio

El foco regulatorio no reemplaza el riesgo base. Lo activa o intensifica cuando existen eventos regulatorios, de farmacovigilancia, calidad o cumplimiento que pueden elevar la prioridad.

### Detonantes iniciales

| Detonante | Por qué importa |
|---|---|
| RAM | Puede señalar impacto a paciente, farmacovigilancia o necesidad de investigación. |
| SRAM | Señal más severa, con posible necesidad de escalamiento y evidencia robusta. |
| Queja crítica | Puede indicar defecto de calidad, impacto GMP/BPF o necesidad de contención. |
| Falla interna GMP/BPF | Puede comprometer cumplimiento, proceso, documentación o liberación. |
| Cierre RID fuera de tiempo | Indica debilidad de seguimiento, cierre documental o control operativo. |
| Recurrencia en planta | Señala que la mitigación puede no estar siendo efectiva. |
| Integridad de datos | Puede comprometer trazabilidad, confiabilidad y defensa regulatoria. |
| Servicios críticos fuera de control | Puede impactar calidad, continuidad o estado validado. |

### Por qué se hizo así

Un riesgo puede estar arriba del plan y aun así requerir atención si aparece una RAM, SRAM, queja crítica o recurrencia. La capa de foco evita que señales regulatorias relevantes queden escondidas detrás de un avance aparentemente aceptable.

### Valor de negocio

- Riesgos conserva la evaluación base.
- Calidad y monitoreo ven detonantes recientes.
- Dirección identifica riesgos que pueden detonar presión regulatoria o reputacional.
- Inteligencia puede cruzar fuentes de calidad, farmacovigilancia y operación.

## 16. Regla 12: prioridad ajustada por foco

### Regla propuesta

Se conserva `score_prioridad` como base.

Para visualización y ranking se puede usar:

```text
score_prioridad_ajustado = score_prioridad + (score_foco_regulatorio * 1.25)
```

### Por qué se hizo así

El score base explica la prioridad estructural del riesgo. El foco regulatorio agrega una señal coyuntural. Separarlos permite trazabilidad:

- Base: qué tan expuesto está el riesgo por criticidad y avance.
- Foco: qué evento reciente intensifica la atención.
- Ajustado: cómo se ordena para revisión ejecutiva.

### Valor de negocio

Evita que un evento relevante quede enterrado en el ranking sin modificar ni contaminar la matriz original.

## 17. KPIs ejecutivos y razón de negocio

| KPI | Qué mide | Por qué importa |
|---|---|---|
| Riesgos del corte actual | Total de riesgos visibles del mes actual | Define el universo oficial de seguimiento. |
| Riesgos críticos | Riesgos con nivel normalizado Crítico | Dimensiona la exposición severa. |
| Críticos fuera de plan | Críticos con brecha negativa | Identifica intervención prioritaria. |
| Avance real promedio | Mitigación promedio alcanzada | Mide progreso agregado. |
| Diferencia vs plan | Promedio de brecha real contra plan | Mide disciplina de ejecución. |
| Proyectos atrasados | Acciones o proyectos fuera de tiempo | Señala carga operativa vencida. |
| Riesgos sin proyecto | Riesgos con acciones sin ruta | Señala falta de plan de mitigación. |
| Riesgo pendiente ponderado | Suma de exposición pendiente | Aproxima exposición aún no mitigada. |
| Riesgos con foco encendido | Riesgos con detonante regulatorio/calidad | Identifica señales activas de atención. |
| Críticos con foco regulatorio | Críticos además intensificados por eventos | Señala prioridades ejecutivas de mayor sensibilidad. |

## 18. Visuales y por qué se eligieron

### Mapa de burbujas

Se conserva porque negocio lo solicitó y porque permite ver patrones visuales:

- Eje X: criticidad.
- Eje Y: brecha contra plan.
- Tamaño: carga de proyectos.
- Color: estado de atención.
- Ondas o foco: señal regulatoria/calidad activa.

El mapa sirve para entender el panorama.

### Ranking accionable

Es la visual complementaria principal porque responde qué atender primero.

El ranking sirve para decidir.

### Vista por planta

Permite identificar concentración de exposición y llevar la conversación a responsables operativos.

La vista por planta sirve para asignar foco de gestión.

### Histórico mensual

Permite ver si el portafolio mejora o empeora.

El histórico sirve para revisar desempeño y madurez.

## 19. Datos regulatorios y de calidad que sustentan la evolución

La propuesta está preparada para incorporar fuentes gobernadas de:

- Farmacovigilancia: RAM, SRAM, seguimiento de casos.
- Calidad: quejas críticas, desviaciones, CAPA, investigaciones.
- Cumplimiento: hallazgos GMP/BPF, integridad de datos, documentación.
- RID: cierre en tiempo, vencimientos, seguimiento.
- Planta: recurrencias, servicios críticos, condiciones operativas.
- Clientes o señales institucionales: casos sensibles que requieran atención ejecutiva.

En el MVP estos casos pueden estar simulados para validar experiencia y conversación. En conexión real, deben provenir de fuentes autorizadas o vistas semánticas gobernadas.

## 20. Gobierno y trazabilidad

Reglas obligatorias:

- No modificar datos fuente desde la app.
- No hardcodear nombres reales de tablas o credenciales.
- No inventar probabilidad ni impacto.
- No ocultar fórmulas críticas en frontend.
- Documentar supuestos y cambios de umbral.
- Mantener separación entre fuente, capa semántica, API y visual.

La dirección debe poder preguntar "por qué este riesgo está en rojo" y el sistema debe responder con datos:

- Nivel de riesgo.
- Avance real.
- Plan.
- Brecha.
- Proyectos atrasados.
- Proyectos sin ruta.
- Evento detonador.
- Acción sugerida.

## 21. Supuestos que deben comunicarse

1. La fuente actual está agrupada por riesgo.
2. Un riesgo puede asociarse a varias plantas.
3. La fuente actual no contiene probabilidad e impacto formales.
4. La exposición pendiente es una aproximación ejecutiva, no riesgo residual formal.
5. El umbral de -15 puntos porcentuales es inicial y debe validarse con negocio.
6. La escala de avance debe confirmarse: 0-1 o 0-100.
7. Los focos regulatorios deben venir de fuentes gobernadas al pasar de mock a productivo.
8. Un foco regulatorio no prueba causalidad; indica necesidad de revisión prioritaria.

## 22. Narrativa sugerida para vender la idea

Propuesta corta:

> Hoy no necesitamos otro dashboard; necesitamos un cockpit que conecte riesgos, avance de mitigación y señales regulatorias para decidir dónde intervenir. La matriz de burbujas seguirá existiendo, pero estará acompañada por KPIs gobernados, ranking accionable, vista por planta e histórico. La lógica no inventa riesgo: usa criticidad, avance contra plan, proyectos atrasados, falta de ruta y eventos de calidad/regulatorios para priorizar con trazabilidad.

Propuesta para Gerencia de Riesgos:

> Este modelo permite separar los riesgos controlados de los riesgos que requieren intervención. El ranking no se basa en percepción: combina criticidad, avance pendiente, atrasos, falta de ruta y focos regulatorios.

Propuesta para Gerencia de Monitores y KPIs:

> Cada indicador tiene denominador, fórmula, filtro y regla de negocio. Esto permite auditar el corte, comparar periodos y sostener los KPIs ante dirección.

Propuesta para Dirección de Inteligencia:

> La propuesta convierte datos de riesgo, calidad y regulación en una capa semántica de decisión. Es escalable a BigQuery, Cloud Run y futuras fuentes regulatorias sin rehacer la lógica base.

## 23. Cierre ejecutivo

La fortaleza de esta propuesta es que no fuerza a los datos a decir algo que no contienen. En lugar de inventar probabilidad e impacto, usa señales disponibles y defendibles:

- Criticidad declarada.
- Avance real de mitigación.
- Plan esperado.
- Brecha contra plan.
- Acciones atrasadas.
- Acciones sin ruta.
- Exposición pendiente aproximada.
- Detonantes regulatorios y de calidad.

Con esto, el cockpit permite pasar de "ver riesgos" a "gestionar prioridades", que es el punto donde la herramienta empieza a generar valor para riesgos, monitoreo, calidad e inteligencia.
