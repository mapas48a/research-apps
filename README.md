# Apkoteca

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

Google puede exigir publicar o verificar la aplicación OAuth y añadir usuarios de prueba. No incluyas credenciales en Git. Retira `ADMIN_SETUP_TOKEN` una vez inicializado el servidor y respalda la clave de cifrado por separado.

## Alcance actual

- Búsqueda en Aptoide y F-Droid, sujeta a la disponibilidad y condiciones de sus servicios. No se ofrece el catálogo completo, solo resultados de búsqueda.
- El guardado requiere una URL directa de APK en `https://f-droid.org/repo/`, con tamaño máximo de 50 MiB. Aún no está conectado a la selección de resultados del catálogo y no comprueba firmas de APK ni malware. En demo no descarga ni sube archivos.
- APKCube **no está integrado**. Su [API oficial](https://apkcube.com/api/v1/openapi.json) requiere credenciales o pago. No se han implementado descargas desde Aptoide ni APKCube.
- Una página web no puede descubrir las apps instaladas en Android ni instalar APK automáticamente. La lista de guardadas es temporal y no representa las aplicaciones instaladas ni actualizaciones del dispositivo.
- El flujo real con Google Drive necesita credenciales del propietario y todavía no se ha probado de extremo a extremo. Se requiere un proceso Node único con volumen privado persistente, no almacenamiento efímero ni múltiples réplicas.
- Antes de exponerlo se necesitan límites de tráfico y abuso en un proxy, controles de cuota, verificación de integridad y una revisión de seguridad independiente. Un visitante puede consumir el almacenamiento del Drive compartido.

## Comprobaciones

```bash
npm run typecheck
npm run lint
npm run build
```

El proyecto usa licencia [MIT](LICENSE). Las habilidades de desarrollo se instalaron mediante `npx autoskills@latest`.
