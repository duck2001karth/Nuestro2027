# Nuestro 2027 · V2.2
Una aplicación privada para crear recuerdos en pareja, con Next.js Full Stack y TypeScript. Todo está en una sola carpeta: app, app/api, components, public, styles, lib, supabase y tests. No necesitas NestJS ni un segundo servidor. Usamos Supabase directamente mediante su SDK y RLS; Prisma no es necesario para esta versión.

## V2.2 — Propuestas de los dos y notificaciones privadas

### Actualización
1. Si ya tienes V2.0 o V2.1, ejecuta **supabase/upgrade-v2.2.sql** en SQL Editor del mismo proyecto Supabase, antes de desplegar el nuevo código. Si partes de una versión anterior aplica las migraciones pendientes en orden. Si instalas desde cero, usa **supabase/setup.sql**.
2. Conserva las variables de entorno, usuarios, contraseñas y datos. No se requiere nueva clave ni dependencia. La migración añade marcas de actualización, cambia permisos de propuestas y crea la tabla privada de lecturas; no borra registros ni archivos.
3. Sube el proyecto a GitHub y vuelve a desplegar en Vercel. Confirma con las dos cuentas reales.

### Propuestas mutuas
- Ambos perfiles tienen **Propuestas > Proponer cita**, con lugar, fecha, descripción, fotos y mapas.
- Las propuestas muestran quién las creó: Mi propuesta / De mi pareja. El autor puede editar, reenviar o eliminar su propia propuesta pendiente, con cambios sugeridos o no aceptada. La otra persona puede aceptar, sugerir cambios o no aceptar una propuesta pendiente, con mensaje opcional. Las citas confirmadas las pueden marcar realizadas o canceladas cualquiera de los dos.
- Ni siquiera el administrador puede autoaceptar una propuesta propia ni modificar el contenido de una propuesta ajena al responder. RLS y trigger aplican estas restricciones en la base; no se depende de ocultar botones. Las citas creadas en Citas mantienen su flujo anterior.

### Novedades
- Campana con cantidad de avisos sin leer y centro con filtros de planes/citas, cartas, juegos, vales/pedidos, celebraciones y mensajes/recuerdos. Acceso directo a la sección o registro relacionado y lectura individual o de toda la lista.
- Ella recibe propuestas, respuestas, cartas disponibles, sobres futuros (solo fecha), juegos activos al desbloquearse y vales publicados. Tú recibes propuestas, respuestas, pedidos pendientes y juegos completados. Los dos reciben saludos de Año Nuevo durante los primeros siete días de enero y el día mensual de aniversario (29 o último día de febrero si no existe).
- Las publicaciones programadas se evalúan con la hora del servidor de Supabase. No se exponen títulos/contenidos de cartas futuras, juegos futuros, respuestas correctas, cajas ocultas ni presupuestos privados.
- Las lecturas quedan en Supabase por cuenta, incluso si cambian de navegador. Se actualizan al entrar, cambiar de sección, recuperar foco, actuar en Juegos o cada 15 segundos mientras la web está abierta. El modo demo simula estos eventos y guarda lecturas en el navegador.
- La bandeja muestra hasta 200 novedades actuales; los cambios de estado reemplazan los anteriores. No es un historial de auditoría inmutable; los avisos de elementos ocultos o eliminados desaparecen. No incluye notificaciones push, correo o WhatsApp cuando la página está cerrada.

## V2.1 — Diálogos románticos y plantillas de juegos

- Diálogos nativos de confirmación con diseño romántico, iconos, mensajes claros, modo claro/oscuro, foco en la acción segura y cierre con Escape. Confirman eliminación, salida de sesión, publicación de cartas y juegos, reemplazo de plantillas, canjes, pedidos y cambios de estado. Los aciertos, intentos fallidos y errores de acciones de juegos tienen respuestas humanas; los formularios conservan sus errores en pantalla.
- En **Juegos y vales > Plantillas** encontrarás 41 juegos: 14 acertijos, 8 trivias, 7 recuerdos, 6 ruletas y 6 cajas. Filtra por tipo, busca por título/pregunta/opciones, revisa las opciones, copia el texto o pulsa **Usar plantilla** para rellenar el formulario. No se publica nada hasta confirmar. Las preguntas personales requieren revisar sus respuestas de ejemplo.
- En **Vales > Crear vale** hay 8 plantillas con precios simbólicos configurables. Todos los textos, puntos, intentos y fecha del reto se pueden personalizar. Las plantillas no conceden puntos ni crean registros hasta guardarlas.
- También se incluye `docs/PLANTILLAS-JUEGOS.md` como lista para copiar y pegar sin abrir la web.
- No requiere nuevo SQL ni cambios de variables de entorno si ya funciona V2.0. Una instalación nueva debe ejecutar `supabase/setup.sql`; desde V1.7 aplica `supabase/upgrade-v2.0.sql` (y migraciones anteriores que falten). No se alteró el esquema ni las API de la V2.0.

