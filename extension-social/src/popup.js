document.addEventListener('DOMContentLoaded', function () {
  const toggleSwitch = document.getElementById('toggle-switch');
  const statusText = document.getElementById('status');

  // Leer el estado guardado de la extensión cuando se abre el popup
  chrome.storage.local.get(['extensionEnabled'], function (result) {
    const isEnabled = result.extensionEnabled !== false; // Por defecto, está activada
    updateUI(isEnabled);
  });

  // Manejar el cambio de estado del switch
  toggleSwitch.addEventListener('change', function () {
    const isEnabled = toggleSwitch.checked;

    // Guardar el nuevo estado de la extensión
    chrome.storage.local.set({ extensionEnabled: isEnabled }, function () {
      updateUI(isEnabled);
      // Notificar al background script sobre el cambio de estado
      chrome.runtime.sendMessage({ type: 'toggleExtension', enabled: isEnabled }, function(response) {
        console.log("Mensaje enviado al background:", response);
      });
    });
  });

  // Función para actualizar la interfaz visual del popup
  function updateUI(isEnabled) {
    toggleSwitch.checked = isEnabled;
    if (isEnabled) {
      statusText.textContent = 'La extensión está ACTIVADA';
    } else {
      statusText.textContent = 'La extensión está DESACTIVADA';
    }
  }
});