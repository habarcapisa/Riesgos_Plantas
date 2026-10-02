# Matriz de Riesgos Plantas

Producto web para medir, visualizar y priorizar el desempeño de riesgos en plantas.

## Objetivo

Construir un Monitor de Riesgos en Plantas que permita a dirección, calidad y plantas identificar el estado actual por planta, los eventos detonadores, los riesgos críticos, los atrasos contra plan y las prioridades de intervención.

## Punto clave

El negocio solicitó una matriz de riesgos basada en burbujas. El MVP conserva el mapa operativo de riesgos por avance contra plan, pero la vista principal ahora es una capa ejecutiva fija por planta. Esta capa no reemplaza el modelo operativo: lo resume para dirección y permite entrar al detalle cuando se requiere entender el porqué.

## Capa ejecutiva principal

- Vista principal: mapa ejecutivo fijo por planta.
- Vista alternativa: mapa operativo por avance contra plan.
- Posición: fija por planta, separando Nacional e Internacional.
- Tamaño de burbuja: ingresos relativos simulados en modo mock.
- Color oficial: Verde, Amarillo, Rojo, Amarillo prendido, Rojo prendido y Gris.
- Foco: solo apagado o prendido.
- Ondas: foco prendido por evento detonador.
- Histórico: tendencia mensual por planta con puntos semafóricos, foco prendido y tooltip de causa.
- Detalle: explica el motivo del color, los riesgos vigentes, los eventos detonadores y la acción sugerida.

## Documento de reglas e indicadores

La explicación técnica y de negocio de la propuesta, incluyendo reglas de cálculo, interpretación de indicadores, supuestos y controles de calidad, está en:

`docs/governance/explicacion-tecnica-negocio-indicadores.md`

La capa adicional de foco regulatorio, incluyendo detonantes RAM/SRAM, quejas críticas, fallas internas, cierres RID, recurrencias y CCILE como fuente institucional, está documentada en:

`docs/governance/foco-regulatorio.md`

La capa ejecutiva fija por planta, la matriz de eventos detonadores y el catálogo futuro de posiciones están documentados en:

- `docs/product/executive-risk-map.md`
- `docs/governance/event-trigger-matrix.md`
- `docs/data/static-plant-position-catalog.md`
- `docs/data/data-contract.md`

## Primeros pasos

1. Leer `AGENTS.md`.
2. Configurar backend en modo mock.
3. Correr backend.
4. Correr frontend.
5. Validar dashboard.
6. Cambiar variables para BigQuery real.

## Backend local

Desde PowerShell:

cd C:\dev\matriz-riesgos-plantas\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

## Frontend local

cd C:\dev\matriz-riesgos-plantas\frontend
npm install
copy .env.example .env
npm run dev

## URLs locales

Backend:
http://localhost:8000/health

Frontend:
http://localhost:5173

## Iteración visual MVP

Esta iteración convierte el frontend en un monitor ejecutivo en modo mock, sin conectar todavía a BigQuery real.

- Filtros globales: planta, nivel de riesgo, tipo de proyecto, clasificación, indicador de calidad, unidad de negocio y año PLP.
- Cards dinámicas: cada KPI es clickeable y actualiza el detalle del indicador seleccionado.
- Mapa ejecutivo por planta: usa posiciones fijas, tamaño por ingresos, color oficial y ondas para foco prendido.
- Mapa operativo por avance: mantiene severidad vs gap contra plan, tamaño por total de proyectos, color por estado y click para abrir detalle.
- Ranking accionable: lista riesgos ordenados por nivel de atención y permite abrir el panel lateral de detalle.
- Panel lateral: muestra riesgo, planta, nivel, estado actual, avance, plan, diferencia vs plan, proyectos, fecha objetivo y acción sugerida.
- Histórico mensual: gráfico de avance real, plan y gap para revisar tendencia.
- Histórico por planta: lista ejecutiva con tendencia mensual, estado actual, último cambio relevante y tooltip de causa por punto.
- Vista por planta: ranking con barra de nivel de atención, métricas operativas y estado calculado por planta.

## Iteración identidad visual D4IA

La nueva capa visual aplica la referencia del UI Kit D4IA al MVP local:

