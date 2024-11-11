document.addEventListener("DOMContentLoaded", function () {
  const toggleSwitch = document.getElementById("toggle-switch");
  const statusText = document.getElementById("status");

  // Escuchar cambios en el interruptor
  toggleSwitch.addEventListener("change", () => {
    const isEnabled = toggleSwitch.checked;
    
    // Cambiar el texto del estado según el estado de la extensión
    statusText.textContent = isEnabled
      ? "La extensión está ACTIVADA"
      : "La extensión está DESACTIVADA";

      chrome.storage.local.set({ extensionEnabled: isEnabled });

    // Enviar mensaje al background.js para activar/desactivar la extensión
    chrome.runtime.sendMessage({ type: "toggleExtension", enabled: isEnabled });
  });

  // Inicializar el estado del interruptor y el texto de estado
  chrome.storage.local.get(["extensionEnabled"], (result) => {
    const isEnabled = result.extensionEnabled !== false;
    toggleSwitch.checked = isEnabled;
    statusText.textContent = isEnabled
      ? "La extensión está ACTIVADA"
      : "La extensión está DESACTIVADA";
  });
});
