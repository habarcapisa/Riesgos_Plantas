# AGENTS.md â€” Matriz de Riesgos Plantas

## InstrucciÃ³n principal para Codex

Este archivo es la fuente principal de contexto del proyecto. Antes de escribir cÃ³digo, debes leer completo este archivo y despuÃ©s revisar los documentos complementarios en `docs/`.

El objetivo no es crear un dashboard genÃ©rico. El objetivo es construir un producto web robusto para gestiÃ³n ejecutiva y operativa del desempeÃ±o de riesgos en plantas.

El proyecto debe incluir el mapa de burbujas solicitado por negocio, pero debe ir mÃ¡s allÃ¡ de ese grÃ¡fico. El producto debe complementar el mapa de burbujas con KPIs, ranking accionable, vista por planta, histÃ³rico mensual, detalle de riesgo y centro de acciÃ³n.

## Nombre del proyecto

Matriz de Riesgos Plantas

## Nombre ejecutivo sugerido

Cockpit de DesempeÃ±o de Riesgos en Plantas

## Ruta local esperada

C:\dev\matriz-riesgos-plantas

## Contexto de la reuniÃ³n

Texto de la invitaciÃ³n de negocio:

Buenos dÃ­as.
Extiendo esta invitaciÃ³n con el propÃ³sito de revisar y alinear el alcance, diseÃ±o y lÃ³gica del indicador de desempeÃ±o de riesgo en plantas, basado en la matriz de riesgos (burbujas).

## InterpretaciÃ³n del requerimiento

Negocio estÃ¡ solicitando revisar una matriz de riesgos basada en burbujas. Sin embargo, los datos disponibles no representan todavÃ­a una matriz formal de riesgo `probabilidad x impacto`. La tabla disponible representa una tabla histÃ³rica agrupada por riesgo, donde mes a mes se mide avance de mitigaciÃ³n de riesgos asociados a plantas y proyectos.

Por eso, la primera versiÃ³n del producto debe medir principalmente:

1. Estado actual de los riesgos visibles.
2. Avance real de mitigaciÃ³n.
3. Cumplimiento contra plan.
4. Riesgos crÃ­ticos fuera de plan.
5. Riesgos sin proyecto o sin ruta clara.
6. Proyectos atrasados.
7. ExposiciÃ³n residual aproximada.
8. Prioridad accionable.
9. EvoluciÃ³n histÃ³rica mensual.

No inventar probabilidad o impacto si esas columnas no existen. Si el usuario pide una matriz formal de probabilidad x impacto, documentar que se requiere enriquecer la fuente con esos campos.

## Objetivo ejecutivo del producto

Responder visualmente:

Â¿QuÃ© riesgos siguen exponiendo a la operaciÃ³n, cuÃ¡les estÃ¡n avanzando, cuÃ¡les estÃ¡n fuera de plan y dÃ³nde debe intervenir direcciÃ³n?

## Principio de diseÃ±o

No construir solo una visual decorativa.

El mapa de burbujas debe existir porque negocio lo pidiÃ³. Pero el valor real debe venir de:

- KPIs ejecutivos.
- Ranking de prioridad accionable.
- ExposiciÃ³n residual.
- Gap contra plan.
- Riesgos crÃ­ticos sin proyecto.
- Riesgos crÃ­ticos fuera de plan.
- EvoluciÃ³n histÃ³rica.
- Vista por planta.
- Centro de acciÃ³n.

## Frase ejecutiva recomendada

No vamos a construir solo una matriz de burbujas. Vamos a construir un cockpit de desempeÃ±o de riesgos en plantas, alineado a buenas prÃ¡cticas de gestiÃ³n de riesgo, donde la burbuja serÃ¡ una visual principal, pero complementada con KPIs, ranking de prioridad y tendencia histÃ³rica. El valor no serÃ¡ ver muchos puntos en una grÃ¡fica, sino identificar quÃ© riesgos crÃ­ticos siguen exponiendo a la operaciÃ³n y quÃ© acciones requieren intervenciÃ³n.

## EstÃ¡ndares y marcos de referencia

El producto debe usar conceptos ya establecidos. No reinventar la rueda.

