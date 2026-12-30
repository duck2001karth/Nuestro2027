# Nuestro 2027 · V1.2
Una aplicación privada para crear recuerdos en pareja, con Next.js Full Stack y TypeScript. Todo está en una sola carpeta: app, app/api, components, public, styles, lib, supabase y tests. No necesitas NestJS ni un segundo servidor. Usamos Supabase directamente mediante su SDK y RLS; Prisma no es necesario para esta versión.

## V1.2 — Acceso romántico y privado
La pantalla de entrada solicita únicamente la contraseña. Cada uno usa un enlace personal distinto que identifica su cuenta sin pedir correo ni selección de perfil. Supabase Auth continúa verificando las credenciales y el rol se comprueba en la tabla members. No se requieren tablas nuevas ni migraciones para actualizar desde V1.1.

### Actualización desde V1.1
1. Conserva tu `.env.local`, datos de Supabase y carpeta `.git`; reemplaza el código por el nuevo ZIP.
2. Ejecuta `npm install`.
3. Si quieres probar sin Supabase, conserva el modo demo y dentro de la app pulsa «Probar acceso romántico». La contraseña de prueba (solo demo) es 2027. También puedes abrir `http://localhost:3000/#acceso=demo-ella` o `http://localhost:3000/#acceso=demo-tu`.
4. Si ya conectaste Supabase, agrega cuatro variables privadas a `.env.local` sin cambiar las tres anteriores. Los correos corresponden exactamente a las dos cuentas creadas en Authentication > Users y asociadas a members.
5. Genera dos códigos diferentes, una sola vez, con `npm run access:codes`. Copia sus valores a las variables correspondientes. No ejecutes el comando cada vez que inicies; cambia los códigos solamente si deseas reemplazar los enlaces.

```dotenv
ROMANTIC_ADMIN_EMAIL=tu-correo-real
ROMANTIC_PARTNER_EMAIL=correo-real-de-ella
ROMANTIC_ADMIN_CODE=CODIGO_ALEATORIO_ADMIN
ROMANTIC_PARTNER_CODE=CODIGO_ALEATORIO_PAREJA
```

**No** agregues NEXT_PUBLIC_ a estas cuatro variables. No almacenes contraseñas de usuarios en .env, GitHub ni código. Los códigos de enlace no son las contraseñas de Supabase.

6. Reinicia `npm run dev`. Los enlaces locales serán:

- Tú: `http://localhost:3000/#acceso=CODIGO_ALEATORIO_ADMIN`
- Ella: `http://localhost:3000/#acceso=CODIGO_ALEATORIO_PAREJA`

Reemplaza cada marcador por su código real. En Vercel usa tu dominio real HTTPS y los mismos fragmentos. Comparte únicamente el enlace que corresponde a cada persona por un medio privado. La primera vez que se abre el enlace, la aplicación lo retira de la barra de direcciones; tras iniciar sesión correctamente guarda el identificador de acceso en ese navegador para que se pueda regresar al dominio sin volver a escribirlo. No recuerda contraseñas por su cuenta; la sesión se conserva con el SDK de Supabase. Al cerrar sesión cada persona debe escribir nuevamente su contraseña. Si cambia de dispositivo o borra el almacenamiento del navegador, abre nuevamente su enlace.

7. En Vercel agrega las cuatro variables privadas en Settings > Environment Variables, además de las tres públicas de conexión (siete en total), y realiza un nuevo despliegue. No publiques el enlace ni los códigos en GitHub. No se requieren service_role ni claves secretas de Supabase.

La aplicación comprueba el rol real de Supabase; un enlace de administrador no otorga permisos por sí mismo. Usa contraseñas únicas y fuertes; Supabase mantiene sus límites de autenticación. Los tokens de sesión se gestionan con el SDK existente. Los correos no se solicitan ni se incluyen en la configuración pública del frontend; el SDK puede contener los datos de la propia cuenta una vez autenticada. El enlace no sustituye la contraseña y se puede revocar rotando su código (las sesiones que ya iniciaron no se cierran automáticamente).

## Actualizar desde V1.0 (sin perder datos)
1. Detén el servidor. Extrae el nuevo ZIP en una carpeta aparte y copia o reemplaza el código del proyecto anterior, conservando tu `.env.local`, tu repositorio `.git` y datos de Supabase. No borres el localStorage del navegador si quieres conservar la demo.
2. Si ya usas Supabase real, ejecuta **solo** `supabase/upgrade-v1.1.sql` en SQL Editor de la base de Nuestro 2027 antes de iniciar el nuevo código. El script añade un campo, amplía los tipos y ajusta permisos; no elimina registros ni tablas. Si todavía no configuraste Supabase, ejecuta `supabase/setup.sql` cuando lo conectes.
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

5. Configura las cuatro variables privadas de acceso V1.2 indicadas al inicio y abre cada enlace personal en un navegador diferente. Inicia sesión con su contraseña. El administrador crea sorpresas, cartas, regalos y preparativos; la pareja puede responder, sugerir lugares, compartir mensajes y recuerdos. Las sorpresas no publicadas o programadas para el futuro no se devuelven desde la API a la pareja. Los datos de la demo no se migran automáticamente. Crea nuevas experiencias reales.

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
3. Agrega las tres variables de entorno de Supabase (DEMO_MODE=false) y las cuatro variables privadas indicadas en la sección V1.2. Vercel no necesita un segundo backend.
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

## Validación V1.2
- TypeScript, diez pruebas automatizadas y compilación de producción correctos.
- Pruebas en Chromium de modo claro/oscuro, campo único, botón mostrar/ocultar contraseña, error por contraseña incorrecta, navegación por enlace y vista móvil de 390 px.
- Integración simulada de Supabase Auth: rechazo de códigos y contraseñas incorrectos, acceso administrador y pareja, cambio de enlace sin conservar el acceso anterior, salida y persistencia del enlace. Se verificó que los valores privados ficticios de la prueba no aparecieran en los archivos JavaScript del navegador.
- Pendiente: autenticación con las dos cuentas reales de tu proyecto y despliegue en Vercel.
