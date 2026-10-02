# Detalle enriquecido de burbuja por planta

Fecha de revision: 2026-07-21

## Objetivo

El mapa ejecutivo por planta muestra el estado de riesgo de cada planta. La mejora agrega dos niveles de lectura:

- Tooltip compacto al pasar el cursor sobre una burbuja.
- Panel lateral con detalle al seleccionar una burbuja.

El objetivo es explicar por que una planta tiene ese color y que informacion de proyectos o SRAM soporta el foco prendido, sin exponer datos personales.

## Endpoint

```text
GET /api/risks/plants/{plant_id}/detail
```

Ejemplos:

```text
/api/risks/plants/CALLE_7/detail
/api/risks/plants/ELECTROLIT/detail
/api/risks/plants/BIOTEC/detail
```

La respuesta mantiene el envelope general del backend:

```json
{
  "data": {},
  "plant": {},
  "source": "bigquery",
  "mode": "prod",
  "status": "success"
}
```

`data` y `plant` contienen el mismo detalle para ser compatible con el cliente actual y con el contrato funcional solicitado.

## Fuentes BigQuery usadas

Estado ejecutivo de planta:

```text
psa-intreg-aad.riesgos_plantas_gold.vw_mapa_burbujas_plantas_actual
```

Proyectos y riesgos del corte:

```text
psa-intreg-aad.torre_de_control.vw_proyectos_estrategicos_agrupados_ogb
```

SRAM normalizadas:

```text
psa-intreg-aad.riesgos_plantas_silver.vw_sram_normalizadas
```

Catalogo de alias de planta, solo lectura:

```text
psa-intreg-aad.riesgos_plantas_silver.dim_planta_alias
```

Funcion de normalizacion, solo lectura:

```text
psa-intreg-aad.riesgos_plantas_silver.fn_normaliza_texto
```

## Reglas de relacion

Para proyectos:

- Se usa `mostrar_en_visuales = 1`.
- Se usa `es_ultimo_mes_visible_actual = 1`.
- Si la planta tiene `fecha_mes` en la vista gold, se usa ese mismo corte.
- La columna `Plantas` se divide por coma.
- Cada planta dividida se normaliza y se cruza contra alias activos de `dim_planta_alias`.

Para SRAM:

- Se usa `plant_id`.
- Se requiere `evento_atribuible_planta = TRUE`.
- Se requiere `prende_foco = TRUE`.
- Se requiere `evento_vigente = TRUE`.
- Si la planta tiene `fecha_mes` en la vista gold, se usa ese mismo corte.
- Si el mapa indica `total_sram_validas = 0`, no se traen SRAM historicas para evitar confundir una planta sin foco.

## Campos de proyectos mapeados

- Riesgo / proyecto.
- Codigo de riesgo.
- Tipo de proyecto.
- Clasificacion.
- Criticidad.
- Estatus.
- Avance real.
- Plan esperado.
- Diferencia contra plan.
- Total de proyectos.
- Proyectos completados.
- Proyectos atrasados.
- Proyectos sin plan.
- Proyectos en tiempo.
- Fecha objetivo.

Campo pendiente:

- Producto asociado a proyecto. La fuente actual de proyectos no trae producto en el contrato disponible, por eso el panel muestra `Producto no disponible`.

## Campos SRAM mapeados

- Caso.
- Producto.
- Lote.
- Institucion o cliente.
- Tipo/origen de cliente.
- Fecha de reporte.
- Fecha relevante.
- Estatus.
- Cerrado o abierto.
- Severidad.
- Prioridad.
- Departamento asignado.
- Origen.
- Recurrencia.

## Campos excluidos por privacidad

No se devuelven ni se muestran:

- SuppliedName.
- SuppliedEmail.
- SuppliedPhone.
- ContactEmail.
- ContactPhone.
- Nombre del paciente o iniciales.
- Nombre del notificador.
- Telefono del notificador.
- Descripcion completa del caso.
- Comentarios libres extensos.

## Tooltip

El tooltip muestra solo resumen compacto:

- Planta.
- Estado.
- Foco prendido/apagado.
- Motivo del color.
- Motivo del evento.
- Margen mensual.
- Criticos.
- Proyectos y atrasos.
- Avance vs plan, si esta disponible.
- SRAM vigentes atribuibles.
- Maximo 3 productos.
- Maximo 3 instituciones/clientes.

Si el detalle aun esta cargando, muestra `Cargando detalle real...`.

## Panel lateral

El panel lateral muestra:

- Encabezado de planta, estado, foco, corte, marco sanitario y complejidad.
- Resumen de mitigacion.
- Lista de proyectos asociados.
- Lista de SRAM asociadas.
- Notas de dato.
- Accion sugerida.

Las listas muestran 5 registros inicialmente y permiten expandir con `Ver mas`.

## Fullscreen

El tooltip de ECharts usa:

- `appendToBody: true`.
- `renderMode: html`.
- `confine: false`.
- `z-index` superior al modal de pantalla completa.

Esto evita que el tooltip quede recortado por `overflow` o por el contenedor modal.

## Pendientes de datos

- Confirmar una fuente real para producto asociado a proyecto.
- Confirmar si la tabla de proyectos debe desagruparse a nivel proyecto individual en una segunda etapa.
- Confirmar si el detalle SRAM debe incluir todos los eventos del mes o solo los vigentes que prenden foco.

