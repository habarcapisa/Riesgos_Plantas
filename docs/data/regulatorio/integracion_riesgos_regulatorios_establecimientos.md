# Integracion de riesgos regulatorios de establecimientos

Fecha de integracion: 2026-08-21

## Objetivo

Integrar la tabla `riesgos_plantas_bronze.riesgos_regulatorios_establecimientos` al anillo **Regulatorio** del Monitor de Riesgos en Plantas.

La lectura del producto sigue siendo por planta. Por eso, cuando un riesgo regulatorio viene asociado a una licencia sanitaria compartida, el registro se distribuye a todas las plantas que pertenecen a esa licencia.

## Fuente

Tabla origen:

`psa-intreg-aad.riesgos_plantas_bronze.riesgos_regulatorios_establecimientos`

Campo operativo usado para homologacion:

`empresa`

El campo `ubicacion` no se usa para homologar porque contiene valores `#VALUE!` o nulos.

## Relacion licencia-planta validada

La evidencia se tomo de:

- `psa-intreg-aad.riesgos_plantas_silver.dim_entidad_operativa`
- `psa-intreg-aad.reporting_bd_tramites.vw_establecimientos`

| Empresa origen | Licencia sanitaria usada | Plantas impactadas |
|---|---|---|
| `Edificio A, B, C , y E` | `14 097 02 0004` | `ELECTROLIT`, `FORMAS_SOLIDAS`, `LIOFILIZADOS_NO_ONCO`, `LIQUIDOS` |
| `Oncologicos` | `14 097 02 0007` | `ONCO_INMUNO` |
| `Penicilinicos & Liofilizados Edificio H` | `14 097 02 0006` | `PENICILINICOS_INYECTABLES` |
| `Pisa Biotec` | `14 039 02 0016` | `BIOTEC` |
| `Pisa Calle 7` | `14 039 02 0010` | `CALLE_7` |
| `Peni Orales Calle 6 2924` | `14 039 02 0009` | `PENICILINICOS_ORALES` |
| `Cefalosporinicos` | alias existente | `CEFALOS` |
| `Maq` | alias existente | `MAQ` |
| `Hormonales` | alias existente | `HORMONALES`, pendiente de clasificacion de marco sanitario |

## Regla de color regulatorio

| Nivel regulatorio origen | Estado visual |
|---|---|
| Riesgo Bajo | `green` |
| Riesgo Moderado | `yellow` |
| Riesgo Alto | `red` |
| Riesgo Critico | `red_on` |
| Sin clasificar | `gray` |

El estado general de la planta toma el valor mas critico entre los tres anillos:

1. Establecimiento.
2. Producto.
3. Regulatorio.

## Objetos creados

| Capa | Objeto |
|---|---|
| Bronze | `vw_riesgos_regulatorios_establecimientos_tipado` |
| Silver | `fact_riesgo_regulatorio_establecimiento` |
| Gold | `vw_estado_regulatorio_planta_mes` |

## Nota de alcance vigente

La integracion activa del monitor ya no depende de la fuente externa de Cases/SRAM. El mapa principal debe consumir el linaje limpio de:

1. Establecimiento.
2. Producto.
3. Regulatorio real desde `vw_estado_regulatorio_planta_mes`.

Las dependencias historicas de SRAM/RAM/Cases quedan fuera del runtime activo. Si en una fase futura se recuperan permisos y se decide reintegrar esa informacion, debera entrar como una fuente documentada y validada, no como fallback por permisos.
