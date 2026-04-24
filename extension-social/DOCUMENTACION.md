# Documentación Técnica — Extensión "Entorno Digital Seguro"

> Documentación orientada al desarrollador que continúa el proyecto.  
> Manifest Version: **3** · Navegadores: Chrome, Edge, Brave, Opera, Vivaldi (todos los basados en Chromium)

---

## Índice

1. [Estructura de archivos](#1-estructura-de-archivos)
2. [Flujo general](#2-flujo-general)
3. [Plataformas soportadas](#3-plataformas-soportadas)
4. [Archivos fuente](#4-archivos-fuente)
   - [manifest.json](#41-manifestjson)
   - [background.js](#42-backgroundjs)
   - [contentScript.js](#43-contentscriptjs)
   - [popup.js / popup.html](#44-popupjs--popuphtml)
   - [options.js / options.html](#45-optionsjs--optionshtml)
5. [Estado en chrome.storage.local](#5-estado-en-chromestoragelocal)
6. [Sistema de mensajes internos](#6-sistema-de-mensajes-internos)
7. [Mecanismo de bloqueo de dominio](#7-mecanismo-de-bloqueo-de-dominio)
8. [Cifrado de mensajes](#8-cifrado-de-mensajes)
9. [Registro de logs](#9-registro-de-logs)
10. [Build y despliegue](#10-build-y-despliegue)
11. [Cómo agregar una nueva plataforma](#11-cómo-agregar-una-nueva-plataforma)
12. [Consideraciones importantes para MV3](#12-consideraciones-importantes-para-mv3)

---

## 1. Estructura de archivos

```
extension-social/
├── manifest.json               # Configuración de la extensión
├── popup.html                  # UI del popup (icono en la barra)
├── webpack.config.js           # Configuración de build
├── package.json
├── icons/
│   ├── icon1_Main.png
│   ├── icon2_Violence.png
│   └── icon3_Advertence.png
├── options/
│   ├── options.html            # Página de logs (historial de mensajes)
│   └── options.js              # Lógica de la tabla de logs
└── src/
    ├── background.js           # Service worker principal (lógica central)
    ├── contentScript.js        # Inyectado en las páginas monitoreadas
    ├── popup.js                # Lógica del popup
    └── crypto-js.min.js        # Biblioteca de cifrado (bundleada por webpack)
```

El código fuente en `src/` se compila con Webpack a `dist/`:

```
dist/
├── background.bundle.js
├── contentScript.bundle.js
└── popup.bundle.js
```

> **Importante:** solo editar los archivos en `src/`. Los archivos `dist/` son generados automáticamente.

---

## 2. Flujo general

```
Usuario escribe en una plataforma soportada
        ↓
contentScript.js detecta el texto (keyup Enter o clic en botón enviar)
        ↓
Envía mensaje { type: 'classifyText', text } → background.js
        ↓
background.js cifra el texto con AES-256 y lo envía al servidor Flask
        ↓
Servidor responde con { level, probability }
        ↓
background.js evalúa el nivel:
  - "No Offensive" / "Humor and Offensive Comments" → solo notificación
  - "Intolerance" → incrementa contador; si llega a 5 → bloquea dominio
  - "Violence" → bloquea dominio inmediatamente
        ↓
Si bloqueo:
  1. Muestra alerta con cuenta regresiva (6 s) en el tab infractor
  2. Agrega regla declarativeNetRequest para el dominio
  3. Redirige todos los tabs del dominio a about:blank
  4. Notifica al usuario vía chrome.notifications
  5. Reporta al servidor (solo auditoría)
```

---

## 3. Plataformas soportadas

Definidas en dos lugares que deben mantenerse sincronizados:

**`manifest.json` → `content_scripts.matches`**  
**`background.js` → función `getPlatform(url)`**

| Dominio | Etiqueta en logs |
|---|---|
| `*.epn.edu.ec` | EPN |
| `moodle.epn.edu.ec` | Moodle |
| `teams.microsoft.com` | Microsoft Teams |
| `teams.cloud.microsoft` | Microsoft Teams |
| `meet.google.com` | Google Meet |
| `classroom.google.com` | Google Classroom |
| `*.zoom.us` | Zoom |

Para agregar una nueva plataforma ver la sección [11](#11-cómo-agregar-una-nueva-plataforma).

---

## 4. Archivos fuente

### 4.1 `manifest.json`

Permisos declarados:

| Permiso | Uso |
|---|---|
| `storage` | Guardar estado, logs, claves, reglas de bloqueo |
| `notifications` | Alertas al usuario cuando se detecta contenido |
| `activeTab` | Acceder al tab activo para mostrar alertas |
| `scripting` | Inyección dinámica de scripts si fuera necesario |
| `tabs` | Consultar y redirigir tabs al bloquear |
| `declarativeNetRequest` | Crear/eliminar reglas de bloqueo de dominio |

`host_permissions`: solo `http://localhost:5000/*` y `http://127.0.0.1:5000/*` (servidor local).

---

### 4.2 `background.js`

Es el **service worker** central. En MV3, el service worker puede suspenderse entre eventos; por eso todo estado crítico se persiste en `chrome.storage.local` (no en variables en memoria).

#### Funciones principales

---

##### `ensureDeviceRegistration()`
Verifica si el dispositivo tiene `deviceId` y `encryptionKey` en storage. Si no, los genera y los registra en el servidor.

```js
// Retorna: { deviceId, encryptionKeyHex }
```

---

##### `classifyText(text, platform)`
Cifra el texto con AES-256 y lo envía al endpoint `POST /classify` del servidor.

```js
// Retorna: { level: string, probability: number } | null
// Niveles posibles: "No Offensive", "Humor and Offensive Comments", "Intolerance", "Violence"
```

Flujo interno:
1. Llama a `ensureDeviceRegistration()`
2. Genera un IV aleatorio de 16 bytes
3. Cifra con `CryptoJS.AES.encrypt`
4. Envía `{ text: encryptedHex, platform, deviceId, iv: ivHex }`

---

##### `blockInternet(reason, countdownSeconds, tabUrl)`
Bloquea el dominio extraído de `tabUrl`. Soporta múltiples dominios simultáneos.

**Parámetros:**
- `reason` — texto mostrado en la alerta y notificación
- `countdownSeconds` — segundos de cuenta regresiva antes del bloqueo (por defecto: `6`)
- `tabUrl` — URL completa del tab donde se detectó la infracción

**Lógica:**
1. Extrae el dominio base con `extractBaseDomain(tabUrl)`
2. Si el dominio ya está en `blockedRules` → retorna sin hacer nada (evita duplicados)
3. Envía mensaje `showBlockAlert` al tab activo para mostrar cuenta regresiva
4. Después del countdown:
   - Asigna un `ruleId` único (>= `BLOCK_RULE_BASE = 2000`)
   - Crea regla `declarativeNetRequest` con `urlFilter: ||dominio^` para `main_frame` y `sub_frame`
   - Acumula la regla en `blockedRules` en storage
   - Redirige todos los tabs del dominio a `about:blank` usando comparación por `hostname`
   - Llama a `updateContentScriptState()` para re-habilitar clasificación en otras plataformas

---

##### `unblockInternet(deviceId, reason)`
Elimina **todas** las reglas de bloqueo activas de una sola vez.

1. Lee `blockedRules` de storage
2. Extrae todos los `ruleId` y llama a `updateDynamicRules({ removeRuleIds })`
3. Limpia `blockedRules` y `internetBlocked` en storage
4. Llama a `updateContentScriptState()` para re-habilitar todos los content scripts

---

##### `getPlatform(url)` → `string`
Devuelve la etiqueta de plataforma según la URL, o `'Desconocida'` si no coincide.

---

##### `extractBaseDomain(url)` → `string`
Extrae el hostname de una URL y elimina el prefijo `www.`.

```js
extractBaseDomain("https://www.teams.cloud.microsoft/chat") // → "teams.cloud.microsoft"
```

---

##### `updateContentScriptState()`
Envía `{ type: 'updateState', enabled: isExtensionEnabled }` a **todos** los tabs abiertos, para sincronizar el estado de habilitación.

---

##### `saveLogEntry(platform, timestamp, message, aggressionLevel)`
Agrega una entrada al array `logs` en `chrome.storage.local`.

---

#### Listeners en background.js

**`chrome.runtime.onMessage`** — recibe mensajes de content scripts y popup:

| `message.type` | Acción |
|---|---|
| `toggleExtension` | Activa/desactiva la extensión globalmente |
| `unblockInternet` | Valida contraseña (`P@ssw0rd`) y llama a `unblockInternet()` |
| `classifyText` | Clasifica el texto, guarda log, ejecuta bloqueo si aplica |

**`chrome.tabs.onUpdated`** (línea 429) — intercepta navegaciones a dominios bloqueados que se sirven desde caché o service worker:

```js
// Se dispara en status === 'loading'
// Comprueba hostname contra todos los dominios en blockedRules
// Si coincide → chrome.tabs.update(tabId, { url: 'about:blank' })
```

> Esta capa es necesaria especialmente para Microsoft Teams, que tiene un service worker agresivo que evita la capa de red de `declarativeNetRequest`.

**`chrome.runtime.onInstalled`** — inicializa `deviceId`, `encryptionKey` y obtiene la MAC.

---

#### Contador de intolerancia (`intoleranceCount`)

```js
let intoleranceCount = 0;
chrome.storage.local.get(["intoleranceCount"], (r) => { intoleranceCount = r.intoleranceCount || 0; });
```

Se persiste en storage en cada incremento y reseteo para sobrevivir reinicios del service worker MV3. El bloqueo se activa cuando `intoleranceCount >= 5`.

---

### 4.3 `contentScript.js`

Se inyecta en todas las páginas de las plataformas declaradas en `manifest.json`.

#### Detección de texto enviado

El script detecta dos eventos:

**1. Tecla `Enter`** en un campo de texto válido:
```js
document.addEventListener('keyup', (event) => {
    if (event.key !== 'Enter') {
        lastTextContent = activeElement.textContent || activeElement.value || '';
    } else {
        sendTextForClassification(lastTextContent);
    }
});
```

**2. Clic en botón de envío:**  
Detecta botones cuyo texto visible, `aria-label` o `data-icon` coincida con patrones como `enviar`, `send`, `publicar`, `post`. Estos patrones se amplían dinámicamente con `MutationObserver` al detectar nuevos botones en el DOM.

#### `isMessageInput(element)` → `boolean`
Determina si el elemento activo es un campo de texto válido. Reconoce:
- `role="textbox"`
- `contenteditable`
- `<textarea>`
- `<input type="text|search|email">`

#### `showBlockAlert(reason, seconds)`
Muestra un overlay rojo en la página con cuenta regresiva antes de que se aplique el bloqueo. Se autodestruye al terminar el conteo o al hacer clic.

#### Mensajes recibidos desde background.js

| `message.type` | Acción |
|---|---|
| `updateState` | Actualiza la variable local `extensionEnabled` |
| `showBlockAlert` | Muestra el overlay de cuenta regresiva |

---

### 4.4 `popup.js` / `popup.html`

Interfaz del popup (icono en la barra del navegador).

**Estados:**
- **Sin bloqueo activo:** muestra solo "Protección activa" y el botón de logs
- **Con bloqueo activo:** muestra adicionalmente la sección de desbloqueo (`unlock-section`)

La visibilidad de la sección de desbloqueo se controla por `chrome.storage.local` → clave `internetBlocked`:

```js
chrome.storage.local.get(["internetBlocked"], (result) => {
    updateUnlockVisibility(result.internetBlocked === true);
});
chrome.storage.onChanged.addListener((changes) => {
    if (changes.internetBlocked) {
        updateUnlockVisibility(changes.internetBlocked.newValue === true);
    }
});
```

**Desbloqueo:** función `tryUnlock()` invocada por clic en el botón **o** por tecla `Enter` en el campo de contraseña. Envía `{ type: "unblockInternet", password }` al background.

> Contraseña actual: `P@ssw0rd` (hardcodeada en `background.js` línea ~340). Para cambiarla, modificar únicamente ese punto.

---

### 4.5 `options.js` / `options.html`

Página de historial de logs, accesible desde el popup mediante el botón "Ver logs".

- Lee el array `logs` de `chrome.storage.local` y lo renderiza en una tabla HTML
- Columnas: `deviceId`, `platform`, `timestamp`, `message` (truncado a 50 chars), `aggressionLevel`
- Al hacer clic en una fila muestra el mensaje completo en un `alert()`
- También hace un `POST /register-device` al servidor con las plataformas detectadas en los logs (para auditoría)

---

## 5. Estado en `chrome.storage.local`

| Clave | Tipo | Descripción |
|---|---|---|
| `deviceId` | `string` | ID único del dispositivo generado al instalar |
| `encryptionKey` | `string` (hex 64 chars) | Clave AES-256 para cifrar mensajes |
| `macAddress` | `string` | Dirección MAC obtenida del servidor |
| `extensionEnabled` | `boolean` | Si la extensión está activa globalmente |
| `internetBlocked` | `boolean` | Si hay al menos un dominio bloqueado actualmente |
| `blockedRules` | `Array<{ domain: string, ruleId: number }>` | Dominios bloqueados y sus IDs de regla |
| `intoleranceCount` | `number` | Contador acumulado de mensajes intolerantes (persiste entre reinicios) |
| `logs` | `Array<LogEntry>` | Historial de mensajes clasificados |

**Estructura de `LogEntry`:**
```js
{
    deviceId: string,
    macAddress: string,
    platform: string,       // "Microsoft Teams", "Moodle", etc.
    timestamp: string,      // toLocaleString()
    message: string,        // texto original (sin cifrar)
    aggressionLevel: string // nivel de clasificación
}
```

---

## 6. Sistema de mensajes internos

La comunicación entre piezas usa `chrome.runtime.sendMessage` / `chrome.runtime.onMessage`.

### contentScript → background

```js
// Clasificar texto
{ type: 'classifyText', text: string }
// Respuesta: { level: string, probability: number } | { error: string }
```

### popup → background

```js
// Desbloquear
{ type: 'unblockInternet', password: string }
// Respuesta: { success: boolean, error?: string }

// Activar/desactivar extensión
{ type: 'toggleExtension', enabled: boolean }
```

### background → contentScript

```js
// Sincronizar estado habilitado/deshabilitado
{ type: 'updateState', enabled: boolean }

// Mostrar alerta de bloqueo
{ type: 'showBlockAlert', reason: string, seconds: number }
```

---

## 7. Mecanismo de bloqueo de dominio

El bloqueo usa **tres capas** independientes para garantizar efectividad incluso ante caché y service workers:

### Capa 1 — Regla de red (`declarativeNetRequest`) · `background.js` líneas 260–270

```js
chrome.declarativeNetRequest.updateDynamicRules({
    addRules: [{
        id: newRuleId,          // >= 2000, único por dominio
        priority: 1,
        action: { type: 'block' },
        condition: {
            urlFilter: `||${domain}^`,   // sintaxis estándar de bloqueadores
            resourceTypes: ['main_frame', 'sub_frame']
        }
    }]
});
```

Intercepta la navegación **a nivel de red** antes de que el navegador realice la solicitud. Solo bloquea `main_frame` y `sub_frame` para no interrumpir llamadas API internas de páginas ya cargadas.

### Capa 2 — Redirección de tabs abiertos · `background.js` líneas 283–292

```js
chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
        const tabHostname = new URL(tab.url).hostname.toLowerCase();
        if (tabHostname === domain || tabHostname.endsWith('.' + domain)) {
            chrome.tabs.update(tab.id, { url: 'about:blank' });
        }
    });
});
```

Redirige inmediatamente los tabs ya abiertos del dominio al activarse el bloqueo. Usa `hostname` (no `includes`) para evitar falsos positivos con parámetros OAuth.

### Capa 3 — Interceptación desde caché / SW · `background.js` líneas 429–443

```js
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status !== 'loading' || !tab.url) return;
    chrome.storage.local.get(['internetBlocked', 'blockedRules'], (result) => {
        const hostname = new URL(tab.url).hostname.toLowerCase();
        const isBlocked = result.blockedRules.some(r =>
            hostname === r.domain || hostname.endsWith('.' + r.domain)
        );
        if (isBlocked) chrome.tabs.update(tabId, { url: 'about:blank' });
    });
});
```

Captura navegaciones servidas desde caché local o service worker (Teams). Se dispara en `status === 'loading'`, antes de que la página termine de renderizarse.

### IDs de reglas dinámicas

- Base: `BLOCK_RULE_BASE = 2000`
- Cada dominio nuevo recibe el primer ID libre a partir de 2000
- Los IDs se almacenan en `blockedRules` para poder eliminarlos al desbloquear

---

## 8. Cifrado de mensajes

El texto se cifra con **AES-256-CBC** antes de enviarlo al servidor, garantizando que el servidor no procese texto en claro.

```
Texto plano
    ↓
AES-256-CBC (key=encryptionKey, iv=random 16 bytes)
    ↓
POST /classify { text: encryptedHex, iv: ivHex, platform, deviceId }
```

- La clave se genera una vez al instalar (`CryptoJS.lib.WordArray.random(32)`) y se guarda en `chrome.storage.local`
- Se envía al servidor en el registro inicial (`POST /register-device`) para que pueda descifrar
- El IV es aleatorio por cada solicitud

---

## 9. Registro de logs

Cada mensaje clasificado (independientemente del nivel) se guarda localmente:

```js
saveLogEntry(platform, timestamp, message, aggressionLevel)
// → chrome.storage.local → key: "logs" → array de LogEntry
```

Los logs son accesibles desde el popup → botón "Ver logs" → `options/options.html`.

> Los logs se guardan en texto plano en `chrome.storage.local`. No hay límite de tamaño implementado; considerar agregar rotación si el volumen crece.

---

## 10. Build y despliegue

### Requisitos

```bash
Node.js >= 16
npm
```

### Instalar dependencias

```bash
cd extension-social
npm install
```

### Compilar

```bash
npm run build
```

Genera los bundles en `dist/`. Webpack está configurado para `target: 'webworker'` (requerido para service workers MV3) con `splitChunks: false`.

### Cargar en el navegador

1. Abrir `chrome://extensions` (o equivalente en Edge/Brave)
2. Activar "Modo desarrollador"
3. "Cargar descomprimida" → seleccionar la carpeta `extension-social/`
4. Después de cada `npm run build`: botón "Actualizar" en la extensión

---

## 11. Cómo agregar una nueva plataforma

Son necesarios **dos cambios**:

**1. `manifest.json` → `content_scripts.matches`**

```json
"*://nueva-plataforma.com/*"
```

**2. `background.js` → función `getPlatform`**

```js
const platforms = {
    ...
    'nueva-plataforma.com': 'Nombre Plataforma',
};
```

Después ejecutar `npm run build` y recargar la extensión.

---

## 12. Consideraciones importantes para MV3

### Service worker efímero
El service worker puede suspenderse en cualquier momento entre eventos. **Nunca confiar en variables en memoria para estado crítico.** Todo debe persistir en `chrome.storage.local`. Ejemplo aplicado: `intoleranceCount`.

### `chrome.storage.local` vs `chrome.storage.session`
Se usa `local` para que el estado (bloqueos activos, logs, claves) persista entre reinicios del navegador. Si se necesita estado solo para la sesión del navegador, usar `session`.

### `declarativeNetRequest` vs `webRequest`
MV3 elimina `webRequest` con capacidad de bloqueo. Se usa `declarativeNetRequest` que es declarativo y no requiere permiso especial de host. Las reglas dinámicas (creadas en runtime) tienen un límite de **5000 reglas** simultáneas en total.

### Contraseña de desbloqueo
Actualmente hardcodeada como `"P@ssw0rd"` en `background.js`. Para un entorno de producción se recomienda manejarla desde el servidor o desde una configuración cifrada.

### `return true` en `onMessage`
Los handlers que llaman a `sendResponse` de forma asíncrona **deben** retornar `true` para mantener el canal abierto. Ver el handler de `classifyText` y `unblockInternet` en `background.js`.
