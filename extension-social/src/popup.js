// Espera a que el DOM esté completamente cargado para ejecutar el código.
document.addEventListener("DOMContentLoaded", () => {
  // Obtiene el elemento del texto de estado del HTML por su ID.
  const statusText = document.getElementById("status");
  const unlockSection = document.getElementById("unlock-section");
  const unlockPassword = document.getElementById("unlock-password");
  const unlockButton = document.getElementById("unlock-button");
  const unlockStatus = document.getElementById("unlock-status");
  const openLogsButton = document.getElementById("open-logs");

  // Función para actualizar el texto de estado del popup y guardar el estado en el almacenamiento local.
  function updateStatusText() {
    statusText.textContent = "Protección activa";
  }


  function updateUnlockVisibility(isBlocked) {
    unlockSection.style.display = isBlocked ? "block" : "none";
    if (!isBlocked) {
      unlockPassword.value = "";
      unlockStatus.textContent = "";
    }
  }

  // Obtiene el estado actual del bloqueo al cargar el popup.
  chrome.storage.local.get(["internetBlocked"], (result) => {
    updateStatusText();
    updateUnlockVisibility(result.internetBlocked === true);
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.internetBlocked) {
      updateUnlockVisibility(changes.internetBlocked.newValue === true);
    }
  });

  function tryUnlock() {
    const password = unlockPassword.value.trim();
    if (!password) {
      unlockStatus.textContent = "Ingresa la contraseña.";
      unlockStatus.style.color = "#B71C1C";
      return;
    }

    unlockButton.disabled = true;
    unlockStatus.textContent = "Desbloqueando...";
    unlockStatus.style.color = "#666";

    chrome.runtime.sendMessage({ type: "unblockInternet", password }, (response) => {
      unlockButton.disabled = false;
      if (chrome.runtime.lastError) {
        unlockStatus.textContent = "Error de comunicación con la extensión.";
        unlockStatus.style.color = "#B71C1C";
        return;
      }

      if (response?.success) {
        unlockStatus.textContent = "Internet desbloqueado correctamente.";
        unlockStatus.style.color = "#2E7D32";
        unlockPassword.value = "";
        updateUnlockVisibility(false);
      } else {
        unlockStatus.textContent = response?.error || "Contraseña incorrecta.";
        unlockStatus.style.color = "#B71C1C";
      }
    });
  }

  unlockButton.addEventListener("click", tryUnlock);

  unlockPassword.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      tryUnlock();
    }
  });

  openLogsButton.addEventListener("click", () => {
    const url = chrome.runtime.getURL("options/options.html");
    chrome.tabs.create({ url });
  });
});