## V2.0 — Juegos, corazones y vales (incluye V1.8 y V1.9)

- **V1.8:** trivia de pareja, acertijos y adivina el recuerdo; preguntas y respuestas configurables, puntos e intentos.
- **V1.9:** ruleta animada de planes, cajas sorpresa con sus resultados secretos, programación de retos para el próximo aniversario o cualquier fecha (hora Bolivia).
- **V2.0:** billetera simbólica de corazones, catálogo de vales, historial, solicitudes directas, gestión de pedidos y devolución de corazones cuando un vale no está disponible. Los corazones no tienen valor monetario ni se pueden comprar; no hay préstamos, créditos financieros, premios en dinero ni transacciones. Ella puede solicitar antojos, una recarga o ayuda sin jugar ni gastar puntos. Cualquier apoyo real se acuerda entre ustedes fuera de la web.
- Desde **Inicio** o el menú **Juegos y vales**, tú creas los retos y vales; ella juega, gana corazones una sola vez por reto, canjea vales y envía pedidos libres. Tú puedes aceptar, marcar entregado o indicar que no está disponible, con una respuesta. La ruleta y las cajas otorgan la cantidad fija de corazones configurada, independientemente de la sorpresa. Los textos de las plantillas son ejemplos y se pueden cambiar antes de guardar.
- Los juegos futuros quedan ocultos hasta su fecha. No hay publicación automática de retos nuevos cada mes: programa cada uno según lo que deseen. El botón de aniversario elige el próximo día 29, o último día de febrero si corresponde.
- La cuenta administradora puede ocultar y volver a publicar juegos/vales. No se eliminan movimientos ni pedidos históricos. Una vez agotados los intentos, se puede publicar otro reto.
- Los juegos y pedidos se sincronizan al entrar, tras cada acción, cada 20 segundos dentro del módulo o con Actualizar. No hay notificaciones push externas; consulta la pestaña Pedidos.
- **Supabase existente V1.7:** ejecuta únicamente `supabase/upgrade-v2.0.sql` en SQL Editor. Es aditiva y repetible. Si aún no aplicaste las migraciones anteriores, ejecuta las que falten en orden. En un proyecto nuevo usa `supabase/setup.sql`.
- Conserva las variables de entorno y las dos cuentas. No se requieren nuevas claves, ni Prisma ni tablas de Auth adicionales. El modo demo guarda ejemplos en el navegador solamente y no sincroniza con Supabase.
- Los cinco nuevos registros tienen RLS habilitada y acceso directo revocado a anon/authenticated. El servidor llama RPCs restringidas a miembros, que validan roles y fechas, ocultan respuestas y calculan el saldo de manera transaccional. No se usa service_role en la web.

## V1.7 — Celebración animada de Año Nuevo

- Cuando una carta compartida está programada exactamente para el 1 de enero a las 00:00 de Bolivia, ella verá el sobre cerrado y la cuenta regresiva hasta que Supabase la libere. Al quedar disponible, se presenta una celebración a pantalla completa: saludo, año, estrellas, confeti, corazones y fuegos de artificio estilizados mediante CSS.
- Toca el sobre o **Abrir mi carta** para desplegarlo y leer la dedicatoria. La celebración puede cerrarse, leerse más tarde o repetirse desde Inicio y Cartas. El texto continúa en el álbum de cartas.
- La celebración se abre automáticamente la primera vez que ella tenga la web visible y la carta disponible durante los primeros siete días de enero, si no está editando o leyendo otro diálogo. Se recuerda el aviso por usuario/carta/programación en el almacenamiento local de cada navegador; otros dispositivos pueden mostrarlo de nuevo. Después de la primera semana siempre puede abrirla manualmente.
- **Cartas > Probar animación** permite al administrador ensayar con contenido de ejemplo, sin dejar registros. También puede probar el texto de una carta real desde el editor o con el botón de destellos de una carta programada. Solo él ve estas vistas previas; no adelantan el desbloqueo.
- Respeta la preferencia de movimiento reducido (sin confeti/fuegos animados y apertura inmediata); no utiliza música ni servicios de terceros. Las animaciones tienen duración limitada.
- No requiere SQL ni variables nuevas **si ya aplicaste upgrade-v1.6.sql**. La lógica de acceso permanece en Supabase. Sube los archivos nuevos a GitHub y vuelve a desplegar en Vercel. Si estás en V1.5, primero ejecuta upgrade-v1.6.sql. Para una instalación desde cero sigue setup.sql.
- Las animaciones solo ocurren dentro de la propia web, no en una notificación externa. La apertura automática depende de que la página esté visible, tenga conexión y reciba la carta desde el servidor. No es necesario dejar encendido el equipo del administrador.

