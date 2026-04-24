# Registro de Cambios — Extensión "Entorno Digital Seguro"

---

## 1. Bloqueo por dominio específico en lugar de bloqueo total de internet

**Archivos afectados:** `background.js`, `server.py`, `scripts/blockInternet.ps1`, `scripts/unblockInternet.ps1`

**Motivo:** El comportamiento original bloqueaba todo el acceso a internet mediante una regla de firewall global (`NetFirewallRule`), lo que impedía cualquier actividad en la red. El objetivo real era sancionar únicamente la plataforma donde ocurrió la infracción.

**Cambio:** Se modificó el flujo para extraer el dominio del tab donde se detectó el contenido infractor y aplicar el bloqueo exclusivamente sobre ese dominio.

---

## 2. Migración del mecanismo de bloqueo: archivo `hosts` → `declarativeNetRequest`

**Archivos afectados:** `background.js`, `manifest.json`, `server.py`

**Motivo:** El bloqueo mediante el archivo `hosts` del sistema operativo presenta incompatibilidades con Chrome y navegadores Chromium modernos (el caché del navegador y los service workers ignoran los cambios en `hosts`). Además requería permisos de administrador y no era compatible en tiempo real. Los scripts de PowerShell asociados fueron eliminados.

**Cambio:** Se adoptó la API nativa `chrome.declarativeNetRequest` (MV3), compatible con todos los navegadores basados en Chromium (Chrome, Edge, Brave, Opera, Vivaldi). El servidor Flask quedó como registrador de auditoría únicamente, sin ejecutar procesos del sistema operativo.

---

## 3. Adición del permiso `declarativeNetRequest` en el manifest

**Archivos afectados:** `manifest.json`

**Motivo:** Sin este permiso declarado, la API `chrome.declarativeNetRequest` no está disponible para la extensión.

**Cambio:** Se agregó `"declarativeNetRequest"` al array `permissions` del `manifest.json`.

---

## 4. Soporte de `teams.cloud.microsoft` como URL alternativa de Microsoft Teams

**Archivos afectados:** `manifest.json`, `background.js`

**Motivo:** Microsoft Teams opera bajo dos dominios: `teams.microsoft.com` y `teams.cloud.microsoft`. La extensión solo reconocía el primero, dejando sin cobertura la versión nueva del cliente web.

**Cambio:** Se añadieron `*://teams.cloud.microsoft/*` y `*://*.teams.cloud.microsoft/*` en `content_scripts.matches` del manifest, y se mapeó `teams.cloud.microsoft` → `"Microsoft Teams"` en la función `getPlatform`.

---

## 5. Corrección: bloqueo de `xmlhttprequest` y `websocket` rompía Teams

**Archivos afectados:** `background.js`

**Motivo:** La regla de `declarativeNetRequest` inicialmente bloqueaba todos los tipos de recursos (`main_frame`, `sub_frame`, `xmlhttprequest`, `websocket`, `other`). Esto interrumpía las llamadas API internas de Teams mientras la página seguía visible, resultando en errores `ERR_BLOCKED_BY_CLIENT` en consola y pérdida de funcionalidad (no se podían enviar mensajes, pero la página sí cargaba).

**Cambio:** La regla se limitó exclusivamente a `main_frame` y `sub_frame`, bloqueando solo la navegación al sitio y no las solicitudes internas de una página ya cargada.

---

## 6. Redirección activa de tabs al dominio bloqueado → `about:blank`

**Archivos afectados:** `background.js`

**Motivo:** Al activarse el bloqueo, las pestañas ya abiertas del sitio infractor permanecían visibles y funcionales. El usuario podía seguir usando la plataforma aunque la regla estuviera activa.

**Cambio:** Tras crear la regla de bloqueo, se consultan todos los tabs abiertos y los que pertenecen al dominio bloqueado se redirigen a `about:blank` inmediatamente.

---

## 7. Listener `tabs.onUpdated` para bloquear navegaciones desde caché / service worker

**Archivos afectados:** `background.js`

**Motivo:** Teams posee un service worker muy agresivo que sirve la aplicación completa desde caché, eludiendo la regla de `declarativeNetRequest` (que actúa a nivel de red). Al pegar la URL en la barra de direcciones, la página cargaba con normalidad pese al bloqueo.

**Cambio:** Se añadió un listener `chrome.tabs.onUpdated` que, en el evento `loading`, comprueba si la URL navegada pertenece a un dominio bloqueado y fuerza la redirección a `about:blank`, independientemente de si el contenido viene de red o de caché.

---

## 8. `urlFilter` con sintaxis `||dominio^` en lugar de `requestDomains`

**Archivos afectados:** `background.js`

**Motivo:** `requestDomains` tiene soporte incompleto en ciertos builds de Chromium y no intercepta correctamente las navegaciones iniciadas desde la barra de direcciones. La regla no se aplicaba al escribir la URL manualmente.

**Cambio:** Se reemplazó `requestDomains: [domain]` por `urlFilter: \`||${domain}^\``, que es el estándar de los bloqueadores de contenido (uBlock Origin, AdBlock) y garantiza compatibilidad universal en todos los navegadores Chromium.

---

