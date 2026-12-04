# Backend: configuración y contratos

Backend App Router para runtime Node.js, sin dependencias adicionales. No modifica UI ni incluye el proyecto Next.js. Solo funciona con almacenamiento local persistente en **un único proceso Node**; no admite múltiples réplicas, workers, serverless efímero ni escritura concurrente entre procesos. Realiza copias de seguridad cifradas y conserva la clave fuera de ellas.

## Variables de entorno

- `BACKEND_ENCRYPTION_KEY`: obligatoria, 32 bytes aleatorios como 64 dígitos hexadecimales. Ejemplo de generación: `openssl rand -hex 32`. Perderla impide recuperar los datos; cambiarla sin migración no rota los datos.
- `ADMIN_SETUP_TOKEN`: secreto aleatorio de al menos 32 caracteres, requerido para la primera configuración; retíralo después. Mantenerlo secreto y transmitirlo exclusivamente por HTTPS.
- `APP_ORIGIN`: origen público exacto sin barra final, HTTPS obligatorio excepto localhost/127.0.0.1/::1 en HTTP. Es imprescindible para mutaciones y OAuth.
- `BACKEND_DATA_FILE`: ruta opcional del archivo cifrado; predeterminado `.backend-data/state.enc`. Debe estar en un volumen privado persistente, fuera del directorio público y fuera del control de versiones. Archivo 0600, directorio nuevo 0700. Si el archivo desaparece, el sistema queda sin configurar: no conserves `ADMIN_SETUP_TOKEN` en producción tras inicializar.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: credenciales de cliente OAuth web. Registra exactamente `APP_ORIGIN/api/drive/callback` como URI de redirección. Google solicita `drive.file` y acceso offline.
- `APKCUBE_API_KEY`: clave de API APKCube requerida para la fuente `apkcube`; cada búsqueda consume un crédito.
- `BACKEND_DEMO=true`: activa explícitamente datos ficticios de catálogo y simulación de guardado. La configuración sigue siendo obligatoria; búsqueda y guardado están disponibles a visitantes. Nunca se activa automáticamente como fallback.

El estado está cifrado mediante AES-256-GCM con IV aleatorio y escritura mediante archivo temporal y rename. Contraseñas con scrypt y sal aleatoria; sesiones aleatorias, almacenadas por hash SHA-256 y caducidad de 8 horas. La cookie es HttpOnly, SameSite=Lax y Secure bajo HTTPS. La configuración requiere secreto y es de un solo uso mientras el estado persista. Las mutaciones requieren cabecera `Origin` exactamente igual a `APP_ORIGIN`; el callback OAuth valida state aleatorio, PKCE, sesión y caducidad. No se devuelve el refresh token al navegador.

**Protección operacional obligatoria:** implanta límites de frecuencia y protección contra fuerza bruta en un proxy de confianza, especialmente en setup/login, y límites de concurrencia/recursos para descargas. Hay límites globales por proceso de 10 logins, 60 búsquedas y 5 guardados por minuto, y una sola descarga concurrente; no identifican usuarios y permiten denegación de servicio, ni sustituyen límites en proxy. No hay recuperación de contraseña, revocación global, registro de auditoría, o control de acceso multiusuario. No expongas directamente el servicio sin esos controles. El proceso realiza scrypt síncrono y puede bloquear el event loop bajo carga. El archivo no debe ser accesible a otros usuarios del host. Restringe logs y evita incluir secretos o códigos OAuth en ellos.

## API

JSON UTF-8; errores `{ "error": "mensaje" }` con estado HTTP apropiado. Respuestas no almacenables en caché. Todos los POST requieren `Origin`, incluso logout. En navegador usar peticiones same-origin y cookie; no hay CORS abierto.

| Método y ruta | Solicitud | Respuesta |
|---|---|---|
| GET `/api/admin/status` | — | `{configured, authenticated, driveConnected, demo}` booleanos |
| POST `/api/admin/setup` | `{setupToken,username,password}`; usuario 3–64 caracteres alfanuméricos, punto, guion o guion bajo; contraseña mínimo 12 caracteres, máximo 1024 bytes | `{configured:true}`; 409 si ya configurado |
| POST `/api/admin/login` | `{username,password}` | `{authenticated:true}` y cookie de sesión |
| POST `/api/admin/logout` | — | `{authenticated:false}` y borra cookie |
| GET `/api/catalog?q=...&source=aptoide` | Público, sin requerir configuración previa; `q` 2–100 caracteres (vacío lista destacados); sin `source` combina F-Droid y Aptoide; `source` opcional: `aptoide`, `fdroid` o `apkcube` | `{demo,source,items:[{id,name,description,downloadUrl}]}`; hasta 20 resultados por fuente (40 combinados); F-Droid incluye URL de la versión recomendada si hay metadatos válidos; Aptoide devuelve null |
| POST `/api/drive/connect` | Autenticado | `{url}`; navegar a la URL devuelta para autorizar Google |
| GET `/api/drive/callback` | Redirección de Google con `code` y `state` | Redirección 303 a `/?drive=connected`, o JSON de error |
| POST `/api/drive/save` | Público tras configurar; `{url}` | `{demo:false,saved:true,file:{id,name,size}}`, o demo `{demo:true,saved:false,message}` |

La búsqueda Aptoide y la búsqueda F-Droid dependen de servicios externos y pueden fallar o cambiar sin aviso. APKCube solo proporciona resultados de búsqueda, no URLs de descarga. Para F-Droid se consulta `https://f-droid.org/api/v1/packages/<id>`: el identificador debe tener segmentos de paquete válidos, `packageName` debe coincidir y `suggestedVersionCode` debe ser un entero positivo presente en `packages`. Se construye `https://f-droid.org/repo/<id>_<versionCode>.apk`; si falla la consulta individual, el resultado conserva `downloadUrl:null`. El guardado acepta esa URL exacta, vuelve a consultar metadatos oficiales y rechaza versiones distintas de la recomendada actual, incluso si la recomendación cambió después de la búsqueda. No se aceptan query, credenciales, puerto, fragmento ni URLs arbitrarias. Se resuelve DNS IPv4, se rechazan direcciones no públicas y se fija la conexión a la IP verificada; no se siguen redirecciones. La descarga tiene límite de 50 MiB, 30 segundos de inactividad y un plazo absoluto de 120 segundos para la solicitud HTTPS después de resolver DNS; el plazo no cubre la resolución DNS ni las llamadas anteriores. Se comprueba la firma ZIP, no la firma criptográfica APK, ni malware, ni integridad contra metadatos oficiales. La subida carga el archivo en memoria, sin reintentos ni reanudación; una respuesta ambigua de Google podría dejar un archivo duplicado al reintentar. El modo demo no consulta metadatos, descarga ni sube y devuelve `saved:false`.

No se ha validado el flujo completo con credenciales reales de Google ni con un despliegue Next.js instalado. Verifica OAuth, acceso al volumen y proveedores en tu entorno antes de usarlo en producción.
