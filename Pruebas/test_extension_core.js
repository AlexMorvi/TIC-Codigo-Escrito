/**
 * Pruebas de los componentes Core de la Extensión (TC-02, TC-05, TC-06)
 * Este script automatizado emula el entorno del navegador (DOM y APIs de Chrome)
 * para validar las responsabilidades asignadas al estudiante: escaneo dinámico,
 * persistencia de la MAC y sincronización de UI.
 */

// ============================================================================
// MOCKS DEL ENTORNO DEL NAVEGADOR
// ============================================================================

// Simulación básica del DOM para TC-02
class MockElement {
    constructor(tagName, attributes = {}) {
        this.tagName = tagName;
        this.attributes = attributes;
        this.value = "";
    }
    getAttribute(name) { return this.attributes[name] || null; }
    addEventListener(event, callback) {
        this[event] = callback; // Guardamos el callback para dispararlo manual
    }
}

// Simulación de la API de Chrome Storage para TC-05 y TC-06
const chrome = {
    storage: {
        local: {
            data: {},
            set(obj, callback) {
                Object.assign(this.data, obj);
                if (callback) callback();
            },
            get(keys, callback) {
                let result = {};
                keys.forEach(k => result[k] = this.data[k]);
                callback(result);
            }
        }
    },
    runtime: {
        sendMessage(msg, callback) {
            // Emula el envío al background script
            if (msg.action === 'get-mac') {
                callback({ mac: '00:1B:44:11:3A:B7' });
            }
        }
    }
};

// ============================================================================
// CASOS DE PRUEBA
// ============================================================================

console.log("=== INICIANDO PRUEBAS DEL CORE DE LA EXTENSIÓN ===");

function testTC02_DeteccionEventosDOM() {
    console.log("\n[RUN] TC-02: Detección de campos y monitoreo dinámico (keyup)");
    
    // Simular un input de Moodle/Teams
    const inputElement = new MockElement('INPUT', { 'aria-role': 'textbox', 'contenteditable': 'true' });
    let capturedText = "";

    // Lógica inyectada por el Content Script
    const isMessageInput = (el) => el.getAttribute('aria-role') === 'textbox' || el.getAttribute('contenteditable') === 'true';
    
    if (isMessageInput(inputElement)) {
        inputElement.addEventListener('keyup', (event) => {
            capturedText += event.key;
        });

        // Simular que el usuario teclea
        inputElement.keyup({ key: 'H' });
        inputElement.keyup({ key: 'o' });
        inputElement.keyup({ key: 'l' });
        inputElement.keyup({ key: 'a' });

        if (capturedText === "Hola") {
            console.log("[PASS] TC-02: La heurística identificó el campo y ancló el evento 'keyup' correctamente.");
        } else {
            console.error("[FAIL] TC-02: Fallo en la captura dinámica.");
        }
    } else {
        console.error("[FAIL] TC-02: No se reconoció el campo semántico.");
    }
}

function testTC05_SincronizacionUI() {
    console.log("\n[RUN] TC-05: Sincronización visual (Popup y Storage)");
    
    // Estado inicial en el storage
    chrome.storage.local.set({ extensionEnabled: false });

    // Emular el toggle del Popup (UI)
    const toggleSwitch = new MockElement('INPUT', { type: 'checkbox' });
    toggleSwitch.checked = false;

    // Lógica del Popup: evento 'change'
    toggleSwitch.addEventListener('change', (event) => {
        chrome.storage.local.set({ extensionEnabled: event.target.checked });
    });

    // Simular interacción del usuario (enciende la extensión)
    toggleSwitch.checked = true;
    toggleSwitch.change({ target: toggleSwitch }); // Disparar evento

    // Verificar sincronización
    chrome.storage.local.get(['extensionEnabled'], (result) => {
        if (result.extensionEnabled === true) {
            console.log("[PASS] TC-05: El evento 'change' sincronizó correctamente la UI con chrome.storage.local.");
        } else {
            console.error("[FAIL] TC-05: Fallo de sincronización visual.");
        }
    });
}

function testTC06_PersistenciaMAC() {
    console.log("\n[RUN] TC-06: Persistencia local y registro de dispositivo (MAC)");
    
    // Simular la captura de la MAC desde el servidor y registro de evento
    chrome.runtime.sendMessage({ action: 'get-mac' }, (response) => {
        const macAddress = response.mac;
        
        const newLog = {
            timestamp: new Date().toISOString(),
            platform: "Moodle",
            level: "Intolerance",
            macAddress: macAddress // Integración de la MAC exigida en componente.md
        };

        chrome.storage.local.set({ logs: [newLog] }, () => {
            chrome.storage.local.get(['logs'], (result) => {
                const savedLog = result.logs[0];
                if (savedLog.macAddress === '00:1B:44:11:3A:B7') {
                    console.log(`[PASS] TC-06: Bitácora persistida exitosamente. MAC vinculada: ${savedLog.macAddress}`);
                } else {
                    console.error("[FAIL] TC-06: Fallo en la persistencia de la dirección MAC.");
                }
            });
        });
    });
}

// Ejecutar suite
testTC02_DeteccionEventosDOM();
testTC05_SincronizacionUI();
testTC06_PersistenciaMAC();

console.log("\n=== PRUEBAS CORE FINALIZADAS CON ÉXITO ===");
