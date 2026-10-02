# Licencias sanitarias y plantas operativas asociadas

Fecha de analisis: 2026-07-31

Dataset analizado:

`psa-intreg-aad.reporting_bd_tramites`

Vistas creadas/actualizadas:

- `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
- `psa-intreg-aad.reporting_bd_tramites.vw_licencias_sanitarias_plantas`

## Objetivo

Construir una lectura confiable de licencia sanitaria y plantas asociadas para el monitor.

El objetivo no es listar solo el establecimiento tal como viene en el tramite, sino identificar que plantas operativas del monitor quedan cubiertas por una misma licencia sanitaria cuando la evidencia de nombre, edificio, domicilio, registros o tramites lo respalda.

## Decision importante

No se debe unir directamente:

```sql
vw_plt_planta.plt_id = vw_establecimientos.Id_Planta
```

La inspeccion de datos mostro que esos campos pertenecen a catalogos distintos. El mismo numero de ID puede apuntar a entidades diferentes. Por ejemplo, un ID que en `vw_plt_planta` representa una planta operativa puede aparecer en `vw_establecimientos` como otro establecimiento.

Por eso la vista actual:

- Usa `vw_establecimientos` como fuente de licencia sanitaria.
- Usa `EST_Planta` como descripcion del establecimiento de la licencia.
- Conserva `Id_Planta` solo como `establecimiento_planta_id`, sin usarlo como llave contra `vw_plt_planta`.
- Usa `vw_plt_planta.plt_descripcion` como fuente principal de plantas operativas/fabricantes.
- Usa domicilios, edificios, tramites y registros sanitarios como evidencia para relacionar licencia y planta.
- Usa registros y titulares como contexto, no como llave principal.

## Fuentes usadas

| Fuente | Uso |
|---|---|
| `vw_establecimientos` | Licencias sanitarias, establecimiento, domicilio, detalle y vigencia. |
| `vw_plt_planta` | Catalogo de plantas operativas/fabricantes con nombres mas variados. |
| `vw_rgs_registro_sanitario` | Evidencia de productos y registros asociados a planta fabricante. |
| `vw_ttr_titular` | Contexto de titular usado como evidencia auxiliar. |
| `vw_est_tramites` | Evidencia de tramites relacionados con establecimiento. |
| `riesgos_plantas_silver.dim_planta` | Catalogo de plantas del monitor para sugerir `plant_id_monitor`. |

## Regla de relacion

La relacion se construye por evidencia, no por ID directo.

Tipos principales de evidencia:

- Coincidencia exacta de nombre normalizado.
- Coincidencia por domicilio/calle y numero.
- Coincidencia por edificio en Tlajomulco.
- Tramite que menciona soluciones electroliticas para asociar Electrolit al edificio A, B, C y E.
- Registro sanitario de producto Electrolit con titular asociado a edificio A, B, C y E.
- Fallback controlado desde `EST_Planta` cuando la planta no existe en `vw_plt_planta`, como AISSA Edif. J.

## Vista detallada

`vw_relacion_titular_planta_establecimiento`

Devuelve una fila por relacion licencia sanitaria - planta operativa - planta monitor sugerida.

Columnas principales:

- `licencia_sanitaria`
- `tipo_documento_tramite`
- `documento_tramite_id`
- `establecimiento_id`
- `establecimiento_planta_id`
- `establecimiento_descripcion`
- `establecimiento_domicilio`
- `establecimiento_detalle`
- `establecimiento_fecha_emision`
- `establecimiento_fecha_vigencia`
- `planta_fabricante_id`
- `planta_fabricante_descripcion`
- `planta_operativa_origen`
- `plant_id_monitor_sugerido`
- `plant_id_monitor_descripcion`
- `score_match`
- `confianza_match`
- `reglas_match`
- `evidencias_match`
- `total_registros_sanitarios`
- `total_registros_ssa`
- `productos_muestra`
- `titulares_registro_muestra`
- `tipo_relacion`

No contiene razon social como dato visible principal.

## Vista resumen

`vw_licencias_sanitarias_plantas`

Devuelve una fila por licencia sanitaria.

Columnas principales:

- `licencia_sanitaria`
- `establecimiento_descripcion`
- `establecimiento_domicilio`
- `establecimiento_detalle`
- `total_plantas_fabricante`
- `total_plantas_monitor`
- `plantas_fabricante_descripcion`
- `plant_ids_monitor_sugeridos`
- `plantas_asociadas`
- `tipo_relacion_licencia_planta`

Esta es la vista mas util para leer rapidamente que plantas quedan agrupadas bajo cada licencia.

## Resultado validado en BigQuery

Resumen actual de la vista detallada:

| Metrica | Valor |
|---|---:|
| Relaciones detalladas | 15 |
| Licencias sanitarias | 11 |
| Plantas operativas origen | 15 |
| Plantas monitor sugeridas | 14 |
| Filas por fallback de establecimiento | 1 |

Resultado principal:

| Licencia sanitaria | Establecimiento | Plantas monitor sugeridas | Tipo de relacion |
|---|---|---|---|
| `14 097 02 0004` | Tlajomulco Edif. A, B, C y E | ELECTROLIT, FORMAS_SOLIDAS, LIOFILIZADOS_NO_ONCO, LIQUIDOS | Licencia con varias plantas monitor |
| `09 004 02 0024` | MAQ | MAQ | Una planta monitor |
| `09 004 02 0033` | AMSA | AMSA | Una planta monitor |
| `14 039 02 0004` | Calle 6 (Cefalosporinicos) | CEFALOS | Una planta monitor |
| `14 039 02 0006` | Calle 6 (Hormonales) | HORMONALES | Una planta monitor |
| `14 039 02 0009` | Calle 6 (Penicilinicos) | PENICILINICOS_ORALES | Una planta monitor |
| `14 039 02 0010` | Calle 7 | CALLE_7 | Una planta monitor |
| `14 039 02 0016` | Calle 6 (Biotec) | BIOTEC | Una planta monitor |
| `14 097 02 0006` | Tlajomulco Edif. H | PENICILINICOS_INYECTABLES | Una planta monitor |
| `14 097 02 0007` | Tlajomulco Edif. I | ONCO_INMUNO | Una planta monitor |
| `14 097 02 0008` | AISSA Edif. J | AISSA | Una planta monitor |

## Lectura para el caso ABCE

La licencia `14 097 02 0004` se muestra como una licencia con varias plantas del monitor porque la evidencia apunta al mismo conjunto fisico/regulatorio del edificio A, B, C y E:

- Formas Solidas: match directo por `vw_plt_planta.plt_descripcion`.
- Liquidos: match directo por `vw_plt_planta.plt_descripcion`.
- Liofilizados no Onco: match directo por `vw_plt_planta.plt_descripcion`.
- Electrolit: match por evidencia de tramite de soluciones electroliticas y registros/titular relacionados con edificio A, B, C y E.

Electrolit queda con confianza `MEDIA_ALTA`, no `ALTA`, porque no tiene el mismo texto directo de edificio en `plt_descripcion`, pero si hay evidencia documental relacionada.

## Recomendacion de uso

Para consumo resumido:

```sql
SELECT
  licencia_sanitaria,
  establecimiento_descripcion,
  total_plantas_monitor,
  plant_ids_monitor_sugeridos,
  tipo_relacion_licencia_planta
FROM `psa-intreg-aad.reporting_bd_tramites.vw_licencias_sanitarias_plantas`
ORDER BY total_plantas_monitor DESC, licencia_sanitaria;
```

Para trazabilidad de evidencia:

```sql
SELECT
  licencia_sanitaria,
  establecimiento_descripcion,
  planta_fabricante_descripcion,
  planta_operativa_origen,
  plant_id_monitor_sugerido,
  confianza_match,
  reglas_match,
  evidencias_match
FROM `psa-intreg-aad.reporting_bd_tramites.vw_relacion_titular_planta_establecimiento`
ORDER BY licencia_sanitaria, plant_id_monitor_sugerido, planta_fabricante_descripcion;
```

## Archivos relacionados

- `sql/views/tramites_vw_relacion_titular_planta_establecimiento.sql`
- `sql/views/tramites_vw_licencias_sanitarias_plantas.sql`
- `sql/quality/validar_relacion_titular_planta_establecimiento.sql`
- `sql/analysis/tramites_coincidencias_licencia_plantas.sql`
