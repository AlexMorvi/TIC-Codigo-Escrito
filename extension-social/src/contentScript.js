// let lastTextContent = ''; 
// let extensionEnabled = true;

// function sendTextForClassification(text) {
//     chrome.runtime.sendMessage({ type: 'classifyText', text })
//     .then(response => {
//         if (chrome.runtime.lastError) {
//             console.error("Error al enviar mensaje:", chrome.runtime.lastError);
//         } else {
//             if (response && !response.error) {
//                 console.log(`Resultado de clasificación: ${response.level} (Probabilidad: ${response.probability.toFixed(2)})`);
                
//                 const notificationMessage = `El mensaje "${text}" es "${response.level}"`;

//                 chrome.runtime.sendMessage({ type: 'showNotification', message: notificationMessage });
//             } else {
//                 console.error("Error en la clasificación del texto:", response.error || "Respuesta inválida");
//             }
//         }
//     })
//     .catch(error => {
//         console.error("Error en la promesa:", error);
//     });
// }

// function isRelevantText(text) {
//     const irrelevantKeywords = ["Descarga", "WhatsApp Web", "Cifrado de extremo a extremo", "Publicidad"];
//     return text && text.length > 5 && !irrelevantKeywords.some(keyword => text.includes(keyword));
// }

// function isMessageInput(element) {
//     return (
//         element.tagName === "TEXTAREA" ||
//         (element.tagName === "INPUT" && element.type === "text") ||
//         element.isContentEditable === true
//     );
// }

// function monitorTextInput() {
//     document.addEventListener('keyup', async (event) => {
//         if (!extensionEnabled) return; 
//         const activeElement = document.activeElement;

//         if (!isMessageInput(activeElement)) return;

//         if (event.key !== 'Enter') {
//             const telegramTextInput = document.getElementById('editable-message-text');
//             if (telegramTextInput && telegramTextInput.textContent.trim()) {
//                 lastTextContent = telegramTextInput.textContent.trim();
//                 console.log("Texto guardado mientras escribes (Telegram):", lastTextContent);
//             } else if (activeElement && activeElement.closest('div')) {
//                 const containerDiv = activeElement.closest('div');
//                 const textElement = containerDiv.querySelector('p, span, div');
//                 if (textElement) {
//                     lastTextContent = textElement.textContent.trim();
//                     console.log("Texto guardado mientras escribes:", lastTextContent);
//                 }
//             }
//         } else {
//             if (lastTextContent) {
//                 console.log("Texto enviado (desde almacenamiento temporal):", lastTextContent);
//                 sendTextForClassification(lastTextContent);
//                 lastTextContent = '';
//             }
//         }        
//     });
// }

// chrome.runtime.onMessage.addListener((message) => {
//     if (message.type === 'updateState') {
//         extensionEnabled = message.enabled;
//         console.log(`Estado de la extensión actualizado: ${extensionEnabled ? "ACTIVADA" : "DESACTIVADA"}`);
//     }
// });

// monitorTextInput();
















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

function isRelevantText(text) {
    const irrelevantKeywords = ["Descarga", "WhatsApp Web", "Cifrado de extremo a extremo", "Publicidad"];
    return text && text.length > 5 && !irrelevantKeywords.some(keyword => text.includes(keyword));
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
                console.log("Texto guardado mientras escribes (Telegram):", lastTextContent);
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
}

chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'updateState') {
        extensionEnabled = message.enabled;
        console.log(`Estado de la extensión actualizado: ${extensionEnabled ? "ACTIVADA" : "DESACTIVADA"}`);
    }
});

monitorTextInput();
