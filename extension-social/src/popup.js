document.addEventListener("DOMContentLoaded", () => {
  const toggleSwitch = document.getElementById("toggle-switch");
  const statusText = document.getElementById("status");

  function updateStatusText(isEnabled) {
    statusText.textContent = isEnabled
      ? "The extension is ON"
      : "The extension is OFF";
    chrome.storage.local.set({ extensionEnabled: isEnabled });
  }

  toggleSwitch.addEventListener("change", () => {
    const isEnabled = toggleSwitch.checked;
    updateStatusText(isEnabled);
    chrome.runtime.sendMessage({ type: "toggleExtension", enabled: isEnabled });
  });

  chrome.storage.local.get(["extensionEnabled"], (result) => {
    const isEnabled = result.extensionEnabled !== false;
    toggleSwitch.checked = isEnabled;
    updateStatusText(isEnabled);
  });
});