### ICH Q9(R1) â€” Quality Risk Management

Usar como referencia conceptual para gestiÃ³n de riesgo de calidad en ambiente farmacÃ©utico. El producto debe apoyar decisiones de calidad mÃ¡s informadas, oportunas y basadas en riesgo.

AplicaciÃ³n prÃ¡ctica al proyecto:

- Identificar riesgos.
- Evaluar severidad.
- Controlar y mitigar.
- Comunicar estado del riesgo.
- Revisar periÃ³dicamente el avance.
- Evitar subjetividad excesiva mediante reglas transparentes.

### ISO 31000 â€” Risk Management

Usar como referencia conceptual para el ciclo de gestiÃ³n de riesgos:

- Identificar.
- Analizar.
- Evaluar.
- Tratar.
- Monitorear.
- Revisar.
- Comunicar.

AplicaciÃ³n prÃ¡ctica al producto:

- Vista actual: monitoreo.
- HistÃ³rico: revisiÃ³n.
- Ranking accionable: tratamiento/priorizaciÃ³n.
- Vista por planta: anÃ¡lisis.
- Centro de acciÃ³n: respuesta.

### COSO ERM â€” Enterprise Risk Management

Usar como referencia conceptual para conectar riesgos con desempeÃ±o, estrategia y toma de decisiones.

AplicaciÃ³n prÃ¡ctica:

- El producto debe ayudar a direcciÃ³n a decidir dÃ³nde intervenir.
- No solo mostrar datos, sino priorizar.
- El riesgo debe estar conectado con desempeÃ±o de mitigaciÃ³n.

### Data Integrity / ALCOA+

El producto debe respetar principios de integridad de datos.

AplicaciÃ³n prÃ¡ctica:

- No modificar datos fuente desde la app.
- Mantener trazabilidad de reglas SQL.
- Documentar supuestos.
- Evitar cÃ¡lculos ocultos.
- Cuidar completitud, consistencia y exactitud.
- Documentar nulos y reglas de normalizaciÃ³n.
- Separar capa fuente, semÃ¡ntica y visual.

## Contexto de datos

La tabla disponible viene de BigQuery y fue exportada a formato `.md` para anÃ¡lisis.

La tabla ya estÃ¡ agrupada por riesgo. Un riesgo puede tener varios proyectos asociados en PWA, pero esta tabla ya viene consolidada. Existe una tabla en capa silver sin agrupar por riesgo que puede utilizarse despuÃ©s para drill-down a nivel proyecto.

La tabla es histÃ³rica. Cada mes se llenan o liberan avances.

El objetivo principal es medir el avance actual. El mes actual visible se determina con:

es_ultimo_mes_visible_actual = 1

TambiÃ©n existe:

mostrar_en_visuales = 1

La aplicaciÃ³n debe usar estas banderas para no mezclar histÃ³rico con estado actual.

## Tabla principal

AÃºn falta confirmar el nombre real de la tabla BigQuery. Por ahora usar variables de entorno y placeholders.

Placeholder:

PROJECT_ID.DATASET_ID.TABLE_MATRIZ_RIESGOS_AGRUPADA

Variables esperadas:

GCP_PROJECT_ID=psa-intreg-aad
BQ_DATASET_ID=TODO_DATASET
BQ_TABLE_RIESGOS_AGRUPADA=TODO_TABLE
BQ_TABLE_RIESGOS_SILVER=TODO_SILVER_TABLE
BQ_VIEW_ACTUAL=vw_matriz_riesgos_actual
BQ_VIEW_HISTORICO=vw_matriz_riesgos_historico

## Esquema BigQuery de la tabla agrupada

Campos disponibles:

| Campo | Tipo | Modo | Uso |
|---|---|---|---|
| riesgo | STRING | NULLABLE | Nombre/descripciÃ³n del riesgo |
| anio_plp | INTEGER | NULLABLE | AÃ±o PLP |
| fecha_mes | DATE | NULLABLE | Mes de mediciÃ³n |
| mes | STRING | NULLABLE | Nombre del mes |
| meta_adicional | STRING | NULLABLE | Meta/adicional |
| fecha_inicio_del_riesgo | TIMESTAMP | NULLABLE | Fecha de inicio del riesgo |
| indicador_calidad | STRING | NULLABLE | Indicador de calidad relacionado |
| unidad_negocio | STRING | NULLABLE | Unidad de negocio |
| Plantas | STRING | NULLABLE | Planta o plantas asociadas |
| num_riesgo | INTEGER | NULLABLE | NÃºmero del riesgo |
| riesgo_ordenado | STRING | NULLABLE | Identificador ordenado, ejemplo R 1 |
| tipo_de_proyecto | STRING | NULLABLE | Tipo de proyecto: ContenciÃ³n, RemediaciÃ³n u otro |
| clasificacion_de_proyecto | STRING | NULLABLE | Operativo, inversiÃ³n u otra clasificaciÃ³n |
| nivel_de_riesgo | STRING | NULLABLE | Critico/CrÃ­tico, Mayor, Menor |
| avg_avance_real_final | FLOAT | NULLABLE | Avance real final promedio |
| avg_plan_relativo_anio | FLOAT | NULLABLE | Plan relativo anual |
| avg_avance_real_ajustado | FLOAT | NULLABLE | Avance real ajustado |
| avg_ponderado_avance | FLOAT | NULLABLE | Avance ponderado |
| total_proyectos | INTEGER | NULLABLE | Total de proyectos asociados |
| proyectos_completados | INTEGER | NULLABLE | Proyectos completados |
| proyectos_atrasados | INTEGER | NULLABLE | Proyectos atrasados |
| proyectos_sin_proyecto | INTEGER | NULLABLE | Proyectos sin proyecto o sin ruta |
| proyectos_en_tiempo | INTEGER | NULLABLE | Proyectos en tiempo |
| fecha_objetivo_final | DATE | NULLABLE | Fecha objetivo final |
| fecha_cuartil_real | DATE | NULLABLE | Fecha de cuartil real |
| lunes_mas_cercano_antes_del_7_habil | DATE | NULLABLE | Fecha operativa de corte |
| fecha_liberacion_visual | DATE | NULLABLE | Fecha de liberaciÃ³n visual |
| estatus_riesgo | STRING | NULLABLE | Estatus del riesgo |
| es_muestra_cuartil | INTEGER | NULLABLE | Bandera de muestra cuartil |
| mostrar_en_visuales | INTEGER | NULLABLE | Bandera de visualizaciÃ³n |
| es_ultimo_mes_visible_actual | INTEGER | NULLABLE | Bandera de mes actual visible |
| ultimo_con_resultado_riesgo | INTEGER | NULLABLE | Ãšltimo registro con resultado del riesgo |
| tipo_de_proyecto_final | STRING | NULLABLE | Tipo de proyecto final homologado |

## Observaciones reales del contenido

El archivo exportado de BigQuery muestra riesgos como:

- AutorizaciÃ³n de Licencia.
- AutorizaciÃ³n de LÃ­nea.
- Cierre de establecimiento.
- HVAC EstÃ©riles + Planta de emergencia.
- Inconsistencias en gestiÃ³n de controlados.
- Incumplimiento con estÃ¡ndares FDA al SGC de la planta.
- Insulina NPH, Insulina R, EPO y Soma.
- MARA: Vitafusin.
- PNC Controlado sin destruir desde 2023.
- ProhibiciÃ³n de Uso Laboratorio para producto manufacturado por otros.
- RemediaciÃ³n de sistemas crÃ­ticos HVAC, ACLA, WFI.
- AlmacÃ©n automatizado de PT no cumple con condiciones de temperatura.
- AprobaciÃ³n protocolo estudio clÃ­nico FDA.
- Ausencia de validaciÃ³n cadena frÃ­a.
- Capacidad del sistema HVAC insuficiente.
- Compatibilidad de giros.
- ContaminaciÃ³n MB recurrente.
- CorrecciÃ³n del loop de WFI.
- Deficiencias en piso tÃ©cnico y HVAC.
- Desabasto.
- Edificio B FS/LNO con incumplimiento en presiones diferenciales.
- FDE en WFI por utilizar un tanque deforme.
- Glucosa fabricante Roquette.
- HVAC sin control de temperatura y humedad.
- Inadecuada segregaciÃ³n de razones sociales.
- Incumplimiento a condiciones de marbete.
- IntervenciÃ³n sistema HVAC.
- TecnologÃ­a obsoleta L1 LNO.
- MCR Carboplatino, Citarabina, Idarubicina, Metotrexato.
- Mix Up: Eventos adversos.
- No se cuenta con planta de energÃ­a de emergencia.
- No se realiza prueba de identidad al 100%.
- RecalificaciÃ³n N2, PW, WFI y equipos de manufactura.
- RemediaciÃ³n de laboratorio de control de calidad.
- Respuestas COFEPRIS.
- Uso de agua de pozo.
- Uso de cortinas hawaianas.
- Ãreas clasificadas no cumplen cascadeo de presiones.

