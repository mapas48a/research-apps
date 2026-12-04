# Configurar Google Drive para Apkoteca

La persona administradora conecta una cuenta de Google una sola vez. Los visitantes no reciben sus credenciales ni necesitan una cuenta de Google. La aplicación guarda el token de renovación cifrado en el servidor.

## Configuración en Google Cloud

1. Abre [Google Cloud Console](https://console.cloud.google.com/) y crea o selecciona un proyecto.
2. En APIs y servicios, biblioteca, habilita **Google Drive API**.
3. En Google Auth Platform, configura la pantalla de consentimiento: nombre de la aplicación, correo de soporte y público. Para una cuenta personal usa el público externo y añade la cuenta de Google del propietario como usuario de prueba mientras la aplicación esté en pruebas.
4. En Clientes, crea un cliente OAuth de tipo **Aplicación web**. Añade la URI de redirección autorizada exacta `http://localhost:3000/api/drive/callback` para desarrollo. Si usas otro puerto o un dominio HTTPS cambia tanto esta URI como `APP_ORIGIN` para que coincidan.
5. Copia el ID y el secreto del cliente a `.env.local` en el servidor. No compartas el secreto, contraseña ni códigos de Google por chat y no subas el archivo a Git.

```dotenv
APP_ORIGIN=http://localhost:3000
GOOGLE_CLIENT_ID=tu-id-de-cliente
GOOGLE_CLIENT_SECRET=tu-secreto-de-cliente
BACKEND_DEMO=false
```

También debes configurar `BACKEND_ENCRYPTION_KEY` y `ADMIN_SETUP_TOKEN` como describe el [README](README.md). Reinicia `npm run dev` después de modificar variables. Abre la app, configura el administrador, inicia sesión y pulsa **Conectar Google Drive**. Autoriza el permiso solicitado. Se usa `drive.file`, no acceso total al Drive. Durante la primera prueba intenta guardar una aplicación pequeña desde F-Droid y comprueba que aparece en Drive.

Un proyecto OAuth externo en modo de pruebas puede tener limitaciones de expiración del token de renovación y necesitar volver a autorizar. Consulta [configuración de consentimiento de Google](https://developers.google.com/workspace/guides/configure-oauth-consent) y [credenciales OAuth](https://developers.google.com/workspace/guides/create-credentials). Para producción también pueden aplicar requisitos de verificación.

**Seguridad:** este proyecto es un prototipo. No lo expongas a internet sin controles de abuso, cuotas, protección contra fuerza bruta y almacenamiento persistente privado. Una cuenta de pruebas con archivos no sensibles es preferible durante el desarrollo.
