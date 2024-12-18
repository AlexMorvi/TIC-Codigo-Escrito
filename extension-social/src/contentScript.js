// let lastTextContent = ''; 
// let extensionEnabled = true;

// function sendTextForClassification(text) {
//     if (!extensionEnabled) {
//         console.warn("La extensión está desactivada. Por favor, actívala para ver el nivel de agresividad de tus mensajes.");
//         return; 
//     }
//     chrome.runtime.sendMessage({ type: 'classifyText', text })
//     .then(response => {
//         if (chrome.runtime.lastError) {
//             console.error("Error al enviar mensaje:", chrome.runtime.lastError);
//         } else {
//             if (response && !response.error) {
//                 console.log(`Resultado de clasificación: ${response.level} (Probabilidad: ${response.probability.toFixed(2)})`);
//             } else {
//                 console.error("Error en la clasificación del texto:", response.error || "Respuesta inválida");
//             }
//         }
//     });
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


// // Variable dinámica para almacenar textos detectados
// let dynamicTextPatterns = new Set(['enviar', 'send', 'publicar', 'post']); // Inicial con palabras clave comunes

// // Función para inicializar el observador de mutaciones
// const initializeMutationObserver = () => {
//     const observer = new MutationObserver((mutations) => {
//         mutations.forEach((mutation) => {
//             const target = mutation.target;

//             // Detectar si el cambio incluye botones o sus atributos
//             if (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button') {
//                 const textContent = target.innerText?.toLowerCase().trim();
//                 const ariaLabel = target.getAttribute('aria-label')?.toLowerCase().trim();

//                 // Agregar dinámicamente los textos detectados
//                 if (textContent) dynamicTextPatterns.add(textContent);
//                 if (ariaLabel) dynamicTextPatterns.add(ariaLabel);
//             }
//         });
//     });

//     // Configuración del observador
//     observer.observe(document.body, {
//         childList: true, // Detecta adiciones/eliminaciones de nodos
//         attributes: true, // Detecta cambios en atributos
//         subtree: true // Monitorea todo el DOM
//     });
// };

// // Iniciar el observador al cargar la página
// initializeMutationObserver();

// // Evento de clic para manejar botones dinámicamente
// document.addEventListener('click', (event) => {
//     if (!extensionEnabled) return;

//     let target = event.target;

//     // Detectar si el clic ocurrió en un ícono interno y subir al contenedor principal
//     const sendButton = target.closest('button, div[role="button"], span, svg, g, path');

//     if (!sendButton) return;

//     // Verificar si el texto o atributo del botón coincide con los patrones detectados
//     const textContent = sendButton.innerText?.toLowerCase().trim();
//     const ariaLabel = sendButton.getAttribute('aria-label')?.toLowerCase().trim();
//     const dataIcon = sendButton.getAttribute('data-icon') || '';
//     const isSvgOrPath = sendButton.tagName === 'svg' || sendButton.tagName === 'path';

//     if (
//         (textContent && dynamicTextPatterns.has(textContent)) ||
//         (ariaLabel && dynamicTextPatterns.has(ariaLabel)) ||
//         dataIcon === 'send' ||
//         isSvgOrPath // Detectar clics en íconos internos
//     ) {
//         if (lastTextContent) {
//             console.log("Texto enviado (por clic en botón o ícono interno):", lastTextContent);
//             sendTextForClassification(lastTextContent);
//             lastTextContent = '';
//         }
//     }
// });
// }

// chrome.runtime.onMessage.addListener((message) => {
//     if (message.type === 'updateState') {
//         extensionEnabled = message.enabled;
//         console.log(`Estado de la extensión actualizado: ${extensionEnabled ? "ACTIVADA" : "DESACTIVADA"}`);
//     }
// });

// // Obtener el estado inicial desde el almacenamiento local
// chrome.storage.local.get(['extensionEnabled'], (result) => {
//     extensionEnabled = result.extensionEnabled !== false; // Activada si no está definido como falso
//     console.log(`Estado inicial de la extensión: ${extensionEnabled ? "ACTIVADA" : "DESACTIVADA"}`);
// });

// monitorTextInput();






















// let lastTextContent = ''; 
// let extensionEnabled = true;
// let outlookSendButtonObserver = null;
// let outlookButtonListenerAdded = false;

