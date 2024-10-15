console.log("El script de contenido se ha cargado en la página");
// Establecer una conexión persistente con el background script
const port = chrome.runtime.connect({ name: 'content-background' });

// Función para extraer texto visible de la página
function extractVisibleText() {
  const elements = document.querySelectorAll('body *:not(script):not(style)');
  let visibleText = '';

  // Recorrer todos los elementos y extraer su texto
  elements.forEach((element) => {
    const style = window.getComputedStyle(element);
    if (style.display !== 'none' && style.visibility !== 'hidden') {
      visibleText += element.innerText + ' ';
    }
  });

  console.log("Texto visible extraído:", visibleText.trim()); // Verificar que el texto se está extrayendo correctamente
  return visibleText.trim();
}

// Enviar el texto al background script para su procesamiento
function sendTextToBackground(text) {
  if (typeof text !== 'string') {
    console.error("Error: El texto que se intentó enviar no es una cadena:", text);
    return;
  }
  console.log("Enviando texto al background script:", text); // Verificar que el texto se está enviando
  port.postMessage({ type: 'processText', text: text });

  // Escuchar la respuesta del background script
  port.onMessage.addListener(function (message) {
    if (message.type === 'classificationResult') {
      console.log("Resultado de la clasificación recibido:", message.result);
      if (message.result[0].label === 'LABEL_1') {
        alert('Se ha detectado contenido violento.');
      }
    }
  });
}

// Verificar si la extensión está activada
chrome.storage.local.get(['extensionEnabled'], function (result) {
  const isEnabled = result.extensionEnabled !== false; // Por defecto, está activada
  console.log("Estado de la extensión (activada):", isEnabled); // Verificar el estado de la extensión
  if (isEnabled) {
    const text = extractVisibleText();
    sendTextToBackground(text);
  }
});

// Escuchar cambios en el estado de la extensión
chrome.storage.onChanged.addListener(function (changes, areaName) {
  if (areaName === 'local' && changes.extensionEnabled) {
    const isEnabled = changes.extensionEnabled.newValue;
    console.log("Cambio en el estado de la extensión:", isEnabled); // Verificar cambios en el estado de la extensión
    if (isEnabled) {
      const text = extractVisibleText();
      sendTextToBackground(text);
    }
  }
});
