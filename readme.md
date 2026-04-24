# Sistema de Detección y Bloqueo de Contenido Abusivo

## Proyecto Académico - Escuela Politécnica Nacional
**Desarrollo de un prototipo para bloquear contenido abusivo en plataformas educativas en línea**

---

## 📋 Descripción General

Este sistema bloquea temporalmente el acceso a la plataforma infractora cuando detecta contenido abusivo mientras el usuario escribe en plataformas educativas:
- **Violencia**: Bloqueo inmediato al primer mensaje violento detectado
- **Sexismo**: Bloqueo después de 5 mensajes sexistas acumulados
- **Registro completo**: Todas las acciones quedan registradas en base de datos para auditoría

Etiquetas que devuelve el servidor:
- `No Offensive`
- `Humor and Offensive Comments`
- `Sexism`
- `Violence`

---

## ⚙️ Cómo Funciona

El bloqueo se realiza **directamente desde la extensión del navegador** usando la API nativa `chrome.declarativeNetRequest`. No requiere permisos de administrador, no modifica el sistema operativo y es compatible con todos los navegadores basados en Chromium (Chrome, Edge, Brave, Opera, Vivaldi).

1. **Detección**: La extensión monitorea los mensajes escritos en las plataformas soportadas
2. **Clasificación**: El texto se cifra (AES-256) y se envía al servidor local para clasificación
3. **Acción**: Si se cumplen las reglas, la extensión bloquea únicamente el dominio infractor
4. **Bloqueo**: Se crea una regla `declarativeNetRequest` que bloquea navegación al dominio + se redirigen los tabs abiertos a `about:blank`
5. **Auditoría**: Todas las acciones se registran en la base de datos del servidor

### Reglas de bloqueo
- Solo se bloquea el **dominio específico** donde ocurrió la infracción (no todo el internet)
- Se pueden bloquear varios dominios simultáneamente
- El bloqueo persiste hasta que el supervisor introduce la contraseña en el popup

---

## 🔧 Requisitos Previos

### 1. Sistema Operativo
- Windows, macOS o Linux (no se requieren permisos de administrador)

### 2. Software
- Python 3.10+ con entorno virtual configurado
- Node.js 16+ (para compilar la extensión)
- Navegador basado en Chromium (Chrome, Edge, Brave, Opera, Vivaldi)

---

## 📦 Instalación

### Paso 1: Configurar el Servidor Python

```powershell
# Navegar al directorio del proyecto
cd "C:\Users\ariel.morales\Documents\UiPath\AutoConsultaPrecios\Aplicacion"

# Activar el entorno virtual
.\.venv\Scripts\Activate.ps1

# Instalar dependencias (si no están instaladas)
pip install flask transformers torch psutil pycryptodome

# Iniciar el servidor
python server.py
```

El servidor debe estar corriendo en `http://localhost:5000`

#### Nota sobre el tokenizer (primer arranque)
El servidor carga el modelo local desde `./modelo_local`. Si faltan archivos del tokenizer en esa carpeta, el servidor **descargará** un tokenizer base (por defecto `dccuchile/bert-base-spanish-wwm-cased`) y lo guardará en `./modelo_local`.

- **Arranca el servidor al menos una vez con internet disponible** para que el tokenizer pueda descargarse si hace falta.
- Puedes cambiar el tokenizer con la variable de entorno `TOKENIZER_MODEL`.

### Paso 2: Compilar la Extensión

```powershell
# Navegar a la carpeta de la extensión
cd extension-social

# Instalar dependencias
npm install

# Compilar la extensión
npm run build
```

### Paso 3: Cargar la Extensión en el navegador

1. Abrir Chrome / Edge / Brave / Opera / Vivaldi
2. Navegar a la página de extensiones (ej. `chrome://extensions/`, `edge://extensions/`)
3. Activar **"Modo de desarrollador"**
4. Clic en **"Cargar extensión sin empaquetar"**
5. Seleccionar la carpeta: `extension-social` (la que contiene `manifest.json`)

> Importante: `npm run build` genera los bundles en `extension-social/dist/`, pero el navegador debe cargar la carpeta raíz porque ahí están `manifest.json`, `popup.html`, `options/`, `icons/`, etc.

> Después de cualquier cambio en `src/`, ejecutar `npm run build` y pulsar **"Actualizar"** en la página de extensiones.

---

## 🚀 Uso del Sistema

### Funcionamiento Automático

1. **Activar la extensión**: Usar el interruptor en el popup de la extensión
2. **Navegar**: Ingresar a las plataformas educativas soportadas
3. **Escribir**: El sistema monitorea automáticamente los mensajes
4. **Notificaciones**: Se muestran alertas sobre el nivel de agresividad detectado

### Plataformas monitoreadas

| Plataforma | Dominios |
|---|---|
| EPN | `*.epn.edu.ec` |
| Moodle | `moodle.epn.edu.ec` |
| Microsoft Teams | `teams.microsoft.com`, `teams.cloud.microsoft` |
| Google Meet | `meet.google.com` |
| Google Classroom | `classroom.google.com` |
| Zoom | `*.zoom.us` |

### Bloqueo de dominio

Cuando se detecta contenido que cumple las reglas:

1. Aparece una **alerta con cuenta regresiva** en la página infractora
2. La extensión crea una **regla de bloqueo** para el dominio usando `chrome.declarativeNetRequest`
3. Todos los tabs abiertos del dominio infractor se redirigen a `about:blank`
4. Se muestra una **notificación del navegador**
5. El popup de la extensión muestra la sección de desbloqueo

> No se requieren permisos de administrador. El bloqueo es solo a nivel del navegador.

### Desbloquear manualmente

Desde el **popup de la extensión** (clic en el ícono):

1. Introducir la contraseña de supervisor
2. Pulsar **"Desbloquear"** o presionar `Enter`
3. Se eliminan todas las reglas de bloqueo activas

> Contraseña actual: `P@ssw0rd` (definida en `extension-social/src/background.js`). Cambiarla antes de un entorno real.

---

## 🔌 Endpoints del Servidor (HTTP)

Base URL: `http://localhost:5000`

- `GET /get-mac` → Devuelve `{ mac, macs }`.
- `POST /register-device` → Registra/actualiza dispositivo.
  - Registro inicial: `{ deviceId, encryptionKey }`
  - Actualización de plataformas: `{ deviceId, platforms }`
- `POST /classify` → Clasifica texto cifrado.
  - Body: `{ text: <hex>, iv: <hex>, platform, deviceId }`
  - Response: `{ level, probability }`
- `POST /block-internet` → Registra el bloqueo en la base de datos (solo auditoría; el bloqueo real lo ejecuta la extensión).
  - Body opcional: `{ deviceId, reason }`
- `POST /unblock-internet` → Registra el desbloqueo en la base de datos (solo auditoría).
  - Body opcional: `{ deviceId, reason }`
- `POST /reset-counter` → Resetea un contador interno del servidor.

---

## 📊 Auditoría y Logs

### Base de Datos SQLite: `logs.db`

#### Tabla: `devices`
Registra dispositivos y su llave de cifrado (persistente):
- `device_id`: ID del dispositivo
- `encryption_key`: clave AES en hex (se usa para descifrar lo que envía la extensión)
- `platforms_json`: plataformas reportadas por la extensión
- `registered_at`, `updated_at`

#### Tabla: `firewall_actions`
Registra todas las acciones de bloqueo/desbloqueo:
- `action`: "BLOCK" o "UNBLOCK"
- `device_id`: ID del dispositivo que originó la acción
- `reason`: Razón del bloqueo (ej: "Contenido violento detectado")
- `timestamp`: Fecha y hora
- `success`: 1 si exitoso, 0 si falló
- `error_message`: Mensaje de error si hubo fallo

#### Tabla: `logs`
Registra todos los mensajes clasificados:
- `mac`: Dirección MAC del servidor
- `device_id`: ID del dispositivo
- `platform`: Plataforma (Moodle, Teams, etc.)
- `message`: Mensaje original **descifrado** (el cifrado es en tránsito entre extensión → servidor)
- `classification`: Resultado (No Offensive, Sexism, Violence, etc.)
- `salt`: Salt aleatorio usado para el hash
- `hash`: Hash SHA-256 para verificar integridad

---

## 🔒 Seguridad y Consideraciones

### ✅ Aspectos Seguros
- **Transparente**: Usuario es notificado de cada acción con alerta visual y cuenta regresiva
- **Sin permisos de administrador**: Opera únicamente dentro del navegador
- **Bloqueo selectivo**: Solo bloquea el dominio infractor, no todo el internet
- **Auditable**: Todo queda registrado en la base de datos del servidor local
- **Reversible**: Puede desbloquearse desde el popup con contraseña de supervisor
- **Sin ofuscación**: Código claro, documentado y compilado con Webpack
- **Cifrado de mensajes**: El texto se cifra con AES-256 antes de enviarse al servidor

### ⚠️ Consideraciones Importantes

1. **Contraseña de desbloqueo**:
   - Actualmente hardcodeada como `P@ssw0rd` en `extension-social/src/background.js`
   - Cambiarla antes de cualquier despliegue en un entorno real

2. **Bloqueo a nivel de navegador**:
   - Solo afecta el navegador donde está instalada la extensión
   - El acceso desde otros navegadores o aplicaciones no se ve afectado

3. **Educación del Usuario**:
   - Explicar claramente el propósito del sistema
   - Obtener consentimiento informado para uso académico

4. **Uso Académico**:
   - Este sistema es para DEMOSTRACIÓN EDUCATIVA
   - Debe usarse en entorno controlado
   - Para producción, considerar soluciones empresariales

---

## 🐛 Solución de Problemas

### La extensión no clasifica texto

- Verificar que el servidor esté corriendo: `curl http://localhost:5000/get-mac`
- Verificar que la extensión esté activada (interruptor en el popup)
- Abrir la consola del service worker en `chrome://extensions/` → "Vista de service worker" y revisar errores

### El bloqueo no se aplica

- Confirmar que la extensión tiene el permiso `declarativeNetRequest` (visible en `chrome://extensions/`)
- Recompilar con `npm run build` y recargar la extensión
- Revisar la consola del service worker para mensajes de error

### No se puede desbloquear

- Asegurarse de que el servidor esté corriendo (lo necesita para registrar el desbloqueo)
- Verificar la contraseña: actualmente es `P@ssw0rd`
- Si nada funciona: deshabilitar y volver a habilitar la extensión desde `chrome://extensions/`

### El servidor no responde

```powershell
# Verificar que el servidor esté corriendo
curl http://localhost:5000/get-mac

# Revisar la consola donde se ejecutó python server.py
```


---

## 📝 Ejemplos de Requests

### POST `/register-device`
Registro inicial (cuando se instala la extensión):
```json
{
  "deviceId": "device-uuid-here",
  "encryptionKey": "<hex-64>"
}
```

Actualización de plataformas (cuando se exportan logs/opciones):
```json
{
  "deviceId": "device-uuid-here",
  "platforms": ["Moodle", "Microsoft Teams"]
}
```

### POST `/classify`
Clasificación de texto cifrado (lo envía la extensión):
```json
{
  "text": "<ciphertext-hex>",
  "iv": "<iv-hex>",
  "platform": "Moodle",
  "deviceId": "device-uuid-here"
}
```

### POST `/block-internet`
Registra el bloqueo en la base de datos (el bloqueo real lo gestiona la extensión):
```json
{
  "deviceId": "device-uuid-here",
  "reason": "Contenido violento detectado"
}
```

### POST `/unblock-internet`
Registra el desbloqueo en la base de datos:
```json
{
  "deviceId": "device-uuid-here",
  "reason": "Desbloqueo manual por administrador"
}
```

---

## 👥 Equipo del Proyecto

- **Estudiante**: Ariel Alexander Morales Viracocha (Extensión), Sonia Elizabeth Silva Herrera (Servidor), Johan Sebastian Illicachi Manzano (Modelo de clásificación), Andrea Damarys Oña Calahorrano (Análisis de datos)
- **Profesor**: Patricio Xavier Zambrano Rodríguez
- **Institución**: Escuela Politécnica Nacional

---

## 📄 Licencia y Uso Académico

Este proyecto es parte de un trabajo de integración curricular con fines **exclusivamente académicos**. 

**Uso permitido**:
- Demostración en entorno educativo controlado
- Investigación académica
- Documentación de tesis

**No permitido**:
- Uso en producción sin supervisión adecuada
- Distribución sin autorización
- Uso malicioso o invasivo de privacidad

---

## 📚 Referencias

- [Chrome declarativeNetRequest API](https://developer.chrome.com/docs/extensions/reference/declarativeNetRequest/)
- [Chrome Extensions — Manifest V3](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [Chrome Storage API](https://developer.chrome.com/docs/extensions/reference/storage/)
- [CryptoJS](https://cryptojs.gitbook.io/docs/)

> Para documentación técnica detallada de la extensión dirigida a desarrolladores, ver [extension-social/DOCUMENTACION.md](extension-social/DOCUMENTACION.md).

---

**Fecha de última actualización**: Febrero 18, 2026
