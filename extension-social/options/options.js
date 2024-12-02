function sendDeviceInfoToServer(deviceId, platforms) {
    fetch('http://localhost:5000/register-device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, platforms })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`Error en la solicitud: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        console.log('Información del dispositivo enviada exitosamente:', data);
    })
    .catch(error => {
        console.error('Error al enviar la información del dispositivo:', error);
    });
}


document.addEventListener('DOMContentLoaded', () => {
    const logTable = document.getElementById('logTable');
    const noLogsRow = document.getElementById('noLogs');
  
    function renderLogs(logs) {
        // Clear existing logs
        logTable.innerHTML = '';
  
        if (logs.length === 0) {
            noLogsRow.style.display = 'table-row';
            return;
        }
  
        // Hide no logs message
        noLogsRow.style.display = 'none';
  
        // Add logs to table
        logs.forEach(log => {
            const row = logTable.insertRow();
            row.innerHTML = `
                <td>${log.deviceId || "Desconocido"}</td>
                <td>${log.platform}</td>
                <td>${log.timestamp}</td>
                <td>${truncateMessage(log.message)}</td>
                <td>${log.aggressionLevel}</td>
            `;
  
            // Agregar evento para enviar la clasificación al hacer click en la fila
            row.addEventListener('click', () => {
                classifyMessage(log.message, log.platform);
            });
        });
    }
  
    // Truncate long messages
    function truncateMessage(message, maxLength = 50) {
        return message.length > maxLength 
            ? message.substring(0, maxLength) + '...' 
            : message;
    }
  
    // Load logs from storage
    chrome.storage.local.get({ logs: [] }, (result) => {
        renderLogs(result.logs);
    });
    chrome.storage.local.get({ deviceId: null, logs: [] }, (result) => {
        const deviceId = result.deviceId || "Desconocido";
        const logs = result.logs;
        renderLogs(logs);

        // Obtener las plataformas únicas de los logs
        const platforms = [...new Set(logs.map(log => log.platform))];

        // Enviar deviceId y plataformas al servidor
        sendDeviceInfoToServer(deviceId, platforms);
    });
  
    // Clear logs button
    document.getElementById('clearLogs').addEventListener('click', () => {
        chrome.storage.local.set({ logs: [] }, () => {
            renderLogs([]);
            console.log("Todos los registros han sido eliminados.");
        });
    });
  
    // Export to Excel
    document.getElementById('downloadExcel').addEventListener('click', () => {
        chrome.storage.local.get({ logs: [] }, (result) => {
            const data = result.logs.map(log => ({
                'ID': log.deviceId || "Desconocido",
                'Plataforma': log.platform,
                'Hora': log.timestamp,
                'Mensaje': log.message,
                'Nivel de Agresividad': log.aggressionLevel
            }));
  
            // Use XLSX to generate Excel file
            const workbook = XLSX.utils.book_new();
            const worksheet = XLSX.utils.json_to_sheet(data);
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Registros');
            XLSX.writeFile(workbook, 'registros_de_mensajes.xlsx');
        });
    });
  });
  