Plantas observadas:

- PYMPSA.
- AISSA.
- STELLAB.
- Formas SÃ³lidas.
- AMSA.
- CDN TLJ1.
- CDN Ãlamo.
- OncolÃ³gicos + Inmuno.
- LNO.
- Peni Inyectables.
- ABCE.
- BIOTEC.
- CDN SMO.
- CefalosporÃ­nicos.
- Electrolit.
- Centros de Mezclas.
- Calle 7.
- LÃ­quidos.
- Peni Orales.
- SANEFRO.

La columna `Plantas` puede contener mÃºltiples plantas separadas por coma. Para anÃ¡lisis por planta se debe normalizar con SPLIT/UNNEST.

## Reglas de datos

### Vista actual

Toda vista del estado actual debe filtrar:

WHERE es_ultimo_mes_visible_actual = 1
  AND mostrar_en_visuales = 1

Si se detecta que `mostrar_en_visuales` puede venir nulo y negocio quiere mostrar esos registros, se deberÃ¡ documentar y cambiar a:

AND COALESCE(mostrar_en_visuales, 1) = 1

No hacer este cambio sin documentarlo.

### Vista histÃ³rica

La vista histÃ³rica debe usar:

WHERE mostrar_en_visuales = 1

No filtrar `es_ultimo_mes_visible_actual` porque se perderÃ­a el histÃ³rico.

### Nivel de riesgo normalizado

Crear campo:

nivel_de_riesgo_norm

Regla:

- Critico o CrÃ­tico => CrÃ­tico
- Mayor => Mayor
- Menor => Menor
- Null / vacÃ­o / otro => Sin clasificar

SQL:

CASE
  WHEN LOWER(TRIM(nivel_de_riesgo)) IN ('critico', 'crÃ­tico') THEN 'CrÃ­tico'
  WHEN LOWER(TRIM(nivel_de_riesgo)) = 'mayor' THEN 'Mayor'
  WHEN LOWER(TRIM(nivel_de_riesgo)) = 'menor' THEN 'Menor'
  ELSE 'Sin clasificar'
END AS nivel_de_riesgo_norm

### Peso de riesgo

Crear campo:

peso_nivel_riesgo

Regla:

- CrÃ­tico = 5
- Mayor = 3
- Menor = 1
- Sin clasificar = 0

### Gap contra plan

Crear campo:

gap_vs_plan = avg_avance_real_ajustado - avg_plan_relativo_anio

InterpretaciÃ³n:

- gap_vs_plan >= 0: en lÃ­nea o arriba del plan.
- gap_vs_plan < 0: fuera de plan.
- gap_vs_plan <= -0.15: atraso relevante inicial sugerido, sujeto a validaciÃ³n de negocio.

### Tasas

Crear:

tasa_atraso = proyectos_atrasados / total_proyectos
tasa_completado = proyectos_completados / total_proyectos
tasa_sin_proyecto = proyectos_sin_proyecto / total_proyectos
tasa_en_tiempo = proyectos_en_tiempo / total_proyectos

Usar siempre SAFE_DIVIDE en BigQuery.

### ExposiciÃ³n residual aproximada

Crear:

exposicion_residual = peso_nivel_riesgo * (1 - avg_avance_real_ajustado)