## V1.6 — Cartas selladas para el primer minuto del año

1. En tu Supabase existente ejecuta **supabase/upgrade-v1.6.sql** (SQL Editor). No cambia tablas ni borra datos; crea una función que devuelve únicamente ID y fecha de apertura de cartas compartidas programadas. El texto y el título se mantienen protegidos por las políticas RLS existentes. Si es un proyecto nuevo, setup.sql ya incluye la función.
2. Sube la V1.6 a GitHub y despliega en Vercel. Conserva las cinco variables y las contraseñas. No se requiere un cron, servidor siempre encendido ni API de IA.
3. En Cartas > Crear carta de Año Nuevo, se prepara un borrador editable y se propone la próxima medianoche de Año Nuevo (1 de enero de 2027 a las 00:00 de Bolivia para diciembre de 2026). Revisa título, texto, fecha y que Compartir con ella esté marcado. La plantilla no se guarda automáticamente: pulsa Programar carta.
4. También puedes crear otras cartas, aplicar plantillas de aniversario, agradecimiento o sorpresa, guardar borradores privados, programar próxima medianoche, próximo 29, fecha personalizada o publicar ahora. La vista previa muestra cómo se verá el papel al abrirse.
5. Ella verá en Inicio y Cartas un sobre cerrado con cuenta regresiva. La migración solo expone fechas e IDs de sobres compartidos futuros (hasta 100). El contenido no se entrega antes de la hora por RLS. Los borradores privados no aparecen. Al llegar la medianoche la web intenta recargar y el botón Abrir carta aparece; la sincronización normal es cada 30 s y también puede actualizar manualmente. Si la pestaña está suspendida o no hay red, se verá al regresar/conectar. No se envía una notificación externa ni se abre automáticamente el texto.
6. El horario es America/La_Paz (UTC-4); inicio del 1 de enero equivale a 04:00 UTC. No se necesita estar conectado ni mantener la web abierta para que la carta quede disponible. Confirma con ambas cuentas reales antes de programar la sorpresa.

## V1.5 — Nuestro día 29 y recuerdos vivos

- Inicio rediseñado con una presentación de fotos vertical en el celular, una cuenta regresiva con días, horas, minutos y segundos, y un mensaje especial el día del aniversario. En escritorio el panel se adapta al ancho.
- Cada mes se celebra el día 29 según la hora de Bolivia. En febrero no bisiesto se celebra el 28; en febrero bisiesto el 29. Durante el día de celebración aparece el mensaje de aniversario en vez de una cuenta regresiva a cero.
- Para calcular los días y meses que llevan juntos, el administrador debe ir a **Administración > Personalizar pareja** (o Configurar fecha de inicio en Inicio) y guardar la fecha real en que empezó la relación. No se supone un año de inicio.
- Desde Inicio > Subir recuerdo, o Recuerdos > Subir recuerdo, cualquiera de los dos puede crear un recuerdo con título, fecha opcional, descripción y hasta cinco fotos. La primera es portada y se puede cambiar. Las fotos existían desde V1.4: ahora aparecen automáticamente en Inicio después de guardar un recuerdo compartido.
- La presentación muestra hasta 30 fotos recientes de recuerdos publicados y compartidos; avanza cada seis segundos, con flechas, pausa/reproducción y deslizamiento horizontal. El álbum completo permanece accesible. No aparecen fotos de citas privadas ni sorpresas aún sin revelar. La presentación se pausa con un diálogo abierto, otra pestaña activa o preferencias de movimiento reducido. Sin música ni dependencias externas.
- Se aceptan JPG, PNG y WebP. Las fotos que superen el límite se intentan reducir localmente a JPG antes de subir (original máximo 30 MB; resultado máximo 5 MB, o 350 KB en demo). Las fotos pequeñas se conservan sin cambios. HEIC requiere conversión previa.
- La V1.5 no requería SQL nuevo si ya instalaste V1.4. Para V1.6, aplica upgrade-v1.6.sql. Reemplaza los archivos conservando .git y .env.local, sube a GitHub y verifica el despliegue en Vercel. Desde V1.3 o anterior, aplica las migraciones correspondientes antes de publicar.

