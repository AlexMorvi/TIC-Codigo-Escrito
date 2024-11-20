document.addEventListener("DOMContentLoaded", () => {
  const toggleSwitch = document.getElementById("toggle-switch");
  const statusText = document.getElementById("status");

  // Actualiza el estado del texto y el almacenamiento
  function updateStatusText(isEnabled) {
    statusText.textContent = isEnabled
      ? "La extensión está ACTIVADA"
      : "La extensión está DESACTIVADA";
    chrome.storage.local.set({ extensionEnabled: isEnabled });
  }

  // Escuchar cambios en el interruptor
  toggleSwitch.addEventListener("change", () => {
    const isEnabled = toggleSwitch.checked;
    updateStatusText(isEnabled);
    
    // Enviar mensaje al background.js para activar/desactivar la extensión
    chrome.runtime.sendMessage({ type: "toggleExtension", enabled: isEnabled });
  });

  // Inicializar el estado del interruptor y el texto de estado
  chrome.storage.local.get(["extensionEnabled"], (result) => {
    const isEnabled = result.extensionEnabled !== false;
    toggleSwitch.checked = isEnabled;
    updateStatusText(isEnabled);
  });
});
