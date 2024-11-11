let lastTextContent = ''; 
let extensionEnabled = true;

// Función para enviar el texto capturado al background script para clasificación
function sendTextForClassification(text) {
    chrome.runtime.sendMessage({ type: 'classifyText', text })
    .then(response => {
        if (chrome.runtime.lastError) {
            console.error("Error al enviar mensaje:", chrome.runtime.lastError);
        } else {
            if (response && !response.error) {
                console.log(`Resultado de clasificación: ${response.level} (Probabilidad: ${response.probability.toFixed(2)})`);
                
                // Construir el mensaje para la notificación
                const notificationMessage = `El mensaje "${text}" es "${response.level}"`;

                // Enviar mensaje al background para mostrar la notificación
                chrome.runtime.sendMessage({ type: 'showNotification', message: notificationMessage });
            } else {
                console.error("Error en la clasificación del texto:", response.error || "Respuesta inválida");
            }
        }
    })
    .catch(error => {
        console.error("Error en la promesa:", error);
    });
}

// Función para verificar si el texto es relevante (excluye mensajes como "WhatsApp Web", "Descargar", etc.)
function isRelevantText(text) {
    const irrelevantKeywords = ["Descarga", "WhatsApp Web", "Cifrado de extremo a extremo", "Publicidad"];
    return text && text.length > 5 && !irrelevantKeywords.some(keyword => text.includes(keyword));
}

// Verifica si el elemento activo es un campo de entrada relevante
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

        // Verifica si el elemento activo es un campo de entrada de mensajes relevante
        if (!isMessageInput(activeElement)) {
            return; // Salir si no es un campo de entrada de mensajes
        }

        if (event.key !== 'Enter') {
            if (activeElement && activeElement.closest('div')) {
                const containerDiv = activeElement.closest('div');
                const textElement = containerDiv.querySelector('p, span, div');

                if (textElement) {
                    // Actualiza el contenido almacenado en cada `keyup`
                    lastTextContent = textElement.textContent.trim();
                    console.log("Texto guardado mientras escribes:", lastTextContent);
                }
            }
        } else {
            // Ejecuta la clasificación del texto al presionar Enter
            if (lastTextContent) {
                console.log("Texto enviado (desde almacenamiento temporal):", lastTextContent);
                sendTextForClassification(lastTextContent);

                // Limpia el texto almacenado después de enviar
                lastTextContent = '';
            }
        }        
    });
}

// Listener para mensajes desde el background script para actualizar el estado
chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'updateState') {
        extensionEnabled = message.enabled;
        console.log(`Estado de la extensión actualizado: ${extensionEnabled ? "ACTIVADA" : "DESACTIVADA"}`);
    }
});

// Iniciar la monitorización del texto
monitorTextInput();