// function sendTextForClassification(text) {
//     if (!extensionEnabled) {
//         console.warn("The extension is disabled. Please enable it to check the aggressiveness level of your messages.");
//         return; 
//     }
    
//     chrome.runtime.sendMessage({ type: 'classifyText', text }, (response) => {
//         if (chrome.runtime.lastError) {
//             console.error("Error sending the message:", chrome.runtime.lastError);
//             return;
//         }
        
//         if (response && !response.error) {
//             console.log(`Classification result: ${response.level} (Probability: ${response.probability.toFixed(2)})`);
//         } else {
//             console.error("Error in text classification:", response.error || "Invalid response.");
//         }
//     });
// }

// function isMessageInput(element) {
//     return element.tagName === "TEXTAREA" || 
//            (element.tagName === "INPUT" && element.type === "text") || 
//            element.isContentEditable === true;
// }

// function monitorTextInput() {
//     const dynamicTextPatterns = new Set(['enviar', 'send', 'publicar', 'post']);

//     const observeButtonChanges = () => {
//         const observer = new MutationObserver((mutations) => {
//             mutations.forEach((mutation) => {
//                 const target = mutation.target;
//                 if (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button') {
//                     const textContent = target.innerText?.toLowerCase().trim();
//                     const ariaLabel = target.getAttribute('aria-label')?.toLowerCase().trim();

//                     if (textContent) dynamicTextPatterns.add(textContent);
//                     if (ariaLabel) dynamicTextPatterns.add(ariaLabel);
//                 }
//             });
//         });

//         observer.observe(document.body, {
//             childList: true,
//             attributes: true,
//             subtree: true
//         });
//     };

//     document.addEventListener('keyup', (event) => {
//         if (!extensionEnabled) return; 
//         const activeElement = document.activeElement;

//         if (!isMessageInput(activeElement)) return;

//         if (event.key !== 'Enter') {
//             const telegramTextInput = document.getElementById('editable-message-text');
//             if (telegramTextInput && telegramTextInput.textContent.trim()) {
//                 lastTextContent = telegramTextInput.textContent.trim();
//             } else if (activeElement && activeElement.closest('div')) {
//                 const containerDiv = activeElement.closest('div');
//                 const textElement = containerDiv.querySelector('p, span, div');
//                 if (textElement) {
//                     lastTextContent = textElement.textContent.trim();
//                 }
//             }
//         } else {
//             if (lastTextContent) {
//                 sendTextForClassification(lastTextContent);
//                 lastTextContent = '';
//             }
//         }      
//     });

//     document.addEventListener('click', (event) => {
//         if (!extensionEnabled) return;

//         const sendButton = event.target.closest('button, div[role="button"], span, svg, g, path');
//         if (!sendButton) return;

//         const textContent = sendButton.innerText?.toLowerCase().trim();
//         const ariaLabel = sendButton.getAttribute('aria-label')?.toLowerCase().trim();
//         const dataIcon = sendButton.getAttribute('data-icon') || '';
//         const isSvgOrPath = ['svg', 'path'].includes(sendButton.tagName);

//         if (
//             (textContent && dynamicTextPatterns.has(textContent)) ||
//             (ariaLabel && dynamicTextPatterns.has(ariaLabel)) ||
//             dataIcon === 'send' ||
//             isSvgOrPath
//         ) {
//             if (lastTextContent) {
//                 sendTextForClassification(lastTextContent);
//                 lastTextContent = '';
//             }
//         }
//     });

//     observeButtonChanges();

//     if (window.location.hostname.includes('outlook.com') || window.location.hostname.includes('outlook.office365.com')) {
//         observeOutlookSendButton();
//     }
// }

// chrome.runtime.onMessage.addListener((message) => {
//     if (message.type === 'updateState') {
//         extensionEnabled = message.enabled;
//         console.log(`Extension status updated: ${extensionEnabled ? "ON" : "OFF"}`);
//     }
// });

// chrome.storage.local.get(['extensionEnabled'], (result) => {
//     extensionEnabled = result.extensionEnabled !== false;
//     console.log(`Initial status of the extension: ${extensionEnabled ? "ON" : "OFF"}`);
//     monitorTextInput();
// });



