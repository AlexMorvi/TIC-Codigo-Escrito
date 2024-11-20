let lastTextContent = ''; 
let extensionEnabled = true;

function sendTextForClassification(text) {
    chrome.runtime.sendMessage({ type: 'classifyText', text })
    .then(response => {
        if (chrome.runtime.lastError) {
            console.error("Error al enviar mensaje:", chrome.runtime.lastError);
        } else {
            if (response && !response.error) {
                console.log(`Resultado de clasificación: ${response.level} (Probabilidad: ${response.probability.toFixed(2)})`);
            } else {
                console.error("Error en la clasificación del texto:", response.error || "Respuesta inválida");
            }
        }
    })
    .catch(error => {
        console.error("Error en la promesa:", error);
    });
}

function isMessageInput(element) {
    return (
        element.tagName === "TEXTAREA" ||
        (element.tagName === "INPUT" && element.type === "text") ||
        element.isContentEditable === true
    );
}

function monitorTextInput() {
    document.addEventListener('keyup', async (event) => {
        if (!extensionEnabled) return; 
        const activeElement = document.activeElement;

        if (!isMessageInput(activeElement)) return;

        if (event.key !== 'Enter') {
            const telegramTextInput = document.getElementById('editable-message-text');
            if (telegramTextInput && telegramTextInput.textContent.trim()) {
                lastTextContent = telegramTextInput.textContent.trim();
            } else if (activeElement && activeElement.closest('div')) {
                const containerDiv = activeElement.closest('div');
                const textElement = containerDiv.querySelector('p, span, div');
                if (textElement) {
                    lastTextContent = textElement.textContent.trim();
                    console.log("Texto guardado mientras escribes:", lastTextContent);
                }
            }
        } else {
            if (lastTextContent) {
                console.log("Texto enviado (desde almacenamiento temporal):", lastTextContent);
                sendTextForClassification(lastTextContent);
                lastTextContent = '';
            }
        }      
    });


// Variable dinámica para almacenar textos detectados
let dynamicTextPatterns = new Set(['enviar', 'send', 'publicar', 'post']); // Inicial con palabras clave comunes

// Función para inicializar el observador de mutaciones
const initializeMutationObserver = () => {
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            const target = mutation.target;

            // Detectar si el cambio incluye botones o sus atributos
            if (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button') {
                const textContent = target.innerText?.toLowerCase().trim();
                const ariaLabel = target.getAttribute('aria-label')?.toLowerCase().trim();

                // Agregar dinámicamente los textos detectados
                if (textContent) dynamicTextPatterns.add(textContent);
                if (ariaLabel) dynamicTextPatterns.add(ariaLabel);
            }
        });
    });

    // Configuración del observador
    observer.observe(document.body, {
        childList: true, // Detecta adiciones/eliminaciones de nodos
        attributes: true, // Detecta cambios en atributos
        subtree: true // Monitorea todo el DOM
    });
};

// Iniciar el observador al cargar la página
initializeMutationObserver();

// Evento de clic para manejar botones dinámicamente
document.addEventListener('click', (event) => {
    if (!extensionEnabled) return;

    let target = event.target;

    // Detectar si el clic ocurrió en un ícono interno y subir al contenedor principal
    const sendButton = target.closest('button, div[role="button"], span, svg, g, path');

    if (!sendButton) return;

    // Verificar si el texto o atributo del botón coincide con los patrones detectados
    const textContent = sendButton.innerText?.toLowerCase().trim();
    const ariaLabel = sendButton.getAttribute('aria-label')?.toLowerCase().trim();
    const dataIcon = sendButton.getAttribute('data-icon') || '';
    const isSvgOrPath = sendButton.tagName === 'svg' || sendButton.tagName === 'path';

    if (
        (textContent && dynamicTextPatterns.has(textContent)) ||
        (ariaLabel && dynamicTextPatterns.has(ariaLabel)) ||
        dataIcon === 'send' ||
        isSvgOrPath // Detectar clics en íconos internos
    ) {
        if (lastTextContent) {
            console.log("Texto enviado (por clic en botón o ícono interno):", lastTextContent);
            sendTextForClassification(lastTextContent);
            lastTextContent = '';
        }
    }
});
}

chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'updateState') {
        extensionEnabled = message.enabled;
        console.log(`Estado de la extensión actualizado: ${extensionEnabled ? "ACTIVADA" : "DESACTIVADA"}`);
    }
});

monitorTextInput();
