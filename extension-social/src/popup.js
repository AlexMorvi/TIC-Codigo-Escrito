// popup.js

document.addEventListener('DOMContentLoaded', function () {
    const toggleButton = document.getElementById('toggle-button');
    const statusText = document.getElementById('status');
  
    // Obtener el estado guardado de la extensión
    chrome.storage.local.get(['extensionEnabled'], function (result) {
      const isEnabled = result.extensionEnabled !== false; // Por defecto, está activada
      updateUI(isEnabled);
    });
  
    // Manejar el clic en el botón
    toggleButton.addEventListener('click', function () {
      chrome.storage.local.get(['extensionEnabled'], function (result) {
        const isEnabled = result.extensionEnabled !== false;
        const newStatus = !isEnabled;
  
        // Guardar el nuevo estado
        chrome.storage.local.set({ extensionEnabled: newStatus }, function () {
          // Actualizar la interfaz
          updateUI(newStatus);
  
          // Notificar al background script del cambio de estado
          chrome.runtime.sendMessage({ type: 'toggleExtension', enabled: newStatus });
        });
      });
    });
  
    // Función para actualizar la interfaz
    function updateUI(isEnabled) {
      if (isEnabled) {
        toggleButton.textContent = 'Desactivar extensión';
        statusText.textContent = 'La extensión está ACTIVADA';
      } else {
        toggleButton.textContent = 'Activar extensión';
        statusText.textContent = 'La extensión está DESACTIVADA';
      }
    }
  });
  