import CryptoJS from "crypto-js";

let isExtensionEnabled = true;

// Función para guardar entradas de registro
function saveLogEntry(platform, timestamp, message, aggressionLevel) {
    chrome.storage.local.get(["deviceId", "macAddress"], (result) => {
        const logEntry = {
            deviceId: result.deviceId || "Unknown",
            macAddress: result.macAddress || "Unknown",
            platform,
            timestamp,
            message,
            aggressionLevel
        };

        chrome.storage.local.get({ logs: [] }, (storageResult) => {
            const logs = storageResult.logs;
            logs.push(logEntry);
            chrome.storage.local.set({ logs }, () => {
            });
        });
    });
}

// Función para enviar el estado de la extensión a los content scripts
function updateContentScriptState() {
    chrome.tabs.query({}, (tabs) => 
        tabs.forEach((tab) => 
            chrome.tabs.sendMessage(tab.id, { type: 'updateState', enabled: isExtensionEnabled })
        )
    );
}

// Función para truncar texto si es demasiado largo
const truncateText = (text, maxLength = 20) => 
    text.length > maxLength ? text.substring(0, maxLength) + "..." : text;

// Función para clasificar texto usando el servidor Flask
async function classifyText(text, platform) {
    try {
        const encryptionKeyHex = await new Promise((resolve) => {
            chrome.storage.local.get(["encryptionKey"], (result) => {
                resolve(result.encryptionKey);
            });
        });

        const encryptionKey = CryptoJS.enc.Hex.parse(encryptionKeyHex);
        const iv = CryptoJS.lib.WordArray.random(16); 

        // Cifrar el texto
        const encrypted = CryptoJS.AES.encrypt(text, encryptionKey, { iv: iv });
        const encryptedText = encrypted.ciphertext.toString(CryptoJS.enc.Hex);
        const ivHex = iv.toString(CryptoJS.enc.Hex);

        // --- Nuevo: log del texto cifrado en la extensión ---
        // console.log("Texto original:", text);
        // console.log("Texto cifrado (hex):", encryptedText);
        // console.log("IV (hex):", ivHex);


        const deviceId = await new Promise((resolve) => {
            chrome.storage.local.get(["deviceId"], (result) => {
                resolve(result.deviceId || "Unknown");
            });
        });

        const response = await fetch('http://localhost:5000/classify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: encryptedText, platform, deviceId, iv: ivHex })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, cuerpo: ${errorText}`);
        }

        const result = await response.json();
        //console.log("Respuesta cruda del servidor:", result);

        if (result?.level && result.probability !== undefined) {
            const message = `The message "${text}" has a level of aggressiveness: "${result.level}" with a probability of: "${result.probability.toFixed(2)}"`;
            //console.log("Respuesta completa del servidor:", { message });
            return result;
        }

        throw new Error("The server response does not contain the expected data.");
    } catch (error) {
        console.error("Error when sorting text:", error);
        return null; 
    }
}

// Función para obtener la dirección MAC desde el servidor Flask
async function getMacAddress() {
    try {
        const response = await fetch('http://localhost:5000/get-mac');
        if (!response.ok) throw new Error(`Error in the application: ${response.statusText}`);

        const data = await response.json();
        if (data.mac) {
            console.log("MAC address obtained:", data.mac);
            chrome.storage.local.set({ macAddress: data.mac });
        } else {
            console.error("Could not obtain MAC address");
        }
    } catch (error) {
        console.error("Error obtaining MAC address:", error);
    }
}

// Generar un ID único para los dispositivos
const generateUniqueId = () => 
    'xxxx-xxxx-4xxx-yxxx-xxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });

// Función para determinar la plataforma en base a la URL
const getPlatform = (url) => {
    const platforms = {
        'whatsapp.com': 'WhatsApp',
        'facebook.com': 'Facebook',
        'twitter.com': 'Twitter',
        'x.com': 'Twitter',
        'linkedin.com': 'LinkedIn',
        'telegram.org': 'Telegram',
        'tiktok.com': 'TikTok',
        'outlook.com': 'Outlook',
        'outlook.office.com': 'Outlook',
        'outlook.office365.com': 'Outlook',
        
    };

    return Object.entries(platforms).find(([key]) => url.includes(key))?.[1] || 'Desconocida';
};

// Escuchar mensajes desde content scripts o popup.js
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    //console.log("Mensaje recibido en background.js:", message);

    // Verificar si existen deviceId y macAddress, y generarlos si no
    chrome.storage.local.get(["deviceId", "macAddress"], (result) => {
        if (!result.deviceId) {
            const deviceId = generateUniqueId();
            chrome.storage.local.set({ deviceId });
            //console.log("ID del dispositivo generado:", deviceId);
        }

        if (!result.macAddress) {
            getMacAddress();
        }
    });

    if (message.type === "toggleExtension") {
        isExtensionEnabled = message.enabled;
        chrome.storage.local.set({ extensionEnabled: isExtensionEnabled });
        console.log(`The extension is ${isExtensionEnabled ? "ON" : "OFF"}`);
        updateContentScriptState();
    } else if (message.type === "classifyText" && isExtensionEnabled) {
        const url = sender.tab?.url || '';
        const platform = getPlatform(url);
        classifyText(message.text, platform).then((response) => {
            if (response) {
                sendResponse(response);

                const timestamp = new Date().toLocaleString();
                const url = sender.tab?.url || '';
                const platform = getPlatform(url);

                saveLogEntry(platform, timestamp, message.text, response.level);

                if (message.type === "notify") {
                    const icon = message.level === "Violence"
                        ? '../icons/icon2_Violence.png'
                        : '../icons/icon3_Advertence.png';
            
                    const notificationMessage = message.level === "Violence"
                        ? `The message: "${truncateText(message.text, 20)}" has an aggressiveness level of: "${message.level}". The message has a high degree of violence.`
                        : `The message: "${truncateText(message.text, 20)}" has an aggressiveness level of: "${message.level}", please watch your words.`;
            
                    chrome.notifications.create({
                        type: 'basic',
                        iconUrl: icon,
                        title: 'Clasificación de mensaje',
                        message: notificationMessage
                    });
                }

                if (response.level === "Sexism" || response.level === "Violence") {
                    const icon = response.level === "Violence"
                        ? '../icons/icon2_Violence.png'
                        : '../icons/icon3_Advertence.png';

                    const notificationMessage = response.level === "Violence"
                        ? `The message: "${truncateText(message.text, 20)}" has an aggressiveness level of: "${response.level}".  The message has a high degree of violence.`
                        : `The message: "${truncateText(message.text, 20)}" has an aggressiveness level of: "${response.level}", please watch your words.`;

                    chrome.notifications.create({
                        type: 'basic',
                        iconUrl: icon,
                        title: 'Clasificación de mensaje',
                        message: notificationMessage
                    });
                }
            } else {
                sendResponse({ error: "Text could not be classified" });
            }
        }).catch((error) => {
            console.error("Error in classifyText:", error);
            sendResponse({ error: "An error occurred while trying to classify the text" });
        });
        return true; 
    }
});

// Llamar a las funciones para generar el ID y obtener la dirección MAC al instalarse la extensión
chrome.runtime.onInstalled.addListener(() => {
    const deviceId = generateUniqueId();
    chrome.storage.local.set({ deviceId }, () => {
        //console.log("ID único generado al instalar la extensión:", deviceId);
    });
    // Generar clave de cifrado única
    const encryptionKey = generateEncryptionKey();
    chrome.storage.local.set({ encryptionKey }, () => {
        //console.log("Clave de cifrado generada y almacenada:", encryptionKey);
    });

    // Enviar deviceId y encryptionKey al servidor
    sendEncryptionKeyToServer(deviceId, encryptionKey);

    getMacAddress();
});

// Generar una clave de cifrado aleatoria
function generateEncryptionKey() {
    const key = CryptoJS.lib.WordArray.random(32); // Clave de 256 bits
    return key.toString(CryptoJS.enc.Hex);
}

// Función para enviar la clave de cifrado al servidor
function sendEncryptionKeyToServer(deviceId, encryptionKey) {
    fetch('http://localhost:5000/register-device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, encryptionKey })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`Error in the application: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        console.log('Encryption key successfully sent to the server:', data);
    })
    .catch(error => {
        console.error('Error sending encryption key to server:', error);
    });
}
