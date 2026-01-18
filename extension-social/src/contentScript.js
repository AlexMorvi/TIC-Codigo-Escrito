// Variables globales utilizadas para almacenar información de estado y texto.
let lastTextContent = ''; // Almacena el último texto detectado.
let extensionEnabled = true; // Indica si la extensión está habilitada.

function isRuntimeAvailable() {
    try {
        return !!(chrome && chrome.runtime && chrome.runtime.id);
    } catch (error) {
        return false;
    }
}

// Función para enviar un texto al background.js para su clasificación.
function sendTextForClassification(text) {
    if (!isRuntimeAvailable()) {
        return;
    }
    if (!extensionEnabled) {
        // Si la extensión está desactivada, muestra una advertencia en la consola.
        console.warn("The extension is disabled. Please enable it to check the aggressiveness level of your messages.");
        return;
    }

    // Enviar el mensaje al background.js utilizando chrome.runtime.sendMessage.
    try {
        chrome.runtime.sendMessage({ type: 'classifyText', text }, (response) => {
            // Manejo de errores en la comunicación con el background.js.
            if (chrome.runtime.lastError) {
                return;
            }

            // Verificar la respuesta del background.js.
            if (response && !response.error) {
                console.log(`Classification result: ${response.level} (Probability: ${response.probability.toFixed(2)})`);
            } else {
                console.error("Error in text classification:", response?.error || "Invalid response.");
            }
        });
    } catch (error) {
        // Ignorar errores si el contexto de la extensión fue invalidado.
        return;
    }
}

// Función para verificar si el elemento actual es un campo de entrada de texto.
function isMessageInput(element) {
    if (!element) return false;
    if (element.getAttribute && element.getAttribute('role') === 'textbox') return true;
    if (element.matches && element.matches('[contenteditable="true"], [contenteditable=""], [contenteditable]')) return true;

    // INPUT: cubrir tipos comunes usados por chats/editores web
    if (element.tagName === "INPUT") {
        const t = (element.type || '').toLowerCase();
        return t === 'text' || t === 'search' || t === 'email';
    }

    return (
        element.tagName === "TEXTAREA" || // Es un área de texto.
        element.isContentEditable === true // Es un elemento editable.
    );
}

// Función principal para monitorear el ingreso de texto.
function monitorTextInput() {
    // Conjunto dinámico que contiene palabras clave relacionadas con "enviar" en varios idiomas.
    const dynamicTextPatterns = new Set(['enviar', 'send', 'publicar', 'post']);

    // Observador de cambios en botones dinámicos.
    const observeButtonChanges = () => {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                const target = mutation.target;

                // Si el cambio detecta un botón o un atributo relacionado con un botón.
                if (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button') {
                    const textContent = target.innerText?.toLowerCase().trim(); // Texto visible del botón.
                    const ariaLabel = target.getAttribute('aria-label')?.toLowerCase().trim(); // Etiqueta aria.

                    // Agrega dinámicamente textos detectados a las palabras clave.
                    if (textContent) dynamicTextPatterns.add(textContent);
                    if (ariaLabel) dynamicTextPatterns.add(ariaLabel);
                }
            });
        });

        // Configuración del observador para detectar cambios en el DOM.
        observer.observe(document.body, {
            childList: true, // Detectar adición/eliminación de nodos.
            attributes: true, // Detectar cambios en atributos.
            subtree: true // Monitorear todo el DOM.
        });
    };

    // Monitorea eventos de escritura en los campos de texto.
    document.addEventListener('keyup', (event) => {
        if (!extensionEnabled) return; // Si la extensión está deshabilitada, no hace nada.

        const activeElement = document.activeElement; // Elemento actualmente activo en el DOM.

        if (!isMessageInput(activeElement)) return; // Verifica si el elemento es un campo de texto.

        // Si la tecla presionada no es "Enter", almacena el contenido temporal.
        if (event.key !== 'Enter') {
            lastTextContent = activeElement.textContent || activeElement.value || '';
        } else {
            // Si es "Enter", envía el texto almacenado para clasificación.
            if (lastTextContent) {
                sendTextForClassification(lastTextContent);
                lastTextContent = ''; // Limpia el texto almacenado después de enviarlo.
            }
        }
    });

    // Monitorea eventos de clic en el documento.
    document.addEventListener('click', (event) => {
        if (!extensionEnabled) return; // Si la extensión está deshabilitada, no hace nada.

        const sendButton = event.target.closest('button, div[role="button"], span, svg, g, path'); // Detecta clics en botones o íconos relacionados.
        if (!sendButton) return;

        const textContent = sendButton.innerText?.toLowerCase().trim(); // Texto visible del botón.
        const ariaLabel = sendButton.getAttribute('aria-label')?.toLowerCase().trim(); // Etiqueta aria del botón.
        const dataIcon = sendButton.getAttribute('data-icon') || ''; // Atributo específico de ciertos íconos.

        // Si el texto coincide con algún patrón dinámico, envía el mensaje almacenado.
        if (dynamicTextPatterns.has(textContent) || dynamicTextPatterns.has(ariaLabel) || dataIcon === 'send') {
            if (lastTextContent) {
                sendTextForClassification(lastTextContent);
                lastTextContent = ''; // Limpia el texto almacenado.
            }
        }
    });

    // Llama al observador de cambios en botones.
    observeButtonChanges();
}

