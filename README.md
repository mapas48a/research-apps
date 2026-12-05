# Research Apps

Proyecto inicial de catálogo Android construido con Next.js App Router, TypeScript y Tailwind CSS. Una instalación se configura con una cuenta de administrador y conecta una cuenta de Google Drive del servidor. Las personas visitantes no necesitan iniciar sesión para buscar o solicitar el guardado.

**Estado: prototipo, no listo para producción.** Lee las limitaciones y la configuración de seguridad en [BACKEND-NOTES.md](BACKEND-NOTES.md) antes de exponerlo a internet.

## Iniciar en modo de pruebas

Necesitas Node.js 20.9 o superior y npm.

```bash
npm install
cp .env.example .env.local
```

Genera dos valores independientes con `openssl rand -hex 32` y colócalos en `BACKEND_ENCRYPTION_KEY` y `ADMIN_SETUP_TOKEN` en `.env.local`. Mantén `BACKEND_DEMO=true` para probar sin subir nada. Inicia con:

```bash
npm run dev
```

Abre <http://localhost:3000>, entra en Administración y crea el usuario y la contraseña con el token de instalación. Inicia sesión después. El token es un secreto de instalación, no la contraseña del administrador.

## Conectar Google Drive

1. En Google Cloud, activa la API de Google Drive y configura la pantalla de consentimiento OAuth.
2. Crea credenciales OAuth de tipo aplicación web y añade `http://localhost:3000/api/drive/callback` como URI de redirección para desarrollo. En producción utiliza la URI HTTPS correspondiente a `APP_ORIGIN`.
3. Configura `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en `.env.local`, reinicia el servidor y conecta Drive desde Administración.
4. Para cargas reales establece `BACKEND_DEMO=false`. La aplicación solicita el alcance `drive.file` y conserva el token de renovación cifrado en el servidor.

Para una cuenta personal, puedes mantener el cliente OAuth externo en pruebas y añadir la cuenta del propietario como usuario de prueba. Esto no publica el Drive ni limita el acceso público a Research Apps. Google puede exigir verificación para otros usos y los tokens de prueba pueden caducar. Consulta la [guía de configuración de Google Drive](GOOGLE-DRIVE.md).

No incluyas credenciales en Git. `.gitignore` no deja de rastrear archivos ya versionados ni elimina secretos del historial. Revisa los archivos rastreados y el historial antes de publicar; revoca o rota cualquier secreto expuesto. Retira `ADMIN_SETUP_TOKEN` una vez inicializado el servidor y respalda la clave de cifrado por separado.

## Alcance actual

- Búsqueda en Aptoide, F-Droid y, con clave configurada, APKCube, sujeta a la disponibilidad y condiciones de sus servicios. No se ofrece el catálogo completo, solo resultados de búsqueda.
- Las aplicaciones de F-Droid con una versión recomendada disponible pueden descargarse o guardarse en Drive desde sus resultados. El guardado admite hasta 50 MiB y no comprueba firmas de APK ni malware. En demo no descarga ni sube archivos.
- Uptodown está disponible mediante un enlace de búsqueda externa, no como integración de API ni de Drive. Su sitio impone restricciones al acceso automatizado; consulta sus [condiciones](https://en.uptodown.com/aboutus/services) antes de implementar extracción.
- La búsqueda en APKCube requiere `APKCUBE_API_KEY` y consume créditos por petición, según su [API oficial](https://apkcube.com/api/v1/openapi.json). No se han implementado descargas desde Aptoide ni APKCube; la búsqueda autenticada de APKCube no se ha probado con una clave real.
- Una página web no puede descubrir las apps instaladas en Android ni instalar APK automáticamente. La lista de guardadas es temporal y no representa las aplicaciones instaladas ni actualizaciones del dispositivo.
- El flujo real con Google Drive necesita credenciales del propietario y todavía no se ha probado de extremo a extremo. Se requiere un proceso Node único con volumen privado persistente, no almacenamiento efímero ni múltiples réplicas.
- La búsqueda y el guardado son públicos tras la configuración: no hay control de acceso por visitante, que puede consumir el almacenamiento del Drive conectado. Los límites globales por proceso no sustituyen controles en un proxy. Antes de exponerlo se necesitan límites de tráfico y abuso, protección contra fuerza bruta, controles de cuota, verificación de integridad y una revisión de seguridad independiente.

## Comprobaciones

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

El proyecto usa licencia [MIT](LICENSE). Las habilidades de desarrollo se instalaron mediante `npx autoskills@latest`.