Esta mÃ©trica aproxima cuÃ¡nto riesgo queda por mitigar. No es riesgo residual formal porque no hay probabilidad e impacto explÃ­citos. Documentarlo asÃ­.

### Score de prioridad accionable

Crear:

score_prioridad =
peso_nivel_riesgo
* (1 - avg_avance_real_ajustado)
* (1 + tasa_atraso)
* (1 + tasa_sin_proyecto)

InterpretaciÃ³n:

A mayor score, mayor prioridad de intervenciÃ³n.

Este ranking es la propuesta complementaria al mapa de burbujas. Debe ser presentado como una visual mÃ¡s accionable que el mapa.

### AcciÃ³n sugerida

Crear campo:

accion_sugerida

Reglas:

- Si nivel es CrÃ­tico y proyectos_sin_proyecto > 0: Asignar ruta de mitigaciÃ³n.
- Si nivel es CrÃ­tico y gap_vs_plan <= -0.15: Escalar a direcciÃ³n.
- Si proyectos_atrasados > 0 y gap_vs_plan < 0: Solicitar plan de recuperaciÃ³n.
- Si fecha_objetivo_final ya venciÃ³ y avance < 100%: Revisar vencimiento.
- Si avance >= 100%: Validar cierre documental.
- En otro caso: Monitorear.

### SemÃ¡foro de riesgo

Crear campo:

semaforo_riesgo

Reglas iniciales:

- Rojo:
  - nivel CrÃ­tico y proyectos_sin_proyecto > 0
  - nivel CrÃ­tico y gap_vs_plan <= -0.15
- Ãmbar:
  - proyectos_atrasados > 0 y gap_vs_plan < 0
  - gap_vs_plan < 0
- Verde:
  - gap_vs_plan >= 0
- Gris:
  - datos insuficientes

## KPIs principales

### KPI 1 â€” Total de riesgos visibles

COUNT(*)

### KPI 2 â€” Riesgos crÃ­ticos

COUNTIF(nivel_de_riesgo_norm = 'CrÃ­tico')

### KPI 3 â€” Riesgos crÃ­ticos fuera de plan

COUNTIF(nivel_de_riesgo_norm = 'CrÃ­tico' AND gap_vs_plan < 0)

### KPI 4 â€” Avance de mitigaciÃ³n

Usar preferentemente:

AVG(avg_ponderado_avance)

TambiÃ©n mostrar o permitir alternativa:

AVG(avg_avance_real_ajustado)

Pendiente validar si los avances vienen en escala 0-1 o 0-100.

### KPI 5 â€” Gap promedio contra plan

AVG(gap_vs_plan)

### KPI 6 â€” Total de proyectos

SUM(total_proyectos)

### KPI 7 â€” Proyectos atrasados

SUM(proyectos_atrasados)

### KPI 8 â€” Tasa de atraso global

SAFE_DIVIDE(SUM(proyectos_atrasados), SUM(total_proyectos))

### KPI 9 â€” Riesgos con proyectos sin proyecto

COUNTIF(proyectos_sin_proyecto > 0)

### KPI 10 â€” Riesgos crÃ­ticos sin proyecto

COUNTIF(nivel_de_riesgo_norm = 'CrÃ­tico' AND proyectos_sin_proyecto > 0)

### KPI 11 â€” ExposiciÃ³n residual total

SUM(exposicion_residual)

### KPI 12 â€” Riesgos completados

COUNTIF(proyectos_completados = total_proyectos AND total_proyectos > 0)

## OKR sugerido

### Objetivo

Reducir la exposiciÃ³n operativa, regulatoria y de calidad en plantas mediante seguimiento ejecutivo y oportuno de los riesgos priorizados.

### Key Results

1. Lograr que al menos 90% de los riesgos crÃ­ticos visibles del mes estÃ©n en tiempo o completados.
2. Reducir a menos de 10% la proporciÃ³n de proyectos atrasados asociados a riesgos crÃ­ticos.
3. Mantener en 0 los riesgos crÃ­ticos sin proyecto o sin ruta de mitigaciÃ³n.
4. Incrementar mensualmente el avance ponderado de mitigaciÃ³n de riesgos crÃ­ticos.
5. Identificar y escalar el 100% de los riesgos crÃ­ticos con gap negativo mayor a 15 puntos porcentuales contra plan.

