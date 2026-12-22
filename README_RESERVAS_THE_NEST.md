# Reservas de clases de The Nest

Esta guía describe el portal de reservas de Pilates y Barre dentro de OwlManage.

## Quién puede entrar

- **Alumnas:** crean una cuenta con email y contraseña. El email debe estar en su ficha de Pilates/Barre y deben verificarlo desde el correo que reciben. La cuenta queda limitada a las dos vistas de reservas.
- **Profesoras externas:** OWNER o TEAM_LEADER registra su nombre, email y disciplina en **Equipo → Profesores**. Después crean una cuenta usando ese mismo email y lo verifican. Solo podrán ver la lista y marcar asistencia en las disciplinas autorizadas.
- **Personal de OwlManage:** ADMIN, OWNER, RECEPTION, COACH y TEAM_LEADER pueden acceder a Reservas The Nest y añadir alumnas a clases concretas con **Reservar para alumna**. Los roles se reconocen también en minúsculas y `team leader` equivale a `TEAM_LEADER`. Las profesoras externas no reciben este permiso.

Una cuenta sin ficha vinculada queda en **Acceso pendiente** y no puede consultar las áreas internas de OwlManage.

## Preparar el alta de alumnas existentes

Antes de que una alumna se registre, su ficha de The Nest necesita un correo correcto y único:

1. En **Usuarios → The Nest**, usa el icono del sobre de la fila para introducir o corregir el correo; o importa un CSV que incluya una columna `correo` o `email`.
2. Para nuevas alumnas, el formulario de alta solicita el correo.
3. Al crear la cuenta, la alumna debe utilizar y verificar exactamente ese correo.

En el editor de la ficha se pueden marcar por separado **The Nest Pilates** y **The Nest Barre**. Cada disciplina conserva su propia mensualidad; guardar una no sustituye la cuota de la otra. Si una ficha antigua no muestra una de sus disciplinas porque la cuota anterior fue sobrescrita, recepción puede marcar ambas en ese editor.

La ficha se asocia a la cuenta por email; la reserva no se autoriza solo por tener una cuenta. Si no se encuentra la ficha, hay duplicados o el email no coincide, recepción debe corregir los datos antes de habilitar el acceso.

## Reservar una clase

1. Abre **Reservas · Pilates** o **Reservas · Barre** y consulta las próximas cuatro semanas. Usa los botones de periodo para ver otras fechas.
2. Pulsa **Reservar plaza** en una sesión disponible. El sistema confirma la plaza inmediatamente.
3. Cada clase admite un máximo de **6 reservas**. El último asiento se asigna de forma segura aunque varias personas intenten reservar al mismo tiempo.
4. Solo se puede reservar en la disciplina cuya tarifa está activa y pagada para el mes de la clase.
5. La tarifa mensual establece el máximo de reservas de ese mes: **Reformer/Barre 4, 8 o 12**. Una cancelación hecha al menos **2 horas antes** de empezar libera la plaza y devuelve una sesión al límite mensual.
6. Si la clase está completa, no se puede reservar. No hay lista de espera en esta primera versión.

### Festivos

- Se muestran los mismos festivos fijos que en el calendario de Owl Manage: Año Nuevo, Reyes, Día del Trabajo, Comunidad de Madrid, San Isidro, Asunción, Fiesta Nacional, Todos los Santos, Constitución, Inmaculada y Navidad. Se incluye también el **7 de diciembre de 2026**, **Día de la Constitución (traslado)**, solo para ese año. En diciembre de 2026 se señalan los días **6, 7, 8 y 25**; el 6 cae en domingo y no aparece en la vista laboral. No se añaden otros festivos móviles ni traslados que no estén en ese calendario.
- El calendario semanal, el selector de días y el mini calendario mensual señalan **Festivo** y su nombre, aunque ese día no tenga clases programadas.
- No se admiten nuevas reservas en festivos, ni de alumnas ni del personal. El servidor también rechaza las llamadas directas. La repetición y la copia mensual omiten esas fechas sin consumir bono ni plazas.
- **Añadir festivos:** ADMIN, OWNER, RECEPTION, COACH y TEAM_LEADER abren **Administración → Días festivos**, eligen la fecha y, si quieren, un nombre. El festivo se aplica al momento a Pilates y Barre, sin pulsar **Guardar cambios**.
- **Reservas de ese día:** si las hay, se avisa de cuántas son y, al aceptar, se cancelan todas y se devuelve la sesión al bono del mes. Si no se acepta, no se guarda nada. Si el festivo es hoy, se incluyen las clases de todo el día, salvo las reservas con asistencia ya marcada. No se admiten fechas pasadas.
- La alumna ve en esa clase que su reserva se canceló por festivo y que no cuenta en su bono. No se envía ningún correo ni notificación.
- **Festivos fijos con reservas antiguas:** aparecen en la misma lista con el número de reservas y el botón **Quitar reservas**.
- **Eliminar** un festivo añadido vuelve a abrir el día, pero no recupera las reservas canceladas. Los festivos fijos no se pueden eliminar.
- Los días añadidos se guardan en `nest_holidays/custom`, accesible solo desde Cloud Functions. Funciones nuevas: **getNestHolidays**, **saveNestHoliday** y **deleteNestHoliday**; cambian además **getNestBookingSchedule**, **bookNestClass** y **copyNestMonthBookings**. No requiere nuevos índices ni cambios de reglas.

