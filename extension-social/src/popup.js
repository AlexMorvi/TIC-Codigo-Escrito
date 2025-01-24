// Espera a que el DOM esté completamente cargado para ejecutar el código.
document.addEventListener("DOMContentLoaded", () => {
  // Obtiene el elemento del interruptor (toggle) del HTML por su ID.
  const toggleSwitch = document.getElementById("toggle-switch");
  // Obtiene el elemento del texto de estado del HTML por su ID.
  const statusText = document.getElementById("status");

  // Función para actualizar el texto de estado del popup y guardar el estado en el almacenamiento local.
  function updateStatusText(isEnabled) {
    // Cambia el texto según si la extensión está habilitada o deshabilitada.
    statusText.textContent = isEnabled
      ? "The extension is ON" // Texto mostrado si la extensión está habilitada.
      : "The extension is OFF"; // Texto mostrado si la extensión está deshabilitada.
    // Guarda el estado de la extensión (ON/OFF) en el almacenamiento local.
    chrome.storage.local.set({ extensionEnabled: isEnabled });
  }

  // Añade un listener al interruptor para detectar cambios de estado (activado/desactivado).
  toggleSwitch.addEventListener("change", () => {
    // Determina si el interruptor está activado o desactivado.
    const isEnabled = toggleSwitch.checked;
    // Actualiza el texto de estado y guarda el nuevo estado.
    updateStatusText(isEnabled);
    // Envía un mensaje al background.js para informar del cambio de estado.
    chrome.runtime.sendMessage({ type: "toggleExtension", enabled: isEnabled });
  });

  // Obtiene el estado actual de la extensión desde el almacenamiento local al cargar el popup.
  chrome.storage.local.get(["extensionEnabled"], (result) => {
    // Si no está definido, por defecto la extensión estará habilitada.
    const isEnabled = result.extensionEnabled !== false;
    // Establece el estado inicial del interruptor (marcado o no).
    toggleSwitch.checked = isEnabled;
    // Actualiza el texto de estado para reflejar el estado actual de la extensión.
    updateStatusText(isEnabled);
  });
});
