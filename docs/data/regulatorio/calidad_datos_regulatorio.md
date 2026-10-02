# Calidad de datos regulatoria

Fecha de auditoria: 2026-08-11

## Resumen

La fuente regulatoria tiene senales suficientes para construir una primera capa analitica, pero tambien presenta problemas de granularidad, vigencia nula y relaciones que requieren validacion funcional.

## Hallazgos principales

| Tema | Evidencia | Impacto | Recomendacion |
|---|---|---|---|
| `vw_establecimientos.EST_Id` no es llave unica | 12,231 duplicados sobre 12,312 filas | No sirve como PK simple para licencias/documentos | Usar llave compuesta y filtrar por documento. |
| Licencias sanitarias sin vigencia | 1,672 licencias con `EST_Fecha_vigencia` nula | No se puede calcular vencimiento de licencia | Validar si licencia no vence o si falta dato. |
| `vw_pts_planificacion_tramites_sanitarios.PTS_ID` no es unico | 23,717 duplicados sobre 23,796 filas | No sirve como PK simple | Definir granularidad por registro/tramite/fecha. |
| Prevenciones sin respuesta | 246 sin respuesta interna; 235 sin respuesta de autoridad | Puede indicar seguimiento abierto | Validar si el flujo depende de planta o autoridad. |
| Tramites abiertos sin autorizacion | 517 casos | Puede indicar riesgo o tramite normal abierto | Requiere estatus funcional para no sobrerreaccionar. |
| Tramites exceden RIS | 2,426 casos con diferencia positiva; 2,032 mayores a 90 dias | Potencial riesgo de atraso regulatorio | Validar umbrales y excepciones. |
| Campos sensibles | Correos, responsables, usuarios, domicilios, comentarios, texto libre | Riesgo de exposicion innecesaria | Excluir de visuales y muestras. |
| IDs de planta incompatibles | `vw_establecimientos.Id_Planta` no debe cruzarse directo con `vw_plt_planta.plt_id` | Cruces incorrectos | Usar evidencia y puente validado. |

## Validaciones recomendadas

| Validacion | SQL |
|---|---|
| Nulos y duplicados en llaves | `sql/analysis/regulatorio/04_perfilamiento_volumen_frescura.sql` |
| Fechas invalidas | `sql/analysis/regulatorio/04_perfilamiento_volumen_frescura.sql` |
| Estatus sin catalogo | `sql/analysis/regulatorio/05_relaciones_candidatas.sql` |
| Registros vencidos/por vencer | `sql/analysis/regulatorio/06_riesgos_regulatorios_candidatos.sql` |
| Establecimientos/licencias sin vigencia | `sql/analysis/regulatorio/06_riesgos_regulatorios_candidatos.sql` |
| Tramites sin registro o sin autorizacion | `sql/analysis/regulatorio/05_relaciones_candidatas.sql` |
| Planificacion vencida sin ingreso real | `sql/analysis/regulatorio/06_riesgos_regulatorios_candidatos.sql` |
| Campos con encoding roto | `sql/analysis/regulatorio/04_perfilamiento_volumen_frescura.sql` |

## Reglas de calidad antes de productivizar

1. Ninguna vista Gold debe depender de una llave con duplicados sin definir granularidad.
2. Las licencias sin vigencia no deben pintarse como vencidas automaticamente.
3. Los campos sensibles no deben salir a frontend ni PDF.
4. Cada relacion con entidad operativa debe tener `confianza_relacion`.
5. Todo riesgo regulatorio debe conservar `fuente_tabla`.
6. Toda severidad debe quedar marcada como preliminar hasta validacion Regulatorio.

## Dudas para negocio/regulatorio

1. La licencia sanitaria sin fecha de vigencia significa licencia indefinida o dato faltante?
2. Que estatus COFEPRIS deben considerarse no favorables?
3. Que umbral de dias contra RIS cambia de Menor a Mayor o Critico?
4. Tramite controlado debe considerarse riesgo o solo segmento?
5. Producto problema siempre debe subir severidad?
6. Una prevencion cerrada debe seguir contando en el mes actual?
7. Planeacion vencida sin ingreso real aplica a todos los tramites o solo a tipos especificos?
8. Que entidad operativa debe dominar cuando una licencia agrupa varias plantas?