### Pago obligatorio, sin días de gracia

- Para reservar o cancelar, la alumna debe tener la cuota del **mes en curso** de esa disciplina marcada como **pagada en Owl Manage**. El mes se calcula en horario de Madrid.
- No se permite actuar sin pagar los días 1–5. Una tarifa histórica, un pago del mes anterior o una cuota futura no sustituyen el pago del mes actual.
- Para reservar por su cuenta, la alumna necesita también el pago del **mes de la clase**. El personal puede inscribirla aunque esté pendiente de pago, respetando siempre tarifa, bono y aforo. El personal no necesita una cuota propia.
- Sin pago, se pueden consultar horarios e historial, pero no reservar ni cancelar. Las reservas existentes se conservan; no se borran por un impago. El perfil y el cierre de sesión siguen disponibles.
- Cuando recepción registre el pago, pulsa **Actualizar horario** para obtener el nuevo estado sin esperar a los 30 segundos de caché. El servidor comprueba el pago de nuevo en cada transacción, aunque la pantalla esté desactualizada.
- Las reservas pendientes de pago aparecen a ADMIN, OWNER, RECEPTION, COACH y TEAM_LEADER con el nombre y **Cuota pendiente** en rojo y el borde del avatar rojo, sin símbolos de exclamación. Cada alumna ve únicamente su propio impago en rojo, nunca el de sus compañeras; el servidor no le envía el estado de pago de otras alumnas. Las profesoras externas tampoco reciben estos datos. Se comprueba el pago del mes de la clase en Owl Manage; al actualizar después del cobro desaparece el aviso.
- Para activar estos cambios hay que publicar primero **getNestBookingSchedule**, **bookNestClass**, **cancelNestBooking**, **getNestBookingAthletes**, **getNestAdminSchedule**, **saveNestAdminSchedule**, **getNestClassRoster**, **setNestAttendance** y **registerNestPortalAccount**; después, el Hosting **nest-reservas**. No requiere nuevos índices ni cambios de reglas. El push solo publica Hosting, no Functions.

En móvil, la reserva muestra un mini calendario mensual laboral (lunes a viernes) con marcas en los días reservados, una tira de los cinco días laborables y debajo las clases del día elegido. En ordenador, la semana también aparece de lunes a viernes en cinco columnas. Cada clase presenta sus seis plazas como avatares: al reservar, se ocupa una plaza; las vacías quedan disponibles. Si una alumna no tiene foto, se muestra la inicial de su nombre.

Cada persona puede abrir **Mi perfil** y añadir o quitar su foto. La imagen se reduce en el dispositivo y se guarda en su perfil; no es necesario subirla para poder reservar.

## Para el personal y las profesoras

### Repetición durante el mes

- Al añadir alumnas como personal en la **primera semana laborable del mes**, se reservan también las clases del mismo día de la semana y hora durante el resto de ese mes. No añade otros días del mismo horario compartido ni genera reservas en el mes siguiente.
- Si la semana cruza meses, se usa el mes cuyo día 1 cae en esa semana: la semana **30 de noviembre–4 de diciembre de 2026** sirve de referencia para diciembre, incluidos los lunes de diciembre. Si el día 1 es sábado o domingo se usa la primera semana laborable completa.
- Se mantienen los requisitos de aforo y bono, aunque el personal pueda reservar sin pago. Algunas tarifas de 4 u 8 sesiones no cubren todos los días de un mes con cinco semanas. Se confirman las fechas posibles y se muestran los motivos de las restantes. No se modifican tarifas ni pagos.
- La repetición no duplica plazas ni vuelve a añadir reservas canceladas. Quitar una alumna de una clase concreta sigue afectando solo a esa fecha. Las reservas personales de alumnas no se repiten automáticamente.
- Para activar la automatización del servidor se despliega **bookNestClass**; **copyNestMonthBookings** permite al personal copiar una semana ya existente. Los avisos y explicación del selector requieren publicar Hosting.
- Mantenimiento autorizado del 26/11/2026: se copiaron **91 reservas nuevas** desde la semana 30/11–04/12 al resto de diciembre (Pilates y Barre). Otras **21** se dejaron pendientes porque superaban el bono; se confirmó expresamente mantener ese límite. Esa copia se realizó antes del bloqueo de festivos y pudo incluirlos; la nueva regla los omite en las próximas copias, sin borrar reservas existentes.