## V1.4 — Fotos y ubicaciones de nuestras citas

### Actualización de V1.3 (Vercel + Supabase, sin perder datos)
1. En Supabase, abre SQL Editor y ejecuta **supabase/upgrade-v1.4.sql** antes de publicar el código nuevo. Añade tres columnas con valores por defecto y amplía el acceso a fotos adicionales desde registros visibles. No elimina registros, usuarios ni imágenes. Si partes de V1.0 aplica primero upgrade-v1.1.sql.
2. Extrae el ZIP, reemplaza los archivos del repositorio manteniendo .git y .env.local si existe. Sube los cambios a GitHub; Vercel desplegará la actualización. Conserva las cinco variables de V1.3: no hay claves nuevas ni API de Maps.
3. Entra con tu contraseña actual y crea o edita una cita. Escribe nombre, dirección y pega el enlace de Google Maps obtenido en Compartir > Copiar enlace. Puedes probar el enlace antes de guardar. La dirección sirve para el botón Cómo llegar (verifica el destino).
4. Selecciona hasta cinco fotos en total. La primera será portada; puedes cambiarla, quitar fotos y añadir otras. En el detalle pulsa las flechas, las miniaturas o desliza la foto para explorar la galería. JPG, PNG, WebP hasta 5 MB cada una; en demo, 350 KB. Si tu teléfono produce HEIC, convierte la foto a JPG antes. Las imágenes se suben directamente al bucket privado existente de Supabase, no a Vercel.
5. Tanto tú como ella podrán abrir la ubicación desde las tarjetas o detalles de citas, propuestas, deseos y recuerdos; también se puede adjuntar un mapa al sugerir otro lugar en una respuesta. En el celular, los enlaces HTTPS de Google Maps abren la aplicación si el sistema y el navegador lo permiten; si no, se abre Maps en la web. Desde el detalle, Cómo llegar usa la dirección registrada (o el lugar si no se pegó enlace). Si solo hay enlace exacto, se abre ese pin y se puede iniciar la ruta dentro de Maps. No descarga fotos automáticamente de Google Maps.
6. Las fotos existentes siguen como portada. Los modos pista/solo fecha eliminan dirección, enlace y fotos del registro igual que en V1.3. Las citas con fecha futura de revelación siguen protegidas por RLS. Al quitar una foto o cancelar la edición, el archivo puede permanecer en Storage: las imágenes no referenciadas se pueden limpiar manualmente.
7. Para proyectos NUEVOS ejecuta setup.sql completo (incluye todas las migraciones). No ejecutes setup.sql completo sobre una base existente: usa la migración correspondiente.

## V1.3 — Acceso simplificado (una sola URL y contraseña)
Ambos abren la misma dirección y escriben únicamente su contraseña. No hay enlaces especiales ni selector de perfiles. El servidor verifica las dos cuentas de Supabase Auth con clientes independientes y permite el acceso únicamente si **una sola** coincide; después comprueba el rol real en members. No se almacenan las contraseñas en el código ni en variables de entorno.

