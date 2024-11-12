let isExtensionEnabled = true;

function saveLogEntry(author, timestamp, message, aggressionLevel) {
  const logEntry = {
      author,
      timestamp,
      message,
      aggressionLevel
  };

  // Recuperar los registros actuales, agregar el nuevo y guardar
  chrome.storage.local.get({ logs: [] }, (result) => {
      const logs = result.logs;
      logs.push(logEntry);
      chrome.storage.local.set({ logs }, () => {
          console.log("Registro guardado:", logEntry);
      });
  });
}

// Función para enviar el estado de la extensión a los content scripts
function updateContentScriptState() {
  chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
          chrome.tabs.sendMessage(tab.id, { type: 'updateState', enabled: isExtensionEnabled });
      });
  });
}

// Función para truncar texto si es demasiado largo
function truncateText(text, maxLength = 20) {
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
}



async function classifyText(text) {
    try {
        const response = await fetch('http://localhost:5000/classify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, cuerpo: ${errorText}`);
        }

        const result = await response.json();
        console.log("Respuesta cruda del servidor:", result);

        if (result && result.level && result.probability !== undefined) {
            const message = `El mensaje "${text}" tiene un nivel de agresividad: "${result.level}" con una probabilidad de: "${result.probability.toFixed(2)}"`;
            console.log("Respuesta completa del servidor:", { message });
            return result;
        } else {
            throw new Error("La respuesta del servidor no contiene los datos esperados.");
        }

    } catch (error) {
        console.error("Error al clasificar el texto:", error);
        return null; 
    }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log("Mensaje recibido en background.js:", message);
  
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
  
                // Obtener la hora actual y el autor
                const timestamp = new Date().toLocaleString();
                const author = "Usuario"; // Puedes modificar este valor si tienes el nombre del autor real
  
                // Guardar el registro
                saveLogEntry(author, timestamp, message.text, response.level);
  
                // Mostrar la notificación solo si el nivel es "Sexismo" o "Violencia"
                if (response.level === "Sexismo" || response.level === "Violencia") {
                    let icon = '../icons/icon3_Advertence.png';
                    let notificationMessage = `El mensaje: "${truncateText(message.text, 20)}" tiene un nivel de agresividad de: "${response.level}", por favor cuida tus palabras.`;
                    
                    if (response.level === "Violencia") {
                        icon = '../icons/icon2_Violence.png';
                        notificationMessage = `El mensaje : "${truncateText(message.text, 20)}" tiene un nivel de agresividad de: "${response.level}". El mensaje tiene un alto grado de violencia.`;
                    }
  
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
  



/*
let isExtensionEnabled = true;

function saveLogEntry(author, timestamp, message, aggressionLevel) {
  const logEntry = {
      author,
      timestamp,
      message,
      aggressionLevel
  };

  // Recuperar los registros actuales, agregar el nuevo y guardar
  chrome.storage.local.get({ logs: [] }, (result) => {
      const logs = result.logs;
      logs.push(logEntry);
      chrome.storage.local.set({ logs }, () => {
          console.log("Registro guardado:", logEntry);
      });
  });
}

// Función para enviar el estado de la extensión a los content scripts
function updateContentScriptState() {
  chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
          chrome.tabs.sendMessage(tab.id, { type: 'updateState', enabled: isExtensionEnabled });
      });
  });
}

// Función para truncar texto si es demasiado largo
function truncateText(text, maxLength = 20) {
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
}



async function classifyText(text) {
    try {
        const response = await fetch('http://localhost:5000/classify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(HTTP error! status: ${response.status}, cuerpo: ${errorText});
        }

        const result = await response.json();
        console.log("Respuesta cruda del servidor:", result);

        if (result && result.level && result.probability !== undefined) {
            const message = El mensaje "${text}" tiene un nivel de agresividad: "${result.level}" con una probabilidad de: "${result.probability.toFixed(2)}";
            console.log("Respuesta completa del servidor:", { message });
            return result;
        } else {
            throw new Error("La respuesta del servidor no contiene los datos esperados.");
        }

    } catch (error) {
        console.error("Error al clasificar el texto:", error);
        return null; 
    }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Mensaje recibido en background.js:", message);

  if (message.type === "toggleExtension") {
      isExtensionEnabled = message.enabled;
      chrome.storage.local.set({ extensionEnabled: isExtensionEnabled });
      console.log(La extensión está ${isExtensionEnabled ? "ACTIVADA" : "DESACTIVADA"});
      updateContentScriptState();
  } else if (message.type === "classifyText" && isExtensionEnabled) {
      classifyText(message.text).then(response => {
          console.log("Respuesta de clasificación:", response);
          if (response) {
              sendResponse(response);

              // Obtener la hora actual y el autor
              const timestamp = new Date().toLocaleString();
              const author = "Usuario"; // Puedes modificar este valor si tienes el nombre del autor real

              // Guardar el registro
              saveLogEntry(author, timestamp, message.text, response.level);

              // Mostrar la notificación 
              let icon = '../icons/icon3_Advertence.png';
              let notificationMessage = El mensaje: "${truncateText(message.text, 20)}" tiene un nivel de agresividad de: "${response.level}", por favor cuida tus palabras.;
              if (response.level === "Violencia") {
                  icon = '../icons/icon2_Violence.png';
                  notificationMessage = El mensaje : "${truncateText(message.text, 20)}" tiene un nivel de agresividad de: "${response.level}". El mensaje tiene un alto grado de violencia.;
              }
              chrome.notifications.create({
                  type: 'basic',
                  iconUrl: icon,
                  title: 'Clasificación de mensaje',
                  message: notificationMessage
              });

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
 */