// Función para manejar mensajes enviados desde el background.js.
if (isRuntimeAvailable()) {
    chrome.runtime.onMessage.addListener((message) => {
        if (message.type === 'updateState') {
            // Actualiza el estado de la extensión según el mensaje recibido.
            extensionEnabled = message.enabled;
            console.log(`Extension status updated: ${extensionEnabled ? "ON" : "OFF"}`);
        } else if (message.type === 'showBlockAlert') {
            const reason = message.reason || "Se detectó contenido abusivo";
            const seconds = Number.isFinite(message.seconds) ? message.seconds : 6;
            showBlockAlert(reason, seconds);
        }
    });
}

function showBlockAlert(reason, seconds = 6) {
    const existing = document.getElementById('epn-block-alert');
    if (existing) {
        existing.remove();
    }

    const overlay = document.createElement('div');
    overlay.id = 'epn-block-alert';
    overlay.style.position = 'fixed';
    overlay.style.top = '40px';
    overlay.style.left = '50%';
    overlay.style.transform = 'translateX(-50%)';
    overlay.style.zIndex = '2147483647';
    overlay.style.background = '#E11F1C';
    overlay.style.color = '#FFFFFF';
    overlay.style.padding = '28px 32px';
    overlay.style.borderRadius = '8px';
    overlay.style.boxShadow = '0 8px 24px rgba(22,36,62,0.35)';
    overlay.style.fontFamily = 'Arial, sans-serif';
    overlay.style.fontSize = '18px';
    overlay.style.maxWidth = '720px';
    overlay.style.width = '90%';
    overlay.style.textAlign = 'center';
    overlay.style.cursor = 'pointer';
    overlay.innerHTML = `
        <div style="font-size: 22px; font-weight: 700; margin-bottom: 8px;">Internet se bloqueará</div>
        <div style="margin-bottom: 10px;">${reason}</div>
        <div style="font-size: 26px; font-weight: 800;">${seconds}</div>
        <div style="font-size: 12px; opacity: 0.85;">Haz clic para cerrar</div>
    `;

    overlay.addEventListener('click', () => overlay.remove());
    document.body.appendChild(overlay);

    let remaining = seconds;
    const timerId = setInterval(() => {
        remaining -= 1;
        const counter = overlay.querySelector('div:nth-child(3)');
        if (counter) {
            counter.textContent = String(Math.max(remaining, 0));
        }
        if (remaining <= 0) {
            clearInterval(timerId);
            overlay.remove();
        }
    }, 1000);
}

// Obtiene el estado inicial de la extensión desde el almacenamiento local.
if (isRuntimeAvailable()) {
    try {
        chrome.storage.local.get(['extensionEnabled'], (result) => {
            extensionEnabled = result.extensionEnabled !== false; // Si no está definido, la extensión está habilitada por defecto.
            console.log(`Initial status of the extension: ${extensionEnabled ? "ON" : "OFF"}`);
            monitorTextInput(); // Inicia la función para monitorear entradas de texto.
        });
    } catch (error) {
        // Ignorar si el contexto de la extensión fue invalidado.
    }
}