// function getOutlookSubjectInput() {
//     const subjectInput = document.querySelector('input[type="text"][spellcheck="true"][maxlength="255"]');
//     if (subjectInput) {
//         return subjectInput.value.trim();
//     }
//     return '';
// }

// function getOutlookBodyText() {
//     const bodyDiv = document.querySelector('div[role="textbox"][aria-label^="Cuerpo del mensaje"]');
//     if (!bodyDiv) return '';
    
//     let bodyText = bodyDiv.innerText || '';
//     bodyText = bodyText.replace(/Escriba \/ para insertar archivos y más/g, '').trim();
//     bodyText = bodyText.replace(/[\u200B-\u200D\uFEFF]/g, '');
    
//     return bodyText.trim();
// }

// function classifyCombined(subjectText, bodyText) {
//     const combinedText = [subjectText, bodyText].filter((text) => text && text.length > 0).join(' ').trim();
//     if (combinedText) {
//         //console.log("Texto concatenado final:", combinedText);
//         sendTextForClassification(combinedText);
//     }
// }

// function attachSendButtonListener() {
//     const sendButton = document.querySelector('button[aria-label="Enviar"]');
//     if (sendButton && !outlookButtonListenerAdded) {
//         //console.log("Botón de enviar de Outlook encontrado y listener agregado.");
//         sendButton.addEventListener('click', () => {
//             const subjectText = getOutlookSubjectInput();
//             const bodyText = getOutlookBodyText();
//             //console.log("Asunto actual:", subjectText);
//             //console.log("Cuerpo actual:", bodyText);
//             classifyCombined(subjectText, bodyText);
//         });
//         outlookButtonListenerAdded = true;
//     } else if (!sendButton) {
//         outlookButtonListenerAdded = false;
//     }
// }

// function observeOutlookSendButton() {
//     if (outlookSendButtonObserver) return; // Ya está observando
    
//     outlookSendButtonObserver = new MutationObserver(() => {
//         attachSendButtonListener();
//     });

//     outlookSendButtonObserver.observe(document.body, {
//         childList: true,
//         subtree: true
//     });


//     attachSendButtonListener();
// }




























let lastTextContent = ''; 
let extensionEnabled = true;
let outlookSendButtonObserver = null;
let outlookButtonListenerAdded = false;

// Objeto con traducciones comunes para diferentes elementos
const languagePatterns = {
    send: ['enviar', 'send', 'publicar', 'post', 'envoyer', 'senden', 'invia', 'verzenden', 'wyślij', '发送', '送信'],
    body: ['cuerpo del mensaje', 'message body', 'corps du message', 'nachrichtentexts', 'corpo del messaggio', 'berichtinhoud', 'treść wiadomości', '邮件正文', 'メッセージ本文']
};

function sendTextForClassification(text) {
    if (!extensionEnabled) {
        console.warn("The extension is disabled. Please enable it to check the aggressiveness level of your messages.");
        return; 
    }
    
    chrome.runtime.sendMessage({ type: 'classifyText', text }, (response) => {
        if (chrome.runtime.lastError) {
            console.error("Error sending the message:", chrome.runtime.lastError);
            return;
        }
        
        if (response && !response.error) {
            console.log(`Classification result: ${response.level} (Probability: ${response.probability.toFixed(2)})`);
        } else {
            console.error("Error in text classification:", response.error || "Invalid response.");
        }
    });
}

function isMessageInput(element) {
    return element.tagName === "TEXTAREA" || 
           (element.tagName === "INPUT" && element.type === "text") || 
           element.isContentEditable === true;
}

