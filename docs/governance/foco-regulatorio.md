# Capa de foco regulatorio

## Objetivo

Agregar una señal visual y de priorización para riesgos que tienen detonantes regulatorios o de vigilancia sanitaria.

El foco regulatorio no reemplaza el riesgo base, el nivel de riesgo, el avance de mitigación ni el score de prioridad original. Funciona como una capa adicional que prende o intensifica el riesgo cuando existe una señal que puede detonar visita, investigación, solicitud de información, presión institucional o escalamiento regulatorio.

## Detonantes iniciales

La primera versión considera como focos regulatorios:

- RAM/SRAM graves o asociadas a defecto de calidad.
- Quejas críticas de calidad.
- Fallas internas GMP/BPF.
- Incumplimientos de cierre RID.
- Recurrencias en planta.
- Integridad de datos o trazabilidad deficiente.
- Servicios críticos fuera de control.
- Señales institucionales como CCILE, IMSS u otros clientes estratégicos.

## Campos semánticos propuestos

- `foco_regulatorio_activo`: indica si el riesgo tiene un foco encendido.
- `nivel_foco_regulatorio`: Crítico, Alto, Medio o Sin foco.
- `eventos_foco_regulatorio`: lista de detonantes observados.
- `fuente_foco_regulatorio`: origen de la señal, por ejemplo Farmacovigilancia, Calidad, RID, Auditoría interna, CCILE o Planta.
- `score_foco_regulatorio`: intensidad numérica del foco.
- `score_prioridad_ajustado`: score usado para ordenar visualmente cuando el foco está activo.
- `accion_regulatoria_sugerida`: acción recomendada para atender la señal regulatoria.

## Regla de priorización

El `score_prioridad` base se conserva como trazabilidad de la matriz original.

Para visualización se calcula:

```text
score_prioridad_ajustado = score_prioridad + (score_foco_regulatorio * 1.25)
```

Este ajuste no modifica la fuente ni reescribe el riesgo base. Solo ayuda a que riesgos con detonantes regulatorios suban en el ranking y se enciendan en el mapa.

## Lectura ejecutiva

- Riesgo sin foco: se interpreta con las reglas base de criticidad, avance y proyectos.
- Riesgo con foco medio: requiere observación y confirmación documental.
- Riesgo con foco alto: requiere revisión prioritaria y evidencia de contención.
- Riesgo con foco crítico: requiere atención ejecutiva, cruce de información y preparación de evidencia regulatoria.

## Supuestos

- La fuente actual aún no trae eventos regulatorios estructurados; en modo mock se simulan para validar experiencia y reglas visuales.
- Cuando BigQuery real incorpore estos campos, deben venir desde capa semántica o fuente gobernada, no calculados de forma oculta en frontend.
- CCILE se trata como fuente o detonante institucional, no como autoridad equivalente a COFEPRIS.
- RAM/SRAM y quejas críticas deben cruzarse con producto, lote, planta, periodo y evidencia de investigación antes de concluir causalidad.
