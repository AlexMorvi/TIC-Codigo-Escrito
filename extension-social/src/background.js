import { pipeline } from '@xenova/transformers';

let classifier = null;
let isExtensionEnabled = true; // Estado de la extensión

// Función para cargar el modelo
async function loadModel() {
  if (!classifier) {
    try {
      classifier = await pipeline('text-classification', {
        model: '/dist/model.safetensors',
        tokenizer: '/dist/tokenizer_config.json',
      });
      console.log("Modelo cargado correctamente");
    } catch (error) {
      console.error("Error al cargar el modelo:", error);
    }
  }
}

// Obtener el estado inicial de la extensión
chrome.storage.local.get(['extensionEnabled'], function (result) {
  isExtensionEnabled = result.extensionEnabled !== false; // Por defecto, está activada
  console.log("Estado inicial de la extensión (activada):", isExtensionEnabled);
});

// Escuchar mensajes desde el popup para activar o desactivar la extensión
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  console.log('Mensaje recibido:', message);
  console.log('Sender:', sender);
  if (message.type === 'toggleExtension') {
    isExtensionEnabled = message.enabled;
    console.log("Nuevo estado de la extensión:", isExtensionEnabled);
    // Guardar el nuevo estado en chrome.storage.local
    chrome.storage.local.set({ extensionEnabled: isExtensionEnabled }, function () {
      console.log('Estado de la extensión actualizado:', isExtensionEnabled);
    });
  }
});

// Función para procesar el texto
async function processText(text) {
  await loadModel();
  if (!isExtensionEnabled) {
    console.log("La extensión está desactivada, no se procesará el texto.");
    return;
  }
  if (typeof text !== 'string') {
    console.error('El texto proporcionado no es una cadena:', text);
    return;
  }

  console.log("Texto recibido para clasificar:", text);

  try {
    if (typeof classifier === 'function') {
      const result = await classifier(text);
      console.log("Resultado de la clasificación:", result);
      return result;
    } else {
      console.error("El clasificador no es una función:", classifier);
    }
  } catch (error) {
    console.error("Error al clasificar el texto:", error);
  }
}


// Escuchar conexiones desde content scripts
chrome.runtime.onConnect.addListener(function (port) {
  if (port.name === 'content-background') {
    console.log("Conexión establecida con content script");
    port.onMessage.addListener(async function (message) {
      if (message.type === 'processText') {
        const text = message.text;
        console.log("Texto recibido del content script:", text);
        await processText(text);
        await loadModel();
        const result = await classifier(text);
        const label = result[0].label;

        if (label === 'LABEL_1') {
          // Contenido violento detectado
          showNotification('Contenido violento detectado', 'Se ha detectado contenido violento en la página actual.');
          saveLog(label);
        }

        // Enviar respuesta al content script si es necesario
        port.postMessage({ type: 'classificationResult', result: result });
      }
    });
  }
});

// Función para mostrar notificaciones
function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: title,
    message: message,
  });
}

// Función para guardar logs
function saveLog(violenceType) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    deviceName: navigator.userAgent,
    violenceType: violenceType,
  };

  chrome.storage.local.get(['logs'], function (data) {
    const logs = data.logs || [];
    logs.push(logEntry);
    chrome.storage.local.set({ logs: logs });
  });
}


