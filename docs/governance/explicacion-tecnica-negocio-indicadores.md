# Explicación técnica y de negocio de indicadores

Proyecto: Matriz de Riesgos Plantas  
Nombre ejecutivo: Cockpit de Desempeño de Riesgos en Plantas  
Fecha: 2026-06-24  
Estado: MVP local en modo mock, preparado para BigQuery

## 1. Propósito del documento

Este documento explica la propuesta de indicadores desde dos ángulos:

- Negocio: qué decisión ayuda a tomar cada indicador y cómo debe interpretarse.
- Técnico: qué campos, filtros y fórmulas se usan para calcularlo.

La intención es que dirección, calidad, plantas, datos y desarrollo compartan una misma definición de las reglas de negocio antes de conectar la fuente real de BigQuery.

## 2. Objetivo de la propuesta

El producto no busca mostrar un dashboard genérico ni una tabla plana. Busca responder:

¿Qué riesgos siguen exponiendo a la operación, cuáles están avanzando, cuáles están desviados contra plan y dónde debe intervenir dirección?

La visual de burbujas se conserva porque fue solicitada por negocio, pero se complementa con indicadores ejecutivos, ranking de intervención, concentración por planta, tendencia mensual y ficha de intervención.

## 3. Qué mide y qué no mide esta versión

### Mide

- Estado actual de riesgos visibles.
- Mitigación real alcanzada.
- Brecha contra plan.
- Exposición pendiente aproximada.
- Carga vencida de proyectos o acciones.
- Riesgos sin ruta de mitigación.
- Prioridad accionable de intervención.
- Concentración de exposición por planta.
- Tendencia mensual simulada en MVP mock.

### No mide todavía

- Probabilidad formal del riesgo.
- Impacto formal del riesgo.
- Matriz formal probabilidad x impacto.
- Riesgo residual validado metodológicamente por probabilidad e impacto.

La fuente actual no contiene campos explícitos de probabilidad e impacto. Por eso, la burbuja no debe interpretarse como una matriz clásica de riesgo probabilidad x impacto. En esta versión, representa criticidad x desviación contra plan.

## 4. Fuente conceptual de datos

La tabla disponible en BigQuery está consolidada por riesgo y contiene mediciones históricas mensuales. Cada registro representa un riesgo agrupado, con avance, plan, carga de proyectos y banderas de visualización.

La app no modifica la fuente. Solo consume datos, aplica reglas semánticas y presenta indicadores.

Variables esperadas para conexión real:

```env
APP_MODE=mock
GCP_PROJECT_ID=TODO_PROJECT
BQ_DATASET_ID=TODO_DATASET
BQ_TABLE_RIESGOS_AGRUPADA=TODO_TABLE
BQ_TABLE_RIESGOS_SILVER=TODO_SILVER_TABLE
BQ_VIEW_ACTUAL=vw_matriz_riesgos_actual
BQ_VIEW_HISTORICO=vw_matriz_riesgos_historico
```

## 5. Regla base de universo visible

Toda lectura de estado actual debe partir de estas banderas:

```sql
WHERE es_ultimo_mes_visible_actual = 1
  AND mostrar_en_visuales = 1
```

Interpretación de negocio:

- `es_ultimo_mes_visible_actual = 1`: asegura que se está viendo el corte actual liberado, no meses anteriores.
- `mostrar_en_visuales = 1`: asegura que solo se muestran riesgos aprobados para visualización.

Regla de gobierno:

- No mezclar histórico con estado actual.
- No mostrar registros ocultos por negocio.
- Si negocio decide que `mostrar_en_visuales` nulo debe mostrarse, el cambio debe documentarse antes de usar `COALESCE(mostrar_en_visuales, 1) = 1`.

## 6. Reglas semánticas principales

### 6.1 Normalización de criticidad

Campo técnico de origen:

```text
nivel_de_riesgo
```

Campo semántico:

```text
nivel_de_riesgo_norm
```