## Visual principal â€” Mapa de burbujas

Debe incluirse porque fue solicitado por negocio.

Pero no debe ser la Ãºnica visual.

### ConfiguraciÃ³n recomendada

Eje X:

Severidad del riesgo.

Usar:

peso_nivel_riesgo

Eje Y:

Gap contra plan.

Usar:

gap_vs_plan

TamaÃ±o de burbuja:

total_proyectos

Color:

semaforo_riesgo

Alternativa:

estatus_riesgo

Etiqueta:

riesgo_ordenado

Tooltip:

- riesgo
- riesgo_ordenado
- num_riesgo
- Plantas
- nivel_de_riesgo_norm
- avg_avance_real_ajustado
- avg_plan_relativo_anio
- gap_vs_plan
- total_proyectos
- proyectos_atrasados
- proyectos_sin_proyecto
- fecha_objetivo_final
- tipo_de_proyecto_final
- accion_sugerida
- score_prioridad

### Lectura ejecutiva del mapa

- Derecha-abajo: riesgo severo y fuera de plan. Prioridad ejecutiva.
- Derecha-arriba: riesgo severo pero avanzando bien.
- Izquierda-abajo: riesgo menor con atraso. Monitorear.
- Izquierda-arriba: riesgo menor controlado.

## Visual complementaria obligatoria â€” Ranking de prioridad accionable

Esta visual debe existir porque es mÃ¡s Ãºtil para decidir acciones.

Nombre:

Top Riesgos que requieren intervenciÃ³n

Orden:

score_prioridad DESC

Columnas:

- Riesgo.
- Planta.
- Nivel.
- Avance real.
- Plan.
- Gap.
- Proyectos atrasados.
- Proyectos sin proyecto.
- Fecha objetivo.
- Score.
- AcciÃ³n sugerida.

## PÃ¡ginas del producto

### PÃ¡gina 1 â€” Resumen ejecutivo

Debe responder en menos de 30 segundos:

- Â¿CÃ³mo estamos?
- Â¿QuÃ© tan expuestos estamos?
- Â¿QuÃ© riesgos requieren intervenciÃ³n?
- Â¿QuÃ© plantas concentran mayor exposiciÃ³n?

Componentes:

- Cards KPI.
- SemÃ¡foro general.
- Top 5 riesgos prioritarios.
- Mapa de burbujas compacto.
- DistribuciÃ³n por nivel de riesgo.
- DistribuciÃ³n por estatus/semaforo.

### PÃ¡gina 2 â€” Mapa de burbujas

Filtros:

- Planta.
- Unidad de negocio.
- Nivel de riesgo.
- Tipo de proyecto.
- ClasificaciÃ³n.
- Indicador de calidad.
- AÃ±o.
- Mes.

Interacciones:

- Hover con tooltip ejecutivo.
- Click en burbuja abre detalle.
- Selector actual/histÃ³rico.
- ComparaciÃ³n con mes anterior en fase posterior.

### PÃ¡gina 3 â€” Ranking accionable / Centro de acciÃ³n

Lista priorizada de riesgos.

Debe permitir identificar:

- QuÃ© riesgo atender primero.
- Por quÃ© estÃ¡ priorizado.
- QuÃ© acciÃ³n se sugiere.
- En quÃ© planta ocurre.
- QuÃ© tan desviado estÃ¡ del plan.

### PÃ¡gina 4 â€” Vista por planta

Componentes:

- Ranking de plantas por exposiciÃ³n residual.
- Riesgos crÃ­ticos por planta.
- Proyectos atrasados por planta.
- Riesgos sin proyecto por planta.
- Heatmap planta vs nivel de riesgo.

### PÃ¡gina 5 â€” Detalle de riesgo

Al seleccionar un riesgo:

- Nombre.
- NÃºmero.
- Planta(s).
- Nivel.
- Tipo de proyecto.
- ClasificaciÃ³n.
- Indicador de calidad.
- Fecha inicio.
- Fecha objetivo final.
- Avance real.
- Plan.
- Gap.
- HistÃ³rico mensual.
- Proyectos completados.
- Proyectos atrasados.
- Proyectos sin proyecto.
- Proyectos en tiempo.
- AcciÃ³n sugerida.

### PÃ¡gina 6 â€” HistÃ³rico y tendencia

Componentes:

- EvoluciÃ³n mensual del avance real.
- EvoluciÃ³n mensual del plan.
- EvoluciÃ³n mensual del gap.
- EvoluciÃ³n de riesgos crÃ­ticos fuera de plan.
- EvoluciÃ³n de proyectos atrasados.
- Riesgos que mejoraron.
- Riesgos que empeoraron.

## Arquitectura esperada

Stack:

- Backend: FastAPI.
- Frontend: React + Vite + TypeScript.
- Visuales: ECharts o Plotly.
- Datos: BigQuery.
- Deploy futuro: Cloud Run.
- Contenedores: Docker.
- CI/CD futuro: Cloud Build.
- Variables de entorno: .env local y Secret Manager en producciÃ³n.

Flujo:

BigQuery tabla agrupada
-> Vistas semÃ¡nticas BigQuery
-> API FastAPI
-> Frontend React
-> Usuario ejecutivo/planta/calidad

## Endpoints backend esperados

GET /health

GET /api/risks/current
- Devuelve riesgos actuales visibles.

GET /api/risks/kpis
- Devuelve KPIs ejecutivos.

GET /api/risks/bubble
- Devuelve dataset para mapa de burbujas.

GET /api/risks/priority
- Devuelve ranking accionable.

GET /api/risks/by-plant
- Devuelve mÃ©tricas por planta.

GET /api/risks/history
- Devuelve histÃ³rico mensual.

GET /api/risks/{risk_id}
- Devuelve detalle de riesgo.

## Filtros esperados

Los endpoints deben prepararse para aceptar:

- anio_plp
- fecha_mes
- planta
- nivel_de_riesgo
- tipo_de_proyecto
- clasificacion_de_proyecto
- indicador_calidad
- unidad_negocio

No es obligatorio completar todos los filtros en el primer commit, pero la estructura debe permitirlo.

## Frontend esperado

Crear app React/Vite con:

- Layout ejecutivo.
- Sidebar o navegaciÃ³n superior.
- Dashboard.
- BubbleMap.
- PriorityRanking.
- PlantView.
- RiskDetail.
- History.
- KpiCard.
- BubbleRiskChart.
- PriorityRiskTable.
- RiskFilters.
- PlantSummary.
- TrendChart.

## Modo mock

El proyecto debe funcionar sin BigQuery al inicio.

Crear datos mock realistas basados en los riesgos observados:

- HVAC EstÃ©riles + Planta de emergencia.
- AutorizaciÃ³n de Licencia.
- PNC Controlado sin destruir desde 2023.
- RecalificaciÃ³n WFI.
- Uso de agua de pozo.
- Ãreas clasificadas no cumplen cascadeo.
- Inconsistencias en gestiÃ³n de controlados.

El modo mock debe permitir validar frontend y API antes de configurar GCP.

Variable:

APP_MODE=mock

## Consideraciones de calidad de datos

1. Puede haber `riesgo` vacÃ­o.
2. Puede haber `Plantas` vacÃ­o.
3. Puede haber `num_riesgo` vacÃ­o.
4. Puede haber `fecha_inicio_del_riesgo` vacÃ­o.
5. `nivel_de_riesgo` puede venir con o sin acento.
6. `clasificacion_de_proyecto` puede venir con mayÃºsculas/minÃºsculas diferentes.
7. `Plantas` puede contener varias plantas separadas por coma.
8. Avances pueden estar en 0-1 o 0-100; validar.
9. No modificar fuente.
10. Documentar supuestos.

## Preguntas pendientes para negocio