- En **Administración**, cada día y hora aparece como una clase individual. Eliminar los lunes a las 19:00 conserva los miércoles a las 19:00, aunque antes compartieran una franja. Pulsa **Guardar cambios** para aplicar el borrado semanal.
- Si las clases eliminadas tienen reservas futuras, al guardar aparece un aviso con los días y el número de reservas. Solo al aceptar se cancelan esas reservas y se devuelven las sesiones al bono. Rechazar el aviso no guarda ningún cambio. Las reservas de otros días y el historial pasado se conservan; no se permite mover clases con reservas ni reducir su aforo por debajo de las plazas ocupadas.
- Para activar este cambio hay que actualizar **saveNestAdminSchedule** y **getNestBookingSchedule** antes del push del frontend; el pipeline automático solo publica Hosting.

- Las clases usan los horarios semanales ya configurados para Pilates y Barre, incluidas las franjas personalizadas existentes.
- Una profesora abre **Ver lista y asistencia** para consultar las reservas y marcar quién asistió.
- Para reservar en nombre de varias alumnas, ADMIN, OWNER, RECEPTION, COACH y TEAM_LEADER usan **Reservar para alumna**, marcan todas las fichas que quieran añadir y pulsan **Guardar** una sola vez. Buscar otro nombre conserva las selecciones anteriores. El contador indica las seleccionadas y las plazas disponibles; no permite seleccionar más que el aforo libre. Cerrar sin guardar no crea reservas. Las alumnas ya inscritas aparecen marcadas y deshabilitadas como **Ya reservada**.
- El guardado confirma cada reserva en el servidor respetando tarifa, bono y aforo. Si alguna falla (por ejemplo, otra persona ocupa la última plaza), se conservan las confirmadas y se muestran los errores por alumna; las pendientes quedan seleccionadas para poder reintentar sin repetir las guardadas. No es una operación atómica para todo el grupo.
- El correo se muestra solo para distinguir nombres iguales; también se pueden elegir fichas sin correo. El personal puede añadir cualquier ficha de The Nest aunque no tenga pago, cuota del mes ni tarifa registrada; no se crea ni se marca ninguna mensualidad como pagada. Si hay una tarifa del mes o una anterior, se respeta su límite; sin tarifa se contabilizan las reservas sin inventar un bono. Siempre se comprueba el aforo. El permiso de excepción queda registrado en la reserva.
- Para retirar una alumna concreta, usa **Ver alumnas / Quitar alumna → Quitar alumna de esta clase** junto a su nombre. No elimina la clase, no modifica el horario y no retira a las demás alumnas.
- Para mover a una alumna, abre **Lista y asistencia** de su clase, pulsa **Quitar de clase** junto a su nombre y confirma. Se libera la plaza y se devuelve una sesión al bono de ese mes. Después usa **Reservar para alumna** en la clase de destino. Son dos operaciones: la plaza de destino no queda garantizada hasta confirmar la nueva reserva. Si cambias de mes, cada mes usa su propio bono.
- Solo el personal interno puede quitar alumnas, aunque no hayan pagado y aunque falten menos de dos horas. No se modifican clases pasadas. Las alumnas conservan el requisito de pago y las dos horas de antelación para cancelar; las profesoras externas solo consultan y marcan asistencia.
- Para activar la retirada y los avisos hay que publicar **bookNestClass**, **cancelNestBooking**, **getNestBookingSchedule**, **getNestClassRoster** y **getNestBookingAthletes** antes del Hosting **nest-reservas**. No requiere cambiar reglas ni índices.
- Este selector requiere publicar **getNestBookingAthletes** y actualizar **bookNestClass** antes del push del frontend. El listado completo solo se entrega al personal interno; alumnas y profesoras externas no tienen acceso. No requiere cambiar reglas ni índices de Firestore.
- Cambiar el email de una ficha desvincula el acceso del correo anterior. La alumna debe volver a entrar con el correo actualizado.

## Activación y puesta en marcha

### Rendimiento de reservas