Regla:

```sql
CASE
  WHEN LOWER(TRIM(nivel_de_riesgo)) IN ('critico', 'crítico') THEN 'Crítico'
  WHEN LOWER(TRIM(nivel_de_riesgo)) = 'mayor' THEN 'Mayor'
  WHEN LOWER(TRIM(nivel_de_riesgo)) = 'menor' THEN 'Menor'
  ELSE 'Sin clasificar'
END
```

Interpretación:

La normalización evita que diferencias de acentos, mayúsculas o captura generen categorías separadas.

### 6.2 Peso de criticidad

Campo semántico:

```text
peso_nivel_riesgo
```

Regla:

| Criticidad | Peso |
|---|---:|
| Crítico | 5 |
| Mayor | 3 |
| Menor | 1 |
| Sin clasificar | 0 |

Interpretación:

El peso permite ordenar y ponderar riesgos sin inventar probabilidad o impacto.

### 6.3 Brecha contra plan

Campo semántico:

```text
gap_vs_plan
```

Fórmula:

```sql
avg_avance_real_ajustado - avg_plan_relativo_anio
```

Lenguaje de UI:

```text
Brecha de mitigación
Brecha contra plan
Desviación contra plan
```

Interpretación:

| Resultado | Interpretación |
|---|---|
| `gap_vs_plan >= 0` | La mitigación real está en línea o por arriba de la ruta planeada. |
| `gap_vs_plan < 0` | La mitigación real está por debajo de la ruta planeada. |
| `gap_vs_plan <= -0.15` | Desviación relevante inicial sugerida, sujeta a validación de negocio. |

### 6.4 Tasas operativas

Las tasas deben calcularse con división segura.

```sql
tasa_atraso = SAFE_DIVIDE(proyectos_atrasados, total_proyectos)
tasa_completado = SAFE_DIVIDE(proyectos_completados, total_proyectos)
tasa_sin_proyecto = SAFE_DIVIDE(proyectos_sin_proyecto, total_proyectos)
tasa_en_tiempo = SAFE_DIVIDE(proyectos_en_tiempo, total_proyectos)
```

Interpretación:

Estas tasas explican la composición operativa detrás del riesgo: qué parte está vencida, completada, sin ruta o en tiempo.

### 6.5 Exposición pendiente aproximada

Campo técnico:

```text
exposicion_residual
```

Lenguaje de UI:

```text
Exposición pendiente
```

Fórmula:

```sql
peso_nivel_riesgo * (1 - avg_avance_real_ajustado)
```

Interpretación:

Mide cuánto riesgo ponderado queda por mitigar. Un riesgo crítico con bajo avance conserva mayor exposición pendiente que un riesgo menor o casi mitigado.

Advertencia de gobierno:

Esta no es una medición formal de riesgo residual porque no incluye probabilidad e impacto explícitos. Es una aproximación ejecutiva basada en criticidad y avance pendiente.

### 6.6 Prioridad calculada

Campo técnico:

```text
score_prioridad
```

Lenguaje de UI:

```text
Prioridad calculada
Prioridad de intervención
```

Fórmula:

```sql
peso_nivel_riesgo
* (1 - avg_avance_real_ajustado)
* (1 + tasa_atraso)
* (1 + tasa_sin_proyecto)
```

Interpretación:

El score sube cuando:

- La criticidad es mayor.
- Falta más mitigación.
- Hay acciones vencidas.
- Existen proyectos sin ruta de mitigación.

Este indicador es la base del ranking ejecutivo de intervención.

### 6.7 Acción sugerida

Campo:

```text
accion_sugerida
```

Reglas:

| Condición | Acción sugerida |
|---|---|
| Criticidad Crítico y `proyectos_sin_proyecto > 0` | Asignar ruta de mitigación |
| Criticidad Crítico y `gap_vs_plan <= -0.15` | Escalar a dirección |
| `proyectos_atrasados > 0` y `gap_vs_plan < 0` | Solicitar plan de recuperación |
| `fecha_objetivo_final` vencida y avance menor a 100% | Revisar vencimiento |
| Avance mayor o igual a 100% | Validar cierre documental |
| Otro caso | Monitorear |

Interpretación:

La acción sugerida convierte los indicadores en una recomendación operativa. No sustituye el juicio de calidad o dirección, pero orienta la conversación.

### 6.8 Semáforo de riesgo

Campo:

```text
semaforo_riesgo
```

Reglas:

| Semáforo | Condición |
|---|---|
| Rojo | Crítico con proyectos sin ruta, o Crítico con brecha menor o igual a -15 pp |
| Ámbar | Acciones vencidas con brecha negativa, o cualquier brecha negativa |
| Verde | Brecha mayor o igual a 0 |
| Gris | Datos insuficientes |

Lenguaje de UI:

| Semáforo técnico | Lenguaje visual |
|---|---|
| Rojo | Requiere intervención |
| Ámbar | En observación |
| Verde | En control |
| Gris | Sin datos |

## 7. Diccionario de indicadores ejecutivos

### 7.1 Riesgos en seguimiento

Nombre técnico anterior:

```text
Total de riesgos visibles
```

Fórmula:

```sql
COUNT(*)
```

Filtro base:

```sql
es_ultimo_mes_visible_actual = 1
AND mostrar_en_visuales = 1
```

Interpretación:

Universo activo del corte actual. Es el denominador principal para interpretar el resto de señales.

### 7.2 Exposición crítica

Nombre técnico anterior:

```text
Riesgos críticos
```

Fórmula:

```sql
COUNTIF(nivel_de_riesgo_norm = 'Crítico')
```

Interpretación:

Cuenta riesgos con severidad máxima. No implica por sí solo que estén fuera de plan, pero sí que requieren seguimiento ejecutivo.

### 7.3 Intervención prioritaria

Nombre técnico anterior:

```text
Críticos fuera de plan
```

Fórmula:

```sql
COUNTIF(nivel_de_riesgo_norm = 'Crítico' AND gap_vs_plan < 0)
```

Interpretación:

Riesgos críticos cuya mitigación real está por debajo de la ruta planeada. Este indicador debe recibir atención temprana de dirección.

### 7.4 Mitigación alcanzada

Nombre técnico anterior:

```text
Avance promedio
```

Fórmula sugerida:

```sql
AVG(avg_ponderado_avance)
```

Alternativa actual del MVP:

```sql
AVG(avg_avance_real_ajustado)
```

Interpretación:

Avance real promedio del portafolio de riesgos. Debe validarse si la escala de origen viene en 0-1 o 0-100.

### 7.5 Brecha de mitigación

Nombre técnico anterior:

```text
Gap promedio vs plan
```

Fórmula:

```sql
AVG(gap_vs_plan)
```

Interpretación:

Diferencia promedio entre mitigación real y ruta planeada. Una brecha negativa indica rezago agregado.

### 7.6 Carga vencida

Nombre técnico anterior:

```text
Proyectos atrasados
```

Fórmula:

```sql
SUM(proyectos_atrasados)
```

Interpretación:

Cantidad de acciones o proyectos asociados a riesgos que están fuera de tiempo.

### 7.7 Sin ruta de mitigación

Nombre técnico anterior:

```text
Sin proyecto
```

Fórmula:

```sql
SUM(proyectos_sin_proyecto)
```

Interpretación:

Mide riesgos o componentes que no tienen una ruta clara de mitigación asociada. En riesgos críticos, esta señal debe tratarse como alerta ejecutiva.

### 7.8 Exposición pendiente

Nombre técnico anterior:

```text
Exposición residual
```

Fórmula:

```sql
SUM(exposicion_residual)
```

Interpretación:

Suma de riesgo ponderado aún no mitigado. Es útil para comparar portafolios, plantas o cortes mensuales, pero no debe llamarse riesgo residual formal hasta contar con probabilidad e impacto.

## 8. Visual principal: mapa de criticidad y desviación

El mapa de burbujas usa la siguiente configuración:

| Elemento visual | Campo real |
|---|---|
| Eje X | `peso_nivel_riesgo` |
| Eje Y | `gap_vs_plan` |
| Tamaño | `total_proyectos` |
| Color | `semaforo_riesgo` |
| Etiqueta | `riesgo_ordenado` |

Lenguaje de negocio:

- Eje X: Criticidad del riesgo.
- Eje Y: Desviación contra plan.
- Tamaño: Carga de proyectos asociados.
- Rojo: Requiere intervención.
- Ámbar: En observación.
- Verde: En control.
- Gris: Sin datos.

Lectura ejecutiva:

| Zona | Interpretación |
|---|---|
| Derecha-abajo | Alta criticidad y brecha negativa. Prioridad de intervención. |
| Derecha-arriba | Alta criticidad con mitigación en línea o arriba del plan. Mantener control. |
| Izquierda-abajo | Menor criticidad con rezago. Monitorear recuperación. |
| Izquierda-arriba | Menor criticidad en control. |

Regla técnica importante:

El mapa puede aplicar `jitter` visual determinístico para separar burbujas cercanas. Esto solo altera la posición visual auxiliar, no los valores reales.

Campos reales conservados en tooltip:

- Criticidad real.
- Mitigación real.
- Ruta planeada.
- Brecha real.
- Carga de proyectos.
- Acciones vencidas.
- Sin ruta.
- Acción sugerida.

## 9. Ranking de prioridades de intervención ejecutiva

Orden:

```sql
ORDER BY score_prioridad DESC
```

Columnas o datos visibles:

- Riesgo ordenado.
- Nombre del riesgo.
- Planta.
- Criticidad.
- Semáforo.
- Brecha.
- Acciones vencidas.
- Sin ruta.
- Prioridad calculada.
- Acción sugerida.

Interpretación:

Esta es la visual más accionable para toma de decisiones. El mapa ayuda a ubicar patrones; el ranking responde qué atender primero.

## 10. Concentración de exposición por planta

La columna `Plantas` puede contener múltiples plantas separadas por coma. Para análisis real por planta se debe normalizar con:

```sql
SPLIT(Plantas, ',')
UNNEST(...)
```

Métricas por planta:

- Riesgos.
- Críticos.
- Vencidos.
- Sin ruta.
- Exposición pendiente total.
- Prioridad total.
- Semáforo agregado.

Regla de semáforo agregado sugerida:

| Condición | Semáforo planta |
|---|---|
| Tiene críticos fuera de plan o riesgos sin ruta | Rojo |
| Tiene acciones vencidas | Ámbar |
| Sin señales anteriores | Verde |

## 11. Tendencia de mitigación mensual

La vista histórica debe usar:

```sql
WHERE mostrar_en_visuales = 1
```

No debe filtrar `es_ultimo_mes_visible_actual`, porque eso eliminaría el histórico.

Series esperadas:

- Mitigación real.
- Ruta planeada.
- Brecha.
- Riesgos críticos fuera de plan.
- Acciones vencidas.

En el MVP mock, la tendencia puede estar simulada a partir del corte actual para validar UX. En BigQuery real debe venir de `vw_matriz_riesgos_historico`.

## 12. Popover contextual de KPI

La UI evita mostrar una tabla fija pesada. Al seleccionar una KPI card, se abre un popover con:

- Indicador seleccionado.
- Valor principal.
- Explicación breve.
- Hasta 5 o 6 riesgos que explican la señal.
- Acción visual de "Ver todos".

Reglas de composición:

| KPI | Registros que explica |
|---|---|
| Exposición crítica | `nivel_de_riesgo_norm = 'Crítico'` |
| Intervención prioritaria | Críticos con `gap_vs_plan < 0` |
| Carga vencida | `proyectos_atrasados > 0` |
| Sin ruta de mitigación | `proyectos_sin_proyecto > 0` |
| Exposición pendiente | Ordenados por `exposicion_residual DESC` |
| Brecha de mitigación | Ordenados por `gap_vs_plan ASC` |
| Mitigación alcanzada | Ordenados por menor avance real |
| Riesgos en seguimiento | Universo filtrado completo |

## 13. Arquitectura de cálculo

La lógica crítica debe vivir en la capa semántica o backend, no únicamente en frontend.

Flujo esperado:

```text
BigQuery tabla agrupada
-> Vistas semánticas SQL
-> API FastAPI
-> Frontend React
-> Usuario ejecutivo / calidad / planta
```

En MVP mock:

```text
Mock data
-> Servicio FastAPI
-> Frontend React
```

Endpoints mínimos:

| Endpoint | Uso |
|---|---|
| `GET /health` | Estado del backend |
| `GET /api/risks/current` | Riesgos actuales visibles |
| `GET /api/risks/kpis` | Indicadores ejecutivos |
| `GET /api/risks/bubble` | Dataset del mapa |
| `GET /api/risks/priority` | Ranking de prioridad |
| `GET /api/risks/by-plant` | Concentración por planta |
| `GET /api/risks/history` | Histórico mensual |
| `GET /api/risks/{risk_id}` | Ficha de riesgo |

## 14. Controles de calidad esperados

Validaciones recomendadas:

1. Confirmar que estado actual filtra `es_ultimo_mes_visible_actual = 1`.
2. Confirmar que toda visual filtra `mostrar_en_visuales = 1`.
3. Validar normalización de `Crítico`, `Critico`, `Mayor`, `Menor`.
4. Validar escala de avances: 0-1 vs 0-100.
5. Validar que `total_proyectos = 0` no cause divisiones inválidas.
6. Validar registros sin planta.
7. Validar registros sin nivel de riesgo.
8. Validar que las plantas múltiples se separen correctamente.
9. Validar que el ranking usa `score_prioridad DESC`.
10. Validar que el tooltip no muestra campos técnicos al usuario final.

## 15. Supuestos documentados

- La fuente actual ya está agrupada por riesgo.
- Un riesgo puede estar asociado a varias plantas.
- No existe todavía probabilidad e impacto explícitos.
- `avg_avance_real_ajustado` se interpreta como escala 0-1 en el MVP.
- `gap_vs_plan <= -0.15` es un umbral inicial sugerido, pendiente de confirmación.
- `exposicion_residual` es aproximación ejecutiva, no riesgo residual formal.
- El modo mock se usa para validar producto antes de conectar BigQuery real.
- Los nombres reales de tabla y dataset no deben hardcodearse.

## 16. Preguntas pendientes para negocio

1. ¿La prioridad ejecutiva debe usar cualquier brecha negativa o solo brechas menores a -15 pp?
2. ¿El avance oficial debe ser `avg_ponderado_avance` o `avg_avance_real_ajustado`?
3. ¿Qué define formalmente que un riesgo esté controlado?
4. ¿Existe una fuente con probabilidad e impacto?
5. ¿Quién es dueño de cada riesgo?
6. ¿Qué debe suceder después de "Escalar a dirección"?
7. ¿Cómo se valida cierre documental?
8. ¿Qué riesgos deben excluirse aunque tengan `mostrar_en_visuales = 1`?

## 17. Criterio de éxito ejecutivo

Una persona de dirección debe poder responder en menos de un minuto:

- Cuántos riesgos están en seguimiento.
- Cuánta exposición crítica existe.
- Cuántos riesgos requieren intervención prioritaria.
- Qué plantas concentran más exposición pendiente.
- Qué riesgos atender primero.
- Qué acción se recomienda.
- Si la mitigación mejora o se deteriora en el tiempo.