### Actualizar desde V1.2 o V1.1
1. Detén el servidor. Reemplaza los archivos del proyecto conservando `.env.local`, `.git` y los datos de Supabase.
2. Elimina de `.env.local` (y posteriormente de Vercel) las variables ROMANTIC_ADMIN_CODE y ROMANTIC_PARTNER_CODE. Ya no necesitas ejecutar el generador de códigos ni abrir enlaces con #acceso.
3. Configura estas cinco variables; los correos deben coincidir con las cuentas que creaste en Authentication > Users y con sus roles en members.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=TU_CLAVE_PUBLICA
NEXT_PUBLIC_DEMO_MODE=false
ROMANTIC_ADMIN_EMAIL=TU_CORREO_REAL
ROMANTIC_PARTNER_EMAIL=CORREO_REAL_DE_ELLA
```

Las últimas dos variables son privadas del servidor; no utilices el prefijo NEXT_PUBLIC_ para ellas. El SDK de Supabase puede contener los datos del usuario autenticado, pero el formulario y el código público no exponen la configuración interna.

4. En Authentication > Users configura contraseñas **diferentes**, largas y fáciles de recordar (idealmente una frase única de al menos 12 caracteres). Si ambas cuentas tienen la misma contraseña, el sistema rechazará el acceso porque no puede distinguir su identidad. Nunca uses las contraseñas de demostración para las cuentas reales. No es necesario crear usuarios nuevos si ya existen.
5. Ejecuta:

```powershell
npm install
npm run dev
```

6. Abre http://localhost:3000. Coloca la contraseña de tu cuenta. Cierra sesión y prueba la de ella, o usa una ventana de incógnito.
7. Para publicar en Vercel, configura las mismas cinco variables y vuelve a desplegar. Ambos abrirán la misma URL de producción.

Para V1.3 no se requería SQL adicional tras V1.1. Para actualizar a V1.4 aplica upgrade-v1.4.sql como se indica arriba.

### Protección contra intentos repetidos
El endpoint de acceso verifica ambos usuarios en paralelo, rechaza contraseñas ambiguas y limita a ocho solicitudes por intervalo de cinco minutos y dirección IP por instancia del servidor. En localhost la ventana es compartida por esa instancia. Se devuelve HTTP 429 y una espera visible en el formulario. La limitación local no es distribuida ni persistente entre reinicios/instancias de Vercel; Supabase conserva sus propios límites de Auth. Para añadir protección global en producción, configura también rate limiting en el firewall/WAF de Vercel si lo tienes disponible. No cambies la protección RLS ni uses una clave service_role.

### Probar sin Supabase
Con `NEXT_PUBLIC_DEMO_MODE=true` y sin URL/clave de Supabase, abre la misma dirección local. Contraseñas **solo de ejemplo**, visibles en el formulario: `2027` para administrador y `amor2027` para pareja. Los datos de demo siguen almacenados únicamente en el navegador.

## Actualizar desde V1.0 (sin perder datos)
1. Detén el servidor. Extrae el nuevo ZIP en una carpeta aparte y copia o reemplaza el código del proyecto anterior, conservando tu `.env.local`, tu repositorio `.git` y datos de Supabase. No borres el localStorage del navegador si quieres conservar la demo.
2. Si ya usas Supabase real, ejecuta **solo** `supabase/upgrade-v1.1.sql` en SQL Editor de la base de Nuestro 2027 antes de iniciar el nuevo código. El script añade un campo, amplía los tipos y ajusta permisos; no elimina registros ni tablas. A continuación, ejecuta upgrade-v1.4.sql. Si todavía no configuraste Supabase, ejecuta `supabase/setup.sql` cuando lo conectes.
3. Ejecuta `npm install` y `npm run dev`.

## Novedades V1.1
- Tema claro, oscuro o automático según el dispositivo. La preferencia queda guardada.
- Navegación agrupada y contraíble en escritorio; menú móvil con acceso rápido a Inicio, Citas, Calendario y Recuerdos; enlaces internos compatibles con atrás/adelante del navegador.
- Selectores de año compactos, búsqueda y filtros de citas, estados visibles y bandeja de propuestas.
- Ella puede abrir Citas > Proponer cita (o Propuestas), escribir título, lugar/restaurante/tour, fecha de Bolivia, mensaje y fotografía opcional. La propuesta se envía pendiente.
- Tú puedes abrir Propuestas > Responder para aceptar, sugerir cambios con un mensaje o rechazar. Las aceptadas aparecen en Citas y se consideran para la cuenta regresiva. Las pendientes quedan identificadas en el Calendario y no adelantan el contador. Ella puede editar y reenviar una propuesta cuando está pendiente, rechazada o con cambios sugeridos, no cuando está aceptada o realizada.
- Los permisos de Supabase impiden que ella cree sorpresas administrativas, se autoconfirme o modifique propuestas de otra persona.

## 1. Primer inicio en Windows (demostración)
1. Descomprime el ZIP. Abre PowerShell dentro de la carpeta `nuestro2027` (donde está package.json).
2. Usa Node.js 24 LTS actualizado.
3. Ejecuta:

```powershell
node -v
npm install
Copy-Item .env.example .env.local
npm run dev
```

Abre http://localhost:3000 en el navegador. La demostración trae doce propuestas de ejemplo y permite cambiar entre Tú y Ella desde la barra superior. Los cambios se guardan únicamente en localStorage de este navegador. No son datos compartidos ni una autenticación real. No uses datos sensibles en la demo ni la publiques.

En esta versión las fechas y etiquetas se muestran en hora de Bolivia (UTC-4).

## 2. Conectar Supabase para usarlo en pareja
Crea un proyecto Supabase **nuevo y exclusivo**, nunca el de Dental o POS.

1. En Supabase abre SQL Editor y ejecuta todo el archivo `supabase/setup.sql`. Crea tablas members y entries, políticas RLS y el bucket privado our-photos. No contiene DROP TABLE, TRUNCATE ni borrado de registros. Vuelve a ejecutar solo en la base dedicada.
2. En Authentication > Users crea dos cuentas usando correos conocidos y contraseñas únicas. Confirma sus cuentas según tu configuración. Deshabilita el registro público en Authentication > configuración de correo si no lo necesitas. El sistema no permite acceso a usuarios que no existan en members.
3. Copia el UUID de cada cuenta. En SQL Editor ejecuta (reemplaza ambos UUID):

```sql
insert into public.members (id, role)
values
  ('UUID_DE_TU_CUENTA', 'admin'),
  ('UUID_DE_SU_CUENTA', 'partner');