- Dark mode premium con base near-black / deep navy.
- Gradientes de marca cyan, blue y magenta en hero, estados activos y acentos.
- Cards KPI dinámicas con profundidad, hover y estado seleccionado.
- Filtros globales con estilo enterprise y resumen contextual del universo filtrado.
- Mapa de burbujas con tema oscuro, tooltip premium y semántica visual D4IA.
- Ranking accionable rediseñado para priorizar intervención ejecutiva.
- Panel lateral de detalle con métricas, badges y acción sugerida.
- Vista por planta mejorada con barras de exposición y nivel de atención.
- Histórico mensual como gráfico ejecutivo de avance, plan y gap.

## Iteración UX — lenguaje de negocio y exploración visual

Esta iteración mejora la experiencia sin cambiar la lógica de negocio ni conectar BigQuery real:

- Cambio de nombres genéricos a lenguaje ejecutivo de riesgo, mitigación, exposición e intervención.
- KPI popover contextual para explicar la señal seleccionada sin mostrar una sección fija pesada.
- Zoom y pan en el mapa de burbujas para explorar concentración de riesgos.
- Jitter visual determinístico para reducir encimamiento de burbujas sin alterar métricas reales.
- Tooltips ejecutivos con nivel de riesgo, avance real, plan, diferencia vs plan y acción sugerida.
- Preservación de identidad visual D4IA: dark mode premium, glow sutil, glassmorphism y gradientes de marca.

## Lenguaje de negocio y tooltips

La interfaz usa nombres cercanos al dato y orientados a decisión para que negocio entienda cada tarjeta y gráfico sin una explicación externa.

- Los KPI muestran títulos y subtítulos alineados a su lectura ejecutiva: corte actual, riesgos críticos, críticos atrasados contra plan, avance real, diferencia vs plan, proyectos atrasados, riesgos sin proyecto y riesgo pendiente ponderado.
- Cada KPI incluye un icono de información con explicación de qué mide, cómo debe interpretarse y qué regla o campo fuente lo sustenta.
- Los tooltips de mapa, ranking, planta e histórico evitan nombres técnicos de columnas y muestran etiquetas de negocio como avance real, plan, diferencia vs plan, proyectos atrasados, proyectos sin asignar, acción sugerida y puntaje de prioridad.
- La capa de foco regulatorio prende visualmente riesgos con detonantes como RAM/SRAM, quejas críticas, fallas internas, cierre RID vencido o recurrencia en planta; no reemplaza el riesgo base, solo intensifica la priorización.
- El texto visible no cambia cálculos ni reglas de negocio; solo traduce las métricas existentes a lenguaje ejecutivo.
- La relación con los datos fuente se conserva en la capa semántica y en la documentación de reglas para mantener trazabilidad.

## Ejemplos de foco regulatorio en modo mock

Estos casos permiten demostrar en pantalla que el foco regulatorio no crea ni reemplaza el riesgo base: lo prende o intensifica cuando hay un evento detonador asociado.

| Riesgo | Planta | Estado foco | Evento detonador | Motivo | Efecto |
|---|---|---|---|---|---|
| R 53 | BIOTEC | Apagado | Ninguno | Sin evento detonador | No modifica prioridad |
| R 72 | LNO/AMSA | Prendido | RAM | RAM asociada a medicamento controlado | Sube nivel de atención |
| R 6 | LNO | Prendido | SRAM | SRAM con seguimiento pendiente | Sube nivel de atención |
| R 3 | AMSA | Prendido | Queja de calidad | Condición GMP | Sube nivel de atención |
| R 24 | Peni Inyectables | Prendido | Recurrencia | 2 eventos similares | Activa ondas |
| R 5 | PYMPSA/AISSA | Prendido | Cierre RID fuera de tiempo | Seguimiento vencido | Sube prioridad moderada |

## Archivos principales

- AGENTS.md: contexto principal para Codex.
- docs/data/bigquery-schema.md: esquema y reglas de datos.
- docs/product/product-blueprint.md: plan del producto.
- docs/standards/risk-quality-standards.md: estándares de riesgo y calidad.
- sql/views/01_vw_matriz_riesgos_actual.sql: vista actual.
- sql/views/02_vw_matriz_riesgos_historico.sql: vista histórica.
- backend: API FastAPI.
- frontend: app React/Vite.