1. Â¿El objetivo es medir riesgo, avance de mitigaciÃ³n o ambos?
2. Â¿La burbuja actual debe representar probabilidad x impacto o severidad x desempeÃ±o?
3. Â¿Existe probabilidad e impacto en otra fuente?
4. Â¿QuÃ© significa riesgo controlado?
5. Â¿QuÃ© umbral define atraso crÃ­tico?
6. Â¿QuiÃ©n debe actuar cuando un riesgo crÃ­tico estÃ¡ fuera de plan?
7. Â¿QuÃ© debe ver direcciÃ³n?
8. Â¿QuÃ© debe ver cada planta?
9. Â¿QuÃ© riesgos no deben mostrarse?
10. Â¿QuÃ© fuente domina si matriz y PWA no coinciden?
11. Â¿CÃ³mo se valida cierre documental?
12. Â¿QuiÃ©n es dueÃ±o de cada riesgo?

## Criterio de Ã©xito

Una persona de direcciÃ³n debe poder identificar en menos de un minuto:

- CuÃ¡ntos riesgos crÃ­ticos hay.
- CuÃ¡ntos estÃ¡n fuera de plan.
- QuÃ© planta concentra mayor exposiciÃ³n.
- QuÃ© riesgos requieren intervenciÃ³n inmediata.
- QuÃ© acciÃ³n se recomienda.
- CÃ³mo evoluciona el riesgo en el tiempo.

## QuÃ© debe hacer Codex primero

1. Leer este AGENTS.md completo.
2. Revisar README.md.
3. Revisar docs.
4. Revisar SQL.
5. Levantar backend en modo mock.
6. Levantar frontend.
7. Corregir cualquier error.
8. Completar componentes faltantes.
9. Mantener el producto robusto y no reducirlo a un dashboard bÃ¡sico.

## Prohibiciones

- No inventar probabilidad o impacto.
- No hardcodear credenciales.
- No modificar datos fuente.
- No ocultar reglas de cÃ¡lculo.
- No dejar lÃ³gica crÃ­tica solo en frontend.
- No eliminar el mapa de burbujas.
- No eliminar el ranking accionable.
- No simplificar a una sola tabla.
- No asumir nombres reales de tablas si no estÃ¡n confirmados.

## Entregable mÃ­nimo

MVP funcional con:

- Backend FastAPI en modo mock.
- Frontend React con dashboard ejecutivo.
- Mapa de burbujas.
- Ranking accionable.
- KPIs.
- SQL semÃ¡ntico.
- DocumentaciÃ³n.
- Dockerfiles.
- Cloud Build base.
- Prompt maestro para continuar desarrollo.

## ActualizaciÃ³n de alcance â€” capa ejecutiva por planta

La nueva propuesta funcional debe tratarse como capa ejecutiva principal sobre el modelo operativo existente, no como reemplazo total.

### Vista principal

El primer mapa visible debe ser `Mapa ejecutivo por planta`.

- Plantas fijas en posiciones estables.
- SeparaciÃ³n por marco sanitario: Nacional e Internacional.
- TamaÃ±o de burbuja por ingresos relativos.
- Color por estado oficial de riesgo.
- Ondas solo cuando el foco estÃ¡ prendido por evento detonador.

### Vista alternativa conservada

El mapa operativo anterior debe conservarse como `Mapa operativo por avance`.

Debe seguir mostrando avance contra plan, proyectos asociados, diferencia vs plan, riesgo base, foco prendido/apagado y prioridad operativa.

### Escala oficial visible

- Verde.
- Amarillo.
- Rojo.
- Amarillo prendido.
- Rojo prendido.
- Gris.

No usar naranja, Ã¡mbar, magenta, morado o rosa como categorÃ­a visible de riesgo.

### Foco

El foco visible solo puede estar apagado o prendido. Las ondas significan foco prendido por evento detonador. No usar estados visibles como foco intenso, intermitente o crÃ­tico.

### Reglas centralizadas

La decisiÃ³n de color por planta debe vivir en una funciÃ³n centralizada equivalente a `calculatePlantRiskState`. Debe considerar riesgo mayor/crÃ­tico vigente, contenciÃ³n/remediaciÃ³n, eventos RAM/SRAM, falsificado, CCILE, queja crÃ­tica, crisis, desviaciÃ³n recurrente, cierre RID fuera de tiempo y evento de baja ponderaciÃ³n.
