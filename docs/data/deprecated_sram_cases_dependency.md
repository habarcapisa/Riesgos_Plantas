# Dependencia SRAM/Cases Retirada Del Runtime Activo

Fecha de cambio: 2026-08-21

## Fuente retirada

La fuente externa `psa-sga-dfn-aad.etl_atencionaquejas_mx.vw_case` queda retirada del flujo activo del Monitor de Riesgos en Plantas.

## Motivo

La fuente no esta disponible con los permisos actuales y el monitor no debe depender de parches por permisos para cargar el mapa ejecutivo. Para mantener estabilidad operativa, el runtime activo se limita al linaje real disponible dentro de `psa-intreg-aad`.

## Linaje activo vigente

El mapa ejecutivo y el detalle de planta deben consumir:

1. Establecimiento.
2. Producto.
3. Regulatorio real desde `psa-intreg-aad.riesgos_plantas_gold.vw_estado_regulatorio_planta_mes`.

## Que se retiro del runtime

- Consultas a Cases/SRAM/RAM.
- Dependencia de `vw_sram_normalizadas`.
- Dependencia de `vw_estado_evento_sram_planta_mes`.
- Fallback por permisos asociado a Cases/SRAM.
- Endpoint activo de resumen SRAM.
- Bloques visibles de UI y reportes que presentaban SRAM/RAM/Cases como fuente activa.

## Compatibilidad tecnica

Algunos contratos pueden conservar campos historicos como `totalSram`, `totalSramValidas`, `sramSummary` o `sramEvents` para evitar romper consumidores antiguos. En el runtime vigente esos campos deben responder vacios, en cero o `null`, sin consultar fuentes externas.

## Reintegracion futura

Si se recuperan permisos y negocio decide reintegrar Cases/SRAM/RAM:

1. Validar acceso a la fuente y contrato de datos.
2. Crear linaje documentado en Bronze, Silver y Gold dentro de `psa-intreg-aad`.
3. Definir reglas de negocio aprobadas para su uso.
4. Exponer la informacion como contexto o anillo definido, no como fallback por permisos.
5. Probar que el monitor carga aunque esa fuente no este disponible.

## Nota para negocio

La ausencia de SRAM/RAM en el monitor no debe interpretarse como ausencia de quejas. Solo indica que esa fuente ya no forma parte del alcance activo de esta version.
