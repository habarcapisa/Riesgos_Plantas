# Storytelling para presentar el MVP del Monitor de Riesgos en Plantas

## Objetivo de la presentacion

Presentar el MVP como una herramienta ejecutiva para leer, priorizar y dar seguimiento al riesgo en plantas. La idea principal no es mostrar una pantalla bonita, sino demostrar que el monitor puede convertir informacion dispersa de riesgos, proyectos, eventos de calidad y senales regulatorias en una conversacion clara de decision.

Este guion esta pensado para gerencias y direccion:

- Gerencia de Administracion de Riesgos de Gestion de Calidad.
- Gerencia de Monitores y KPIs.
- Direccion de Inteligencia.
- Direccion de Gestion de Riesgos Normativos.
- Direccion de Calidad Corporativa.

## Mensaje central

Hoy el reto no es solo saber que riesgos existen. El reto es entender rapidamente:

- que plantas requieren mas atencion,
- que riesgos siguen exponiendo a la operacion,
- cuales estan fuera de plan,
- que eventos detonadores prendieron el foco,
- que accion deberia revisarse primero,
- y que informacion falta para convertir el MVP en una solucion productiva con datos reales.

Frase sugerida:

> Este MVP no busca reemplazar la gestion actual de riesgos. Busca ponerle una capa ejecutiva encima para que calidad, riesgos, regulatorio e inteligencia puedan leer el mismo corte, con la misma logica y con una priorizacion trazable.

## Aclaracion inicial sobre datos dummy

Antes de iniciar la demo, conviene decirlo de forma clara:

> Lo que voy a mostrar usa datos dummy relacionados entre si. No son datos reales productivos, pero estan construidos para simular casos posibles: riesgos por planta, proyectos de mitigacion, avances contra plan, eventos como RAM/SRAM, quejas criticas, recurrencias, cierres fuera de tiempo, productos asociados, margen mensual y tendencias.

> Algunas capas que se ven en el MVP podrian no estar completas en el entregable final si las fuentes reales no tienen el dato, si no existe la relacion entre planta, producto, lote, riesgo y evento, o si el dato aun no esta homologado. Justamente este MVP nos ayuda a validar que datos necesitamos pedir y que logica de negocio queremos conservar.

## Historia principal de la demo

### 1. Abrir con el problema

Guion:

> Imaginemos que estamos en el corte mensual de riesgos de plantas. Tenemos riesgos vigentes, proyectos de mitigacion, avances, planes, atrasos, eventos de calidad, quejas y senales regulatorias. El problema es que toda esa informacion normalmente vive separada.

> Si Direccion pregunta "donde debo intervenir primero?", no basta con una tabla. Tampoco basta con ver solo burbujas. Necesitamos una lectura que combine riesgo, avance, foco regulatorio y accion.

Mensaje a reforzar:

- El dashboard responde una pregunta ejecutiva.
- No es solo seguimiento operativo.
- Es una herramienta para priorizar intervencion.

### 2. Presentar el tablero como lectura de un corte

Guion:

> La primera pantalla se llama Estado actual por planta. La lectura es: "asi se ve el riesgo en este corte". Todo lo que aparece esta filtrado al periodo visible y se interpreta como foto actual.

> En la parte izquierda tengo los filtros. La idea es que el usuario pueda explorar por planta, marco sanitario, estado, foco, evento detonador, criticidad, tipo de riesgo, contencion, remediacion y corte. Los filtros activos se quedan visibles para que no se pierda contexto.

Como explicarlo:

- El sidebar no es navegacion decorativa: es control de lectura.
- Todo click relevante debe filtrar el tablero.
- KPIs, mapas, ranking e historico hablan el mismo idioma.

### 3. Leer los KPIs como diagnostico rapido

Guion:

> Las tarjetas superiores son la lectura ejecutiva de entrada. Primero veo cuantos riesgos hay en el corte. Despues cuantos son criticos. Luego cuantos criticos estan fuera de plan. Despues veo avance promedio, diferencia contra plan, proyectos atrasados, riesgos sin plan, focos prendidos y criticos con foco.

> La logica es ir de "cuanto tengo" a "que tanto me preocupa" y finalmente a "donde tengo que actuar".