function monitorTextInput() {
    const dynamicTextPatterns = new Set([...languagePatterns.send]);

    const observeButtonChanges = () => {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                const target = mutation.target;
                if (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button') {
                    const textContent = target.innerText?.toLowerCase().trim();
                    const ariaLabel = target.getAttribute('aria-label')?.toLowerCase().trim();

                    if (textContent) dynamicTextPatterns.add(textContent);
                    if (ariaLabel) dynamicTextPatterns.add(ariaLabel);
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            attributes: true,
            subtree: true
        });
    };

    document.addEventListener('keyup', (event) => {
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
                }
            }
        } else {
            if (lastTextContent) {
                sendTextForClassification(lastTextContent);
                lastTextContent = '';
            }
        }      
    });

    document.addEventListener('click', (event) => {
        if (!extensionEnabled) return;

        const sendButton = event.target.closest('button, div[role="button"], span, svg, g, path');
        if (!sendButton) return;

        const textContent = sendButton.innerText?.toLowerCase().trim();
        const ariaLabel = sendButton.getAttribute('aria-label')?.toLowerCase().trim();
        const dataIcon = sendButton.getAttribute('data-icon') || '';
        const isSvgOrPath = ['svg', 'path'].includes(sendButton.tagName);

        // Verificar si el texto o aria-label coincide con algún patrón de idioma
        const matchesLanguagePattern = (text) => {
            if (!text) return false;
            return languagePatterns.send.some(pattern => text.includes(pattern));
        };

        if (
            matchesLanguagePattern(textContent) ||
            matchesLanguagePattern(ariaLabel) ||
            dataIcon === 'send' ||
            isSvgOrPath
        ) {
            if (lastTextContent) {
                sendTextForClassification(lastTextContent);
                lastTextContent = '';
            }
        }
    });

    observeButtonChanges();

    if (window.location.hostname.includes('outlook.com') || window.location.hostname.includes('outlook.office365.com')) {
        observeOutlookSendButton();
    }
}

function getOutlookSubjectInput() {
    // Intentar múltiples selectores para mayor compatibilidad
    const subjectSelectors = [
        'input[type="text"][spellcheck="true"][maxlength="255"]',
        'input[type="text"][role="textbox"][maxlength="255"]',
        'input.ms-TextField-field[type="text"]'
    ];

    for (const selector of subjectSelectors) {
        const subjectInput = document.querySelector(selector);
        if (subjectInput) {
            return subjectInput.value.trim();
        }
    }
    return '';
}

function getOutlookBodyText() {
    // Intentar múltiples selectores para el cuerpo del mensaje
    const bodySelectors = languagePatterns.body.map(pattern => 
        `div[role="textbox"][aria-label*="${pattern}" i]`
    );
    bodySelectors.push('div[role="textbox"][contenteditable="true"]');

    let bodyDiv;
    for (const selector of bodySelectors) {
        bodyDiv = document.querySelector(selector);
        if (bodyDiv) break;
    }

    if (!bodyDiv) return '';
    
    let bodyText = bodyDiv.innerText || '';
    bodyText = bodyText.replace(/[\u200B-\u200D\uFEFF]/g, '');
    
    return bodyText.trim();
}

function classifyCombined(subjectText, bodyText) {
    const combinedText = [subjectText, bodyText].filter((text) => text && text.length > 0).join(' ').trim();
    if (combinedText) {
        sendTextForClassification(combinedText);
    }
}

function attachSendButtonListener() {
    // Intentar múltiples patrones para el botón de enviar
    const sendButtonSelectors = languagePatterns.send.map(pattern => 
        `button[aria-label*="${pattern}" i]`
    );
    sendButtonSelectors.push('button[data-icon="send"]');

    let sendButton;
    for (const selector of sendButtonSelectors) {
        sendButton = document.querySelector(selector);
        if (sendButton) break;
    }

    if (sendButton && !outlookButtonListenerAdded) {
        sendButton.addEventListener('click', () => {
            const subjectText = getOutlookSubjectInput();
            const bodyText = getOutlookBodyText();
            classifyCombined(subjectText, bodyText);
        });
        outlookButtonListenerAdded = true;
    } else if (!sendButton) {
        outlookButtonListenerAdded = false;
    }
}

function observeOutlookSendButton() {
    if (outlookSendButtonObserver) return;
    
    outlookSendButtonObserver = new MutationObserver(() => {
        attachSendButtonListener();
    });

    outlookSendButtonObserver.observe(document.body, {
        childList: true,
        subtree: true
    });

    attachSendButtonListener();
}

chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'updateState') {
        extensionEnabled = message.enabled;
        console.log(`Extension status updated: ${extensionEnabled ? "ON" : "OFF"}`);
    }
});

chrome.storage.local.get(['extensionEnabled'], (result) => {
    extensionEnabled = result.extensionEnabled !== false;
    console.log(`Initial status of the extension: ${extensionEnabled ? "ON" : "OFF"}`);
    monitorTextInput();
});