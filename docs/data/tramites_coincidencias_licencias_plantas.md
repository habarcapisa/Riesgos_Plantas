# Coincidencias entre licencias sanitarias y plantas del monitor

Fecha de analisis: 2026-07-31

## Objetivo

Revisar en las fuentes de tramites regulatorios donde puede encontrarse la relacion entre licencias sanitarias y plantas del monitor, especialmente para el caso `ABCE`.

Plantas revisadas:

- `ELECTROLIT`
- `FORMAS_SOLIDAS`
- `LIQUIDOS`
- `LIOFILIZADOS_NO_ONCO`

## Hallazgo principal

En la fuente de riesgos/proyectos, `ABCE` se habia homologado como una agrupacion de cuatro plantas:

| Alias | Plantas destino |
|---|---|
| `ABCE` | `ELECTROLIT`, `FORMAS_SOLIDAS`, `LIQUIDOS`, `LIOFILIZADOS_NO_ONCO` |

En las fuentes regulatorias revisadas no aparece el texto literal `ABCE`, pero si aparece su equivalente descriptivo:

`Edificio A, B, C y E, TLJ`

Esta descripcion coincide con la licencia sanitaria:

| Licencia sanitaria | Establecimiento en licencias | Domicilio |
|---|---|---|
| `14 097 02 0004` | `Tlajomulco Edif. A, B, C y E` | Carretera San Isidro Mazatepec No. 7000, Edificios A, B, C y E, Santa Cruz de las Flores, Tlajomulco de Zuniga, Jalisco |

## Evidencia por planta

| Planta monitor | Evidencia encontrada | Licencia candidata | Tipo de evidencia |
|---|---|---|---|
| `FORMAS_SOLIDAS` | `Formas Solidas: Edificio A,B,C y E, TLJ` en `vw_plt_planta` y registros PiSA | `14 097 02 0004` | Coincidencia directa por edificio/domicilio |
| `LIQUIDOS` | `Liquidos Flexo: Edificio A,B,C y E, TLJ` en `vw_plt_planta` y registros PiSA | `14 097 02 0004` | Coincidencia directa por edificio/domicilio |
| `LIOFILIZADOS_NO_ONCO` | `Liofilizados: Edificio A,B,C y E, TLJ` en `vw_plt_planta` y registros PiSA | `14 097 02 0004` | Coincidencia directa por edificio/domicilio |
| `ELECTROLIT` | Productos `ELECTROLIT` y `ELECTROLIT PEDIATRICO` tienen titular `Edificio A, B, C y E, TLJ`; ademas existe tramite de soluciones electroliticas en Edificio C ligado al establecimiento `63` | `14 097 02 0004` | Coincidencia por titular/registro y tramite |

## Conteos de registros sanitarios encontrados

| Planta monitor | Registros sanitarios | Ejemplos de productos |
|---|---:|---|
| `ELECTROLIT` | 4 | ELECTROLIT, ELECTROLIT PEDIATRICO, SOLURAL, SOLURAL PEDIATRICO |
| `FORMAS_SOLIDAS` | 171 | ABATOARIN, ADENEX, AGRIFEN, AMSAFAST |
| `LIQUIDOS` | 49 | AGUA INYECTABLE PiSA, HESTAR, GELAFUNDIN 4 |
| `LIOFILIZADOS_NO_ONCO` | 15 | ISAVIR, VITAFUSIN, PENTREN |

## Cardinalidad observada

Con la vista de licencias sanitarias actual:

| Relacion | Resultado observado |
|---|---|
| Licencia sanitaria `14 097 02 0004` -> establecimiento | `Tlajomulco Edif. A, B, C y E` |
| Licencia sanitaria `14 097 02 0004` -> plantas del catalogo de establecimientos | 1 planta de establecimiento |
| Licencia sanitaria `14 097 02 0004` -> plantas normalizadas del monitor por evidencia de registros/domicilio | 4 plantas candidatas |

Interpretacion:

- En el catalogo de establecimientos, la licencia aparece como una sola planta/establecimiento: `Tlajomulco Edif. A, B, C y E`.
- En el dominio operativo del monitor, ese mismo edificio puede representar varias plantas de riesgo: `ELECTROLIT`, `FORMAS_SOLIDAS`, `LIQUIDOS` y `LIOFILIZADOS_NO_ONCO`.
- La relacion no debe resolverse solo por ID, porque `vw_plt_planta.plt_id` y `vw_establecimientos.Id_Planta` no pertenecen al mismo catalogo funcional.

## Recomendacion

No unir `vw_plt_planta.plt_id` directamente contra `vw_establecimientos.Id_Planta`.

Para construir una relacion mas certera entre licencia sanitaria y plantas del monitor, usar una regla de evidencia:

1. Coincidencia por nombre normalizado de edificio o planta.
2. Coincidencia por domicilio normalizado cuando el domicilio largo contenga la direccion corta o el edificio.
3. Coincidencia por registros sanitarios y titular cuando el producto/planta no trae domicilio directo.
4. Campo de confianza para distinguir:
   - `ALTA`: match directo por edificio/domicilio.
   - `MEDIA`: match por titular/registro o tramite.
   - `BAJA`: match solo por texto parcial.

## Archivo de consultas

Las consultas reproducibles quedan en:

`sql/analysis/tramites_coincidencias_licencia_plantas.sql`