Historia con los datos dummy:

> Si el tablero me dice que hay riesgos criticos fuera de plan y focos prendidos, eso significa que no solo tengo riesgos estructurales, sino senales activas que pueden intensificar la prioridad. Es decir, no veo solo el riesgo base; veo si algo lo prendio.

Como leer:

- Riesgos del corte: universo visible.
- Riesgos criticos: severidad alta.
- Criticos fuera de plan: severidad alta con desviacion de avance.
- Avance real promedio: que tanto se esta mitigando.
- Diferencia vs plan: si el avance va arriba o abajo de lo esperado.
- Proyectos atrasados: carga operativa pendiente.
- Riesgos sin proyecto: riesgo sin ruta clara.
- Focos prendidos: eventos detonadores activos.
- Criticos con foco: prioridad ejecutiva mas sensible.

### 4. Explicar el mapa ejecutivo por planta

Guion:

> La visual principal es el mapa ejecutivo por planta. Aqui cada burbuja es una planta. La posicion no cambia con el ranking; es fija para que la gente aprenda a ubicar las plantas siempre en el mismo lugar.

> El eje vertical separa marco sanitario: Nacional o Internacional. El eje horizontal separa complejidad operativa: baja, media o alta. El tamano de la burbuja representa margen mensual o una escala economica aprobada. El color representa el estado de riesgo.

Estados:

- Verde: sin riesgos mayores o criticos vigentes.
- Amarillo: riesgo mayor vigente.
- Rojo: riesgo critico vigente.
- Amarillo prendido: riesgo mayor con evento detonador activo.
- Rojo prendido: riesgo critico o evento alto activo.
- Gris: sin datos suficientes.

Guion de lectura:

> Si una planta esta en rojo, tengo un riesgo critico que atender. Si esta en rojo prendido, ademas del riesgo critico hay un evento detonador que prende el foco. Las ondas no son decoracion: significan que algo activo esta intensificando la lectura, por ejemplo RAM, SRAM, queja critica, recurrencia o cierre fuera de tiempo.

> El tamano me ayuda a dimensionar relevancia de negocio. Una planta con mayor margen y foco prendido no necesariamente es mas riesgosa por dinero, pero si puede requerir una conversacion ejecutiva mas rapida por impacto potencial.

Aclaracion importante:

> En el MVP el margen es dummy. Para la version real necesitaremos una fuente aprobada de margen o ingresos por planta. Si no existe o no se autoriza, el tamano puede mantenerse fijo o usar una escala aprobada distinta.

### 5. Contar una historia concreta con una planta

Ejemplo de narrativa:

> Tomemos una planta que aparece en rojo prendido. La lectura seria: esta planta ya tenia un riesgo critico o una condicion importante. Adicionalmente, el foco se prendio por un evento detonador. Al entrar al tooltip o panel lateral puedo ver por que se prendio: evento, producto relacionado, proyectos involucrados y accion sugerida.

> Esto cambia la conversacion. Ya no pregunto solo "que color tiene la planta". Pregunto: que riesgo lo explica, que producto esta involucrado, que proyecto deberia recuperar avance y que accion tiene sentido revisar.

Mensaje:

- El color no es una conclusion aislada.
- Cada color debe tener motivo.
- Cada motivo debe llevar a accion.

### 6. Explicar el mapa operativo por avance

Guion:

> El mapa ejecutivo me dice donde mirar. El mapa operativo me ayuda a entender por que. Aqui cada burbuja representa un riesgo, no una planta.

> El eje horizontal muestra el nivel original del riesgo. Mientras mas a la derecha, mayor criticidad. El eje vertical muestra diferencia contra plan. Cuando un punto cae abajo, significa que va atrasado contra lo esperado.

> El tamano representa proyectos asociados. El color muestra el semaforo del riesgo. Si tiene ondas, significa que tambien tiene foco prendido.

Como leerlo:

- Derecha y abajo: riesgo severo y fuera de plan.
- Derecha y con foco: prioridad de revision ejecutiva.
- Burbuja grande: mas proyectos asociados o mayor carga de gestion.
- Tooltip: explica avance, plan, diferencia, producto, proyectos, evento y accion.

Guion:

> Esta visual conserva la logica operativa. Sirve para que, despues de identificar una planta prioritaria, podamos bajar al riesgo que realmente esta causando la alerta.

### 7. Explicar el ranking de riesgos

Guion:

> El ranking responde la pregunta mas accionable: que reviso primero. No esta ordenado alfabeticamente ni por preferencia visual. Esta ordenado por nivel de atencion.

> Ese nivel combina criticidad, avance pendiente, diferencia contra plan, proyectos atrasados, riesgos sin proyecto y foco prendido.

Historia con datos dummy:

> Si veo arriba un riesgo critico con foco SRAM o RAM, producto asociado, atraso contra plan y accion sugerida, puedo llevarlo a una mesa de seguimiento con una pregunta concreta: que evidencia falta para cerrar, que proyecto esta atrasado y quien debe intervenir.

Como leer:

- Posicion 1, 2, 3: prioridad de revision.
- Badge de estado: color actual.
- Badge de foco: si hay detonador activo.
- Evento: que prendio el foco.
- Producto: contexto de impacto.
- Score: nivel de atencion para ordenar.

### 8. Explicar el historico mensual por planta

Guion:

> El historico mensual ya no se muestra como una matriz saturada. Ahora cada planta tiene una tendencia. Cada punto representa un mes y el color representa el estado de ese mes.

> Esto permite ver si la planta mejoro, empeoro o se mantuvo. Cuando un punto tiene foco, tambien se muestra como foco prendido. Al pasar el cursor, se explica que paso ese mes.

Como leer:

- Linea estable en verde: sin senales relevantes.
- Cambio de amarillo a rojo: aumento de criticidad.
- Rojo prendido: evento detonador sobre condicion critica.
- Score de criticidad: aproximacion visual para entender si subio o bajo el nivel de atencion.

Aclaracion:

> En el MVP el historico usa datos dummy. Para hacerlo real necesitamos que las fuentes conserven cortes mensuales y que podamos recalcular estado por planta y mes.

### 9. Explicar vista por planta y detalle

Guion:

> La vista por planta resume donde se concentra la carga de atencion. No reemplaza el ranking de riesgos; complementa la lectura para saber que plantas acumulan mas riesgos, atrasos, focos o exposicion pendiente.

> El panel lateral funciona como ficha ejecutiva. Muestra motivo del color, riesgo principal, producto si existe, proyectos involucrados y accion sugerida.

Mensaje:

- El mapa dice donde mirar.
- El ranking dice que revisar primero.
- El detalle dice por que y que hacer.

### 10. Explicar Reporte y datos

Guion:

> La pestana Reporte y datos permite llevar la conversacion a una mesa formal. La tabla gerencial muestra el corte filtrado y permite exportar Excel o PDF ejecutivo.

> El PDF no busca ser captura del dashboard. Busca ser un documento sobrio para direccion: KPIs, filtros aplicados, prioridades y tabla resumida.

Mensaje:

- La pantalla sirve para explorar.
- Excel sirve para revisar detalle.
- PDF sirve para comunicar a direccion.

## Cierre de la historia

Guion:

> Lo que estamos proponiendo es pasar de un seguimiento disperso a una lectura integrada. Primero vemos el estado general. Luego ubicamos plantas. Despues entendemos riesgos. Luego revisamos tendencia. Finalmente generamos una salida ejecutiva.

> La logica clave es que el foco no reemplaza el riesgo base. Lo intensifica. Un riesgo puede estar amarillo o rojo por su avance y criticidad; pero si aparece una RAM, SRAM, queja critica, recurrencia o cierre fuera de tiempo, el foco se prende y obliga a revisar prioridad.

> La siguiente etapa no es construir mas pantallas. Es validar datos reales: que fuentes tenemos, que relaciones existen y que reglas de negocio aprobamos para que el monitor deje de ser un MVP con datos dummy y se vuelva una herramienta productiva.

## Que ofrece el proyecto

- Una lectura ejecutiva del riesgo por planta.
- Un puente entre riesgos, proyectos de mitigacion y eventos detonadores.
- Priorizacion accionable, no solo visualizacion.
- Trazabilidad del motivo del color.
- Filtros globales para exploracion.
- Historico mensual por planta.
- Vista por planta y detalle.
- Exportacion a Excel y PDF ejecutivo.
- Base preparada para migrar a datos reales por etapas.