## 9. Soporte de múltiples dominios bloqueados simultáneamente

**Archivos afectados:** `background.js`

**Motivo:** El sistema anterior usaba un único `BLOCK_RULE_ID` fijo y almacenaba un solo `blockedDomain` como string. Cada nuevo bloqueo sobreescribía el anterior, de modo que al cambiar de plataforma tras un bloqueo, el dominio previo quedaba desbloqueado automáticamente.

**Cambio:**
- Se reemplazó el ID fijo por una base `BLOCK_RULE_BASE = 2000` con asignación dinámica de IDs únicos por dominio.
- Se reemplazó `blockedDomain` (string) por `blockedRules` (array de `{ domain, ruleId }`).
- El desbloqueo elimina todas las reglas acumuladas de una sola vez.
- El listener `tabs.onUpdated` verifica contra todos los dominios del array.

---

## 10. Corrección de redirección accidental de otras plataformas

**Archivos afectados:** `background.js`

**Motivo:** La comparación `tab.url.includes(domain)` es demasiado amplia. Si la URL de Moodle contenía el dominio bloqueado en un parámetro de query (por ejemplo, un redirect OAuth como `?next=https://teams.cloud.microsoft/...`), el tab de Moodle también era redirigido a `about:blank`, destruyendo el content script y dejando esa plataforma sin cobertura de clasificación.

**Cambio:** Se reemplazó la comparación de string por extracción de `hostname` mediante `new URL(tab.url).hostname`, comparando únicamente el host exacto o sus subdominios.

---

## 11. Persistencia del contador de intolerancia en `chrome.storage`

**Archivos afectados:** `background.js`

**Motivo:** En Manifest V3, el service worker se suspende entre eventos y las variables en memoria se pierden. `intoleranceCount` se reiniciaba a 0 con cada reinicio del worker, impidiendo que el contador acumulara 5 mensajes intolerantes entre distintas sesiones de escritura.

**Cambio:** `intoleranceCount` se guarda y recupera desde `chrome.storage.local` en cada incremento y cada reseteo, garantizando persistencia real entre reinicios del service worker.

---

## 12. `updateContentScriptState()` tras cada bloqueo y desbloqueo

**Archivos afectados:** `background.js`

**Motivo:** Al producirse un bloqueo, los content scripts de otras plataformas abiertas (Moodle, Classroom, Zoom) podían quedar en un estado inconsistente y dejar de clasificar mensajes, requiriendo desbloquear para que volvieran a funcionar.

**Cambio:** Se llama a `updateContentScriptState()` inmediatamente después de aplicar un bloqueo y después de desbloquear, enviando explícitamente `enabled: true` a todos los tabs activos y reestableciendo la clasificación en todas las plataformas.

---

## 13. Ubicación exacta del código de bloqueo en el proyecto

**Archivo:** `extension-social/src/background.js`

El bloqueo se aplica en **tres capas independientes** dentro del mismo archivo:

---

### Capa 1 — Regla de red (`declarativeNetRequest`) · Líneas 260–270

```js
chrome.declarativeNetRequest.updateDynamicRules({
    addRules: [{
        id: newRuleId,
        priority: 1,
        action: { type: 'block' },
        condition: {
            urlFilter: `||${domain}^`,
            resourceTypes: ['main_frame', 'sub_frame']
        }
    }]
}, ...);
```

Intercepta cualquier intento de navegar al dominio **a nivel de red**, antes de que el navegador realice la solicitud. Es la capa principal y más temprana del bloqueo.

---

### Capa 2 — Redirección de tabs ya abiertos · Líneas 283–292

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

Redirige inmediatamente los tabs que ya tenían el sitio abierto en el momento en que se activa el bloqueo, sin esperar a que el usuario intente navegar.

---

### Capa 3 — Interceptación desde caché / service worker · Líneas 429–443

```js
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    ...
    const isBlocked = result.blockedRules.some(r =>
        hostname === r.domain || hostname.endsWith('.' + r.domain)
    );
    if (isBlocked) {
        chrome.tabs.update(tabId, { url: 'about:blank' });
    }
});
```

Captura navegaciones que sitios con service worker agresivo (como Microsoft Teams) sirven desde caché local, eludiendo la capa 1 de red. Se dispara en el evento `loading` de cada tab antes de que la página termine de renderizarse.

---

### Desbloqueo · Líneas 154–173

```js
chrome.declarativeNetRequest.updateDynamicRules(
    { removeRuleIds: ruleIds },
    ...
);
```

Elimina todas las reglas dinámicas acumuladas en `blockedRules` de una sola llamada. Las capas 2 y 3 dejan de actuar automáticamente porque `internetBlocked` se establece en `false` en `chrome.storage`.

---

## 14. Desbloqueo con tecla Enter en el popup

**Archivos afectados:** `popup.js`

**Motivo:** El formulario de desbloqueo solo respondía al clic en el botón. El usuario no podía confirmar la contraseña presionando Enter, lo que resultaba en una experiencia de usuario incómoda.

**Cambio:** La lógica de desbloqueo se extrajo a la función `tryUnlock()`, que se invoca tanto en el evento `click` del botón como en el evento `keydown` con `key === "Enter"` sobre el campo de contraseña.
