// background.js

import { pipeline } from '@xenova/transformers';

let classifier = null;
let isExtensionEnabled = true; // Por defecto, la extensión está activada

// Cargar el modelo al iniciar la extensión
async function loadModel() {
    if (!classifier) {
        classifier = await pipeline('text-classification', 'path/to/your/model');
      }
}

loadModel();

// Obtener el estado inicial de la extensión
chrome.storage.local.get(['extensionEnabled'], function (result) {
  isExtensionEnabled = result.extensionEnabled !== false; // Si es undefined o true, está activada
});

// Escuchar cambios en el estado de la extensión desde el popup
chrome.runtime.onMessage.addListener(async function (message, sender, sendResponse) {
    if (message.type === 'classify' && isExtensionEnabled) {
      await loadModel(); // Cargar el modelo si aún no está cargado
      const text = message.text;
      const result = await classifier(text);
      // ...
    }
  });

  
// Escuchar mensajes de los scripts de contenido
chrome.runtime.onMessage.addListener(async function (message, sender, sendResponse) {
  if (message.type === 'classify' && isExtensionEnabled) {
    const text = message.text;
    const result = await classifier(text);
    // Procesar el resultado, guardar logs y enviar notificaciones si es necesario
    // Por ejemplo:
    saveLog(result);
    sendNotification(result);
  }
});

// Función para guardar logs en chrome.storage.local
function saveLog(result) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    deviceName: navigator.userAgent, // O alguna otra forma de obtener el nombre del equipo
    violenceType: result[0].label,
  };

  chrome.storage.local.get(['logs'], function (data) {
    const logs = data.logs || [];
    logs.push(logEntry);
    chrome.storage.local.set({ logs: logs });
  });
}

// Notificar a los scripts de contenido sobre el cambio de estado
chrome.tabs.query({}, function (tabs) {
    tabs.forEach(function (tab) {
      chrome.tabs.sendMessage(tab.id, { type: 'extensionStatusChanged', enabled: isExtensionEnabled });
    });
  });

// Función para enviar notificaciones al usuario
function sendNotification(result) {
  // Implementar si es necesario
}
