// let isExtensionEnabled = true;

// function saveLogEntry(platform, timestamp, message, aggressionLevel) {
//     chrome.storage.local.get("deviceId", (result) => {
//         const logEntry = {
//             deviceId: result.deviceId || "Desconocido",
//             platform,
//             timestamp,
//             message,
//             aggressionLevel
//         };

//         chrome.storage.local.get({ logs: [] }, (storageResult) => {
//             const logs = storageResult.logs;
//             logs.push(logEntry);
//             chrome.storage.local.set({ logs }, () => {
//                 console.log("Registro guardado:", logEntry);
//             });
//         });
//     });
// }

// // Función para enviar el estado de la extensión a los content scripts
// function updateContentScriptState() {
//   chrome.tabs.query({}, (tabs) => {
//       tabs.forEach((tab) => {
//           chrome.tabs.sendMessage(tab.id, { type: 'updateState', enabled: isExtensionEnabled });
//       });
//   });
// }

// // Función para truncar texto si es demasiado largo
// function truncateText(text, maxLength = 20) {
//     return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
// }



// async function classifyText(text) {
//     try {
//         const response = await fetch('http://localhost:5000/classify', {
//             method: 'POST',
//             headers: { 'Content-Type': 'application/json' },
//             body: JSON.stringify({ text: text })
//         });

//         if (!response.ok) {
//             const errorText = await response.text();
//             throw new Error(`HTTP error! status: ${response.status}, cuerpo: ${errorText}`);
//         }

//         const result = await response.json();
//         console.log("Respuesta cruda del servidor:", result);

//         if (result && result.level && result.probability !== undefined) {
//             const message = `El mensaje "${text}" tiene un nivel de agresividad: "${result.level}" con una probabilidad de: "${result.probability.toFixed(2)}"`;
//             console.log("Respuesta completa del servidor:", { message });
//             return result;
//         } else {
//             throw new Error("La respuesta del servidor no contiene los datos esperados.");
//         }

//     } catch (error) {
//         console.error("Error al clasificar el texto:", error);
//         return null; 
//     }
// }

// chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
//     console.log("Mensaje recibido en background.js:", message);
    

//     chrome.storage.local.get("deviceId", (result) => {
//         if (!result.deviceId) {
//             const deviceId = generateUniqueId();
//             chrome.storage.local.set({ deviceId });
//             console.log("ID del dispositivo generado:", deviceId);
//         }
//     });
  
//     if (message.type === "toggleExtension") {
//         isExtensionEnabled = message.enabled;
//         chrome.storage.local.set({ extensionEnabled: isExtensionEnabled });
//         console.log(`La extensión está ${isExtensionEnabled ? "ACTIVADA" : "DESACTIVADA"}`);
//         updateContentScriptState();
//     } else if (message.type === "classifyText" && isExtensionEnabled) {
//         classifyText(message.text).then(response => {
//             console.log("Respuesta de clasificación:", response);
//             if (response) {
//                 sendResponse(response);
  
//                 // Obtener la hora actual y el autor
//                 const timestamp = new Date().toLocaleString();
//                 const url = sender.tab ? sender.tab.url : ''; // URL de la pestaña
//                 let platform = "Desconocida";

//                 if (url.includes('whatsapp.com')) platform = "WhatsApp";
//                 else if (url.includes('facebook.com')) platform = "Facebook";
//                 else if (url.includes('twitter.com')) platform = "Twitter";
//                 else if (url.includes('x.com')) platform = "Twitter";
//                 else if (url.includes('linkedin.com')) platform = "LinkedIn";
//                 else if (url.includes('telegram.org')) platform = "Telegram";
//                 else if (url.includes('tiktok.com')) platform = "TikTok";
  
//                 // Guardar el registro
//                 saveLogEntry(platform, timestamp, message.text, response.level);
  
//                 // Mostrar la notificación solo si el nivel es "Sexismo" o "Violencia"
//                 if (response.level === "Sexismo" || response.level === "Violencia") {
//                     let icon = '../icons/icon3_Advertence.png';
//                     let notificationMessage = `El mensaje: "${truncateText(message.text, 20)}" tiene un nivel de agresividad de: "${response.level}", por favor cuida tus palabras.`;
                    
//                     if (response.level === "Violencia") {
//                         icon = '../icons/icon2_Violence.png';
//                         notificationMessage = `El mensaje : "${truncateText(message.text, 20)}" tiene un nivel de agresividad de: "${response.level}". El mensaje tiene un alto grado de violencia.`;
//                     }
  
//                     chrome.notifications.create({
//                         type: 'basic',
//                         iconUrl: icon,
//                         title: 'Clasificación de mensaje',
//                         message: notificationMessage
//                     });
//                 }
//             } else {
//                 sendResponse({ error: "No se pudo clasificar el texto" });
//             }
//         }).catch(error => {
//             console.error("Error en classifyText:", error);
//             sendResponse({ error: "Ocurrió un error al intentar clasificar el texto" });
//         });
//         return true;
//     }
//   });