- La navegación reutiliza el mes cargado durante **30 segundos**, con un máximo de seis entradas por navegador y claves separadas por cuenta, disciplina y mes. Peticiones simultáneas del mismo mes comparten una carga. El botón **Actualizar** fuerza una consulta nueva, también en móvil.
- Tras reservar o cancelar, el servidor devuelve los contadores confirmados de aforo y bono. La interfaz actualiza el mes ya cargado sin otra consulta completa. Si se usa una versión antigua del backend, se mantiene la recarga como alternativa compatible.
- Las lecturas independientes del calendario se ejecutan en paralelo. El historial propio se consulta solo para la disciplina y el periodo visible, y se reutiliza sin releer cada reserva individual. Los perfiles de compañeras se solicitan solo con su foto.
- No se cachean en el backend permisos, pagos, bonos ni aforos para autorizar reservas: las transacciones siguen comprobando los datos vigentes. Las plazas mostradas pueden variar por acciones de otras usuarias durante los 30 segundos de caché; el servidor siempre decide si hay plaza real.
- Para activar estas optimizaciones deben publicarse primero los índices de Firestore y esperar a que estén listos, después **getNestBookingSchedule**, **bookNestClass**, **cancelNestBooking**, **refreshNestPortalAccess**, y finalmente el Hosting **nest-reservas**. Los pushes publican App Engine y el Hosting de reservas; los cambios de backend y Firestore siguen siendo independientes.
- Las regresiones locales cubren 20 lecturas simultáneas, competición por seis plazas, peticiones duplicadas, límites mensuales, cancelaciones, caducidad y navegación. Usan Firestore simulado con aislamiento transaccional: no equivalen a una prueba de carga real ni miden latencia de producción. La interfaz se prueba con [tests/serve-booking-performance.mjs](tests/serve-booking-performance.mjs), que sustituye Firebase por datos ficticios.

Las funciones actuales están en **us-central1**. La latencia de red y los arranques en frío pueden seguir afectando a la primera petición. Mantener instancias calientes reduciría esa demora, pero supone coste recurrente y no se ha activado automáticamente.

El código ya contempla las funciones de servidor, las vistas y las reglas de acceso; para utilizarlas en producción hay que desplegar Functions, reglas e índices de Firestore y Hosting. Además, hay que rellenar los emails de las alumnas existentes y dar acceso de disciplina a las profesoras en sus fichas.

### Publicación automática al hacer push

El trigger **webapp** de Cloud Build, en **europe-west1**, se activa con pushes a **main** y detecta [cloudbuild.yaml](cloudbuild.yaml). Cada push ejecuta:

1. **OwlManage en App Engine**, usando [app.yaml](app.yaml), como hasta ahora.
2. **The Nest Reservas (https://the-nest-reservas.web.app)**, publicando el target **hosting:nest-reservas** desde la carpeta [public-reservas](public-reservas/index.html). Incluye HTML, JavaScript, CSS, imágenes y la guía PDF. Se ejecuta en paralelo con App Engine.
3. **Verificación del Hosting de reservas**, comparando por SHA-256 todos los archivos publicados con los del commit. Si el despliegue no confirma éxito o algún archivo no coincide, el build falla.

El despliegue de reservas ejecuta [scripts/deploy-firebase.sh](scripts/deploy-firebase.sh) en Node 22 con Firebase CLI **14.22.0**, usando las credenciales ADC de la cuenta de servicio de Cloud Build. No necesita iniciar sesión manualmente ni configurar `FIREBASE_TOKEN`. La cuenta del trigger debe tener permisos de Firebase Hosting en **owl-manage**; actualmente usa **owl-manage@appspot.gserviceaccount.com** con el rol existente **Editor**, sin cambios de IAM.

La comprobación ejecuta [scripts/verify-hosting.mjs](scripts/verify-hosting.mjs) con el argumento **nest-reservas**, para no comprobar el sitio independiente de Firebase Hosting de OwlManage que este pipeline no publica. Sin argumento, el script conserva la comprobación de ambos sitios.

**No se despliegan automáticamente Cloud Functions, reglas ni índices de Firestore, ni el target de Firebase Hosting owlmanage.** Los cambios de backend y Firestore se publican por separado antes del push del frontend que dependa de ellos. Tampoco se instalan dependencias ni se ejecutan pruebas de Functions en el push.

Incluye la configuración actualizada en el commit y haz push a **main**. Comprueba que el build termine con estado **Correcto**; los builds que ya estén en ejecución no cambian sus pasos por esta modificación.

El calendario administrativo anterior conserva listas recurrentes de alumnas. Antes de activar las reservas para una clase, el personal debe contrastar esa lista con las reservas nuevas y acordar desde qué fecha se considera el aforo de seis plazas; el portal nuevo no convierte automáticamente las asignaciones antiguas en reservas individuales.

No se deben dar permisos Firestore directos de lectura a las cuentas de alumnas/profesoras. Las reservas pasan por Cloud Functions para verificar identidad, mensualidad, cupo y límite del bono de forma atómica.
