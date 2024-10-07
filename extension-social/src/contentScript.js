// contentScript.js

// Función para extraer texto de la página
function extractText() {
    // Implementar lógica para extraer texto relevante
    const text = document.body.innerText; // Ejemplo simple
    return text;
  }
  
  // Verificar si la extensión está activada antes de enviar el mensaje
  chrome.storage.local.get(['extensionEnabled'], function (result) {
    const isEnabled = result.extensionEnabled !== false; // Por defecto, está activada
    if (isEnabled) {
      const text = extractText();
      chrome.runtime.sendMessage({ type: 'classify', text: text });
    }

    
  });

  // Escuchar mensajes desde el background script
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (message.type === 'extensionStatusChanged') {
      const isEnabled = message.enabled;
      if (isEnabled) {
        // Si se ha activado, extraer y procesar el texto
        const text = extractText();
        chrome.runtime.sendMessage({ type: 'classify', text: text });
      } else {
        // Si se ha desactivado, detener cualquier procesamiento
        // ...
      }
    }
  });
  
  