//   // Función para generar un identificador único
// function generateUniqueId() {
//     return 'xxxx-xxxx-4xxx-yxxx-xxxxxx'.replace(/[xy]/g, function(c) {
//         const r = Math.random() * 16 | 0;
//         const v = c === 'x' ? r : (r & 0x3 | 0x8);
//         return v.toString(16);
//     });
// }
  

let isExtensionEnabled = true;

function saveLogEntry(platform, timestamp, message, aggressionLevel) {
    chrome.storage.local.get("deviceId", result => {
        const logEntry = {
            deviceId: result.deviceId || "Desconocido",
            platform, timestamp, message, aggressionLevel
        };

        chrome.storage.local.get({ logs: [] }, storageResult => {
            storageResult.logs.push(logEntry);
            chrome.storage.local.set({ logs: storageResult.logs }, 
                () => console.log("Registro guardado:", logEntry)
            );
        });
    });
}

function updateContentScriptState() {
    chrome.tabs.query({}, tabs => 
        tabs.forEach(tab => 
            chrome.tabs.sendMessage(tab.id, { type: 'updateState', enabled: isExtensionEnabled })
        )
    );
}

const truncateText = (text, maxLength = 20) => 
    text.length > maxLength ? text.substring(0, maxLength) + "..." : text;

async function classifyText(text) {
    try {
        const response = await fetch('http://localhost:5000/classify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, cuerpo: ${errorText}`);
        }

        const result = await response.json();
        console.log("Respuesta cruda del servidor:", result);

        if (result?.level && result.probability !== undefined) {
            const message = `El mensaje "${text}" tiene un nivel de agresividad: "${result.level}" con una probabilidad de: "${result.probability.toFixed(2)}"`;
            console.log("Respuesta completa del servidor:", { message });
            return result;
        }

        throw new Error("La respuesta del servidor no contiene los datos esperados.");
    } catch (error) {
        console.error("Error al clasificar el texto:", error);
        return null; 
    }
}

const generateUniqueId = () => 
    'xxxx-xxxx-4xxx-yxxx-xxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });

const getPlatform = (url) => {
    const platforms = {
        'whatsapp.com': 'WhatsApp',
        'facebook.com': 'Facebook',
        'twitter.com': 'Twitter',
        'x.com': 'Twitter',
        'linkedin.com': 'LinkedIn',
        'telegram.org': 'Telegram',
        'tiktok.com': 'TikTok'
    };
    
    return Object.entries(platforms).find(([key]) => url.includes(key))?.[1] || 'Desconocida';
};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log("Mensaje recibido en background.js:", message);

    chrome.storage.local.get("deviceId", result => {
        if (!result.deviceId) {
            const deviceId = generateUniqueId();
            chrome.storage.local.set({ deviceId });
            console.log("ID del dispositivo generado:", deviceId);
        }
    });
  
    if (message.type === "toggleExtension") {
        isExtensionEnabled = message.enabled;
        chrome.storage.local.set({ extensionEnabled: isExtensionEnabled });
        console.log(`La extensión está ${isExtensionEnabled ? "ACTIVADA" : "DESACTIVADA"}`);
        updateContentScriptState();
    } else if (message.type === "classifyText" && isExtensionEnabled) {
        classifyText(message.text).then(response => {
            console.log("Respuesta de clasificación:", response);
            if (response) {
                sendResponse(response);
  
                const timestamp = new Date().toLocaleString();
                const url = sender.tab?.url || '';
                const platform = getPlatform(url);
  
                saveLogEntry(platform, timestamp, message.text, response.level);
  
                if (response.level === "Sexismo" || response.level === "Violencia") {
                    const icon = response.level === "Violencia" 
                        ? '../icons/icon2_Violence.png' 
                        : '../icons/icon3_Advertence.png';
                    
                    const notificationMessage = response.level === "Violencia"
                        ? `El mensaje: "${truncateText(message.text, 20)}" tiene un nivel de agresividad de: "${response.level}". El mensaje tiene un alto grado de violencia.`
                        : `El mensaje: "${truncateText(message.text, 20)}" tiene un nivel de agresividad de: "${response.level}", por favor cuida tus palabras.`;
  
                    chrome.notifications.create({
                        type: 'basic',
                        iconUrl: icon,
                        title: 'Clasificación de mensaje',
                        message: notificationMessage
                    });
                }
            } else {
                sendResponse({ error: "No se pudo clasificar el texto" });
            }
        }).catch(error => {
            console.error("Error en classifyText:", error);
            sendResponse({ error: "Ocurrió un error al intentar clasificar el texto" });
        });
        return true;
    }
});