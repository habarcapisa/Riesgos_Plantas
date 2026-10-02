# Mapa Ejecutivo De Riesgos Por Planta

## Propósito

El mapa ejecutivo por planta es la capa principal del MVP. Su objetivo es que dirección identifique en segundos qué plantas requieren seguimiento, cuáles requieren revisión prioritaria y cuáles tienen un evento detonador activo.

Esta capa no reemplaza el modelo operativo de riesgos. Lo resume. El modelo operativo se conserva para explicar avance real, plan, diferencia contra plan, proyectos atrasados, riesgos sin proyecto, exposición pendiente y acción sugerida.

## Lectura Del Mapa

- Cada burbuja representa una planta.
- La posición de cada planta es fija y no cambia por filtros.
- El eje horizontal representa complejidad operativa relativa.
- El eje vertical separa marco sanitario Nacional e Internacional.
- El tamaño representa ingresos relativos en modo mock.
- El color representa el estado oficial calculado por reglas.
- Las ondas aparecen solo cuando el foco está prendido por evento detonador.

## Plantas Del MVP

Internacional:

- F. Sólidas.
- Electrolit.
- Biotec.
- Onco Inmuno.

Nacional:

- Líquidos.
- Calle 7.
- LNO.
- Cefas.
- Peni Iny.
- AISSA.
- Peni O.
- AMSA.

## Escala Oficial

| Estado | Criterio ejecutivo | Foco |
|---|---|---|
| Verde | Sin riesgos críticos ni mayores vigentes y sin detonador | Apagado |
| Amarillo | Riesgo mayor vigente sin detonador | Apagado |
| Rojo | Riesgo crítico vigente sin detonador | Apagado |
| Amarillo prendido | Riesgo mayor vigente con detonador bajo o medio | Prendido |
| Rojo prendido | Riesgo crítico con detonador, RAM, SRAM, falsificado, crisis alta o evento alto | Prendido |
| Gris | Información insuficiente o planta sin datos | Apagado |

## Relación Con La Matriz Operativa

El mapa ejecutivo contesta: "¿Dónde debe mirar dirección primero?".

El mapa operativo contesta: "¿Qué riesgo, proyecto o brecha explica la situación?".

Por eso ambos conviven en el MVP:

- `Mapa ejecutivo por planta`: vista default para lectura gerencial.
- `Mapa operativo por avance`: vista alternativa para análisis de mitigación y priorización operativa.

## Panel De Motivo Del Color

Al seleccionar una planta, el panel lateral debe explicar:

- Estado actual.
- Motivo del color.
- Riesgos mayores y críticos vigentes.
- Conteo de contención/remediación.
- Eventos detonadores activos.
- Riesgos que explican el estado.
- Acción sugerida.

El lenguaje visible debe ser ejecutivo y evitar nombres técnicos de columnas.

## Fundamento Conceptual

La lógica sigue principios de gestión de riesgos de calidad:

- ICH Q9(R1): comunicación y revisión periódica del riesgo de calidad.
- ISO 31000: criterios consistentes para evaluar, tratar, monitorear y comunicar riesgos.
- ALCOA+: trazabilidad de reglas, datos y supuestos.
- Buenas prácticas GMP/BPF: seguimiento de eventos críticos, acciones y evidencia.