```

No uses los textos UUID_DE_TU_CUENTA literalmente. No compartas contraseñas por el código ni GitHub.

4. En Settings/API Keys o Connect busca la URL del proyecto y clave pública (publishable/anon). Edita `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=TU_CLAVE_PUBLICA
NEXT_PUBLIC_DEMO_MODE=false
```

No uses la clave service_role. No se requiere DATABASE_URL. Reinicia npm run dev después de editar variables.

5. Configura los dos correos privados indicados al inicio, abre la misma dirección en dos navegadores distintos e inicia sesión con la contraseña de cada cuenta. El administrador crea sorpresas, cartas, regalos y preparativos; la pareja puede responder, sugerir lugares, compartir mensajes y recuerdos. Las sorpresas no publicadas o programadas para el futuro no se devuelven desde la API a la pareja. Los datos de la demo no se migran automáticamente. Crea nuevas experiencias reales.

## 3. Primeras experiencias
- Administración > Personalizar pareja: escribe el nombre cariñoso de ella, dedicatoria y fecha de inicio de la relación.
- Administración > Crear cita: nombre, fecha, lugar, mensaje, foto opcional, fecha de desbloqueo, estado y modo de sorpresa.
- Modo completo: comparte información completa cuando se desbloquea.
- Modo pista: solo conserva el título y pista, sin lugar ni foto.
- Modo fecha: solo conserva el título y fecha, sin descripción, lugar ni foto. Usa un título genérico para no revelar la sorpresa y guarda los detalles reservados como preparativo privado.
- Ella puede elegir aceptar, recomendar restaurante/tour, cambiar fecha o no asistir; puede actualizar su respuesta.
- Marca la cita realizada desde su detalle (administrador): se reflejará en el resumen anual.
- En Recuerdos, Regalos, Citas, Deseos e Historia se puede subir una imagen JPG, PNG o WebP de hasta 5 MB en modo real (350 KB en demo). En modo real se usa el bucket privado y URLs firmadas de diez minutos. Si cancelas un formulario después de cargar una foto, el archivo puede seguir en Storage; desde Supabase podrás borrar archivos huérfanos manualmente.

## 4. Desplegar en Vercel
1. Crea un repositorio GitHub privado y sube el contenido completo del proyecto. No subas .env.local, node_modules ni .next.
2. Importa el repositorio en Vercel como Next.js. Root Directory: raíz del proyecto.
3. Agrega las tres variables de entorno de Supabase (DEMO_MODE=false) y los dos correos privados indicados en la sección V1.3. Vercel no necesita un segundo backend.
4. Publica; luego verifica con ambas cuentas. La conexión debe funcionar con HTTPS.
5. Desde el navegador móvil puedes añadir la web a la pantalla de inicio si tu navegador lo permite (manifest e iconos incluidos; no hay servicio offline ni push nativo).

## 5. Comandos de validación
```powershell
npm run typecheck
npm test
npm run build
npm run start
```

npm install instala las dependencias; npm ci reproduce las versiones del package-lock.json. No subas contraseñas ni datos a GitHub.

## 6. Qué contiene esta versión
- Inicio romántico, cuenta regresiva y contador de tiempo juntos.
- Calendario 2027 y navegación por año.
- Experiencias, tres modos de sorpresa, lugar, mapa y confirmación de citas.
- Lista de deseos, cartas programadas, regalos, historial y buzón.
- Álbum con fotografías privadas en modo real.
- Resumen anual, panel de administración y presupuesto privado en BOB.
- Notificaciones internas que se actualizan aproximadamente cada 30 segundos mientras la app está abierta.
- Autenticación Supabase, RLS para pareja/admin y API integrada.
- Diseño responsive y manifest para pantalla de inicio.

## 7. Alcance y seguridad de esta versión
No incluye envío externo WhatsApp/email/push, pagos ni reservas automáticas con restaurantes, app nativa ni sincronización offline. Las notificaciones son una bandeja interna. No incluye un sistema de backups dedicado. Las fotos y datos sensibles dependen de la correcta configuración RLS de Supabase; realiza pruebas con cuentas separadas antes de almacenar información personal. Las URLs firmadas permiten acceso temporal a quien las posea durante su vida útil. El resumen anual es una vista dentro de la aplicación, no una película automática. La interfaz permite personalizar el texto principal sin requerir cambios de código.

## Validación V1.1
- TypeScript, siete pruebas de modelo y compilación de producción correctos.
- Prueba automatizada en Chromium: tema claro/oscuro, menú plegable, navegación móvil (390 px), año compacto, envío, cambios, reenvío y aceptación de propuestas; persistencia del tema y API sin sesión rechazada.
- Se validó la migración sobre una base PostgreSQL local con esquemas auth/storage simulados, conservando una cita anterior, repitiendo la migración y comprobando las restricciones por rol.
- Queda pendiente probar el acceso con las dos cuentas reales, las fotos y políticas en tu proyecto Supabase y en teléfonos físicos.

## Validación V1.3
- TypeScript, 13 pruebas automatizadas y compilación de producción correctos.
- Chromium: acceso directo desde la raíz en modo demo, ambas contraseñas, mostrar/ocultar, error, tema oscuro, móvil de 390 px y persistencia de sesión.
- Integración con Supabase Auth simulado: acceso realista con ambos roles desde la misma URL, rechazo de clave incorrecta y ambigua, cierre de sesión, persistencia, límite HTTP 429 tras ocho intentos y contador visible. Los correos ficticios de la prueba no aparecieron en el JavaScript público.
- Pendiente: conexión con tus cuentas reales de Supabase y despliegue en Vercel.

## Validación V1.4
- 19 pruebas de modelo y acceso aprobadas; typecheck y compilación de producción aprobados.
- Chromium móvil simulado (390 px): crear cita con dos fotografías, cambiar portada, abrir galería, avanzar fotos, verificar enlaces de Maps y ruta, cerrar galería, cambiar a tema oscuro, recargar y conservar datos de demo.
- PostgreSQL emulado localmente (PGlite): migración repetida sin perder una cita anterior ni su imagen; lectura RLS de portada y foto adicional para la pareja cuando la cita está publicada y rechazo cuando está programada. Se verificó la restricción de ubicación/fotos en modo sorpresa.
- Pendiente: comprobar subida real de varias fotos, despliegue en tu Supabase/Vercel y apertura de Google Maps en teléfonos físicos.

## Validación V1.5
- 23 pruebas automatizadas aprobadas, typecheck y compilación de producción correctos.
- En Chromium con pantalla móvil de 390 px se probó acceso administrador, configurar fecha real, crear recuerdo con dos fotos (incluida una PNG superior al límite de demo reducida a JPG), navegación de fotos y pausa, abrir detalle, cambiar a ella, celebración el 29, acceso al álbum, modo oscuro y persistencia tras recargar.
- Las pruebas de calendario cubren medianoche de Bolivia, febrero normal y bisiesto, cambio de año y cálculo de meses acumulados. Las pruebas de selección excluyen fotos de registros privados, futuros o de otros tipos.
- Queda pendiente el despliegue real en tu Vercel y la subida real en tu proyecto Supabase; no se cambió el esquema de V1.4 ni la autenticación.

## Validación V1.6
- 27 pruebas automatizadas, typecheck y compilación de producción correctos.
- Chromium móvil de 390 px en demostración: plantilla de Año Nuevo, selección de fecha y hora 00:00 Bolivia, vista previa, guardado de borrador privado, sobre sin título ni texto visible en el perfil de ella; reloj simulado a las 23:59:59 y 00:00 del 1 de enero, apertura de carta, modo claro y oscuro.
- PGlite/PostgreSQL emulado: migración repetible, datos existentes conservados, RPC limitado a ID y fecha, borradores excluidos, acceso anónimo/no miembro rechazado, RLS protege el contenido hasta fecha y lo permite después.
- Pendiente: desplegar en Vercel y probar con los dos usuarios reales y la hora de Supabase de tu proyecto. No incluye notificaciones push ni mensajes automáticos fuera de la web.

## Validación V1.7
- 31 pruebas automatizadas, typecheck y compilación de producción aprobados.
- Chromium móvil de 390 px (modo demostración): vista previa de muestra y de carta en edición sin publicar; sobre sin título antes de medianoche; reloj simulado 23:59:59/00:00 Bolivia; celebración automática, apertura de sobre, lectura, cierre, persistencia del aviso tras recargar, reproducción manual, movimiento reducido y Escape.
- Chromium escritorio 1440 px: vista previa y lectura en modo oscuro, contenido desplazable, cierre y sin desbordamiento horizontal.
- Supabase RLS y RPC no se cambiaron respecto a V1.6. Pendiente: verificar en su proyecto real de Vercel y Supabase y en celulares físicos.

## Validación V2.0
- 34 pruebas automatizadas, TypeScript y compilación de producción aprobados.
- PostgreSQL emulado localmente (PGlite): instalación completa y migración repetida, roles separados, acceso anónimo/no miembro y lectura directa de respuestas bloqueados; retos futuros ocultos; cajas secretas; intentos, canjes y devoluciones idempotentes, rechazo de saldo insuficiente y pedido directo sin puntos.
- Chromium en móvil de 390 px: crear un reto como administrador; cambiar a ella; acertar tras un intento incorrecto; canjear; enviar solicitud libre de recarga; rechazar desde admin y devolver corazones; girar ruleta y abrir caja; recargar y confirmar saldo, modo oscuro y ausencia de desbordamiento horizontal.
- No se ha conectado a tu proyecto real de Supabase ni desplegado en tu Vercel. Aplica la migración, conserva tus variables y valida con ambas cuentas reales.

## Validación V2.1
- 37 pruebas automatizadas aprobadas, TypeScript y compilación de producción correctos.
- Chromium móvil de 390 px: biblioteca, búsqueda, opciones, copia al portapapeles, plantilla aplicada al formulario, confirmación y cancelación con Escape, revisión de respuesta personal, publicar juego y vale, acierto/error romántico, canje cancelado y confirmado, devolución de saldo desde administración, modo oscuro y ausencia de desbordamiento horizontal.
- Chromium escritorio de 1440 px: carta privada, cancelación de reemplazo de plantilla, aviso de guardado, eliminación cancelada y confirmada.
- No se modificaron los scripts SQL, rutas API ni políticas de acceso de la V2.0. Pendiente comprobar en tu propia instancia de Vercel/Supabase.

## Validación V2.2
- 40 pruebas automatizadas aprobadas, TypeScript y compilación de producción correctos.
- PostgreSQL emulado (PGlite): migración repetible sobre V2.1, carta anterior conservada, creación por ambos miembros, rechazo de autoaprobación y modificación de propuestas ajenas, cambios sugeridos y reenvío, aceptación y cierre; notificaciones de juegos disponibles, ocultación de juegos futuros y borradores, sobre sin contenido, lecturas persistentes y separadas, rechazo de acceso anónimo/no miembro.
- Chromium móvil de 390 px (modo demo): propuesta de administrador y cambios de ella, propuesta de ella y aceptación del administrador, avisos dirigidos, acceso directo a acertijo desde el aviso, marcar todos y recargar, saludo de Año Nuevo con reloj simulado a medianoche de Bolivia, sin desbordamiento horizontal.
- Pendiente aplicar y probar con las dos cuentas reales en Supabase/Vercel. No se realizó despliegue real.