## Que no promete todavia

Conviene decirlo con transparencia:

> Este MVP no promete que todos los datos existan hoy en las fuentes reales. Algunas capas dependen de disponibilidad y calidad de datos.

Elementos que pueden depender de datos disponibles:

- Producto asociado a cada riesgo o evento.
- Lote asociado.
- Relacion producto-planta-linea.
- Margen mensual por planta.
- Historico mensual completo.
- Severidad oficial de eventos.
- Factor de recurrencia o cluster.
- Vigencia de eventos cerrados.
- Cierre RID, desviaciones, CAPA, OOS/FDE y otros eventos de TracWise.
- Evidencia documental para auditoria.

Frase sugerida:

> Si una relacion no existe en datos reales, no la vamos a inventar. El monitor debe mostrar "sin dato" o conservar una lectura parcial antes que prender un foco sin trazabilidad.

## Preguntas que conviene llevar a la reunion

1. Que fuentes reales existen para riesgos, proyectos y avance mensual?
2. La relacion riesgo-planta esta normalizada o viene como texto?
3. Los eventos RAM/SRAM/CCILE/crisis traen planta, producto y lote?
4. Que ventana de vigencia se usara para quejas cerradas?
5. Que eventos deben prender foco amarillo y cuales foco rojo?
6. Se puede usar margen mensual por planta o solo un proxy visual?
7. Que datos deben aparecer en PDF y Excel para direccion?
8. Que reglas de accion sugerida deben aprobarse formalmente?

## Guion corto de 5 minutos

> Este MVP nace para responder una pregunta ejecutiva: donde debe intervenir direccion para reducir exposicion en plantas.

> Primero vemos KPIs del corte: cuantos riesgos hay, cuantos son criticos, cuantos estan fuera de plan y cuantos tienen foco prendido.

> Luego vemos el mapa ejecutivo por planta. La posicion es fija, el tamano representa relevancia economica simulada, el color representa estado de riesgo y las ondas indican foco prendido por evento detonador.

> Despues bajamos al mapa operativo, donde cada burbuja es un riesgo y se lee por criticidad, avance contra plan, proyectos y foco.

> El ranking nos dice que revisar primero. No es una lista decorativa; esta ordenada por nivel de atencion, combinando criticidad, avance pendiente, atrasos, riesgos sin plan y eventos detonadores.

> El historico muestra si la planta mejora o empeora mes a mes. Y la pestana de reporte permite llevar la lectura a Excel o PDF ejecutivo.

> Hoy los datos son dummy, pero relacionados para simular la logica. Para pasar a productivo necesitamos validar fuentes reales, relaciones entre riesgo-planta-producto-lote-evento y reglas aprobadas. Si un dato no existe, no se inventa: se documenta y se muestra como pendiente o sin dato.

## Guion recomendado de 15 a 20 minutos

1. Problema actual: informacion dispersa y dificil de priorizar.
2. Objetivo del monitor: convertir riesgos, proyectos y eventos en decisiones.
3. Aclaracion de datos dummy y dependencia de fuentes reales.
4. KPIs: lectura rapida del corte.
5. Mapa ejecutivo: estado por planta.
6. Panel o tooltip: explicacion del color con producto/proyecto/evento.
7. Mapa operativo: detalle de riesgo contra plan.
8. Ranking: que revisar primero.
9. Historico: como cambia la planta mes a mes.
10. Reporte y datos: salida para direccion.
11. Brechas de datos: que necesitamos validar.
12. Cierre: pedir validacion de reglas y apoyo para fuentes.

## Cierre sugerido para vender la idea

> La propuesta no es solo un dashboard. Es una forma de alinear la conversacion entre riesgos, calidad, regulatorio, planta e inteligencia. Si todos vemos el mismo corte, con la misma logica y la misma explicacion del color, podemos priorizar mejor, escalar antes y documentar decisiones con mas trazabilidad.

> El MVP ya demuestra la experiencia y la logica esperada. Lo que sigue es validar que datos reales tenemos, que relaciones faltan y que reglas aprueba negocio para convertirlo en un monitor productivo.

