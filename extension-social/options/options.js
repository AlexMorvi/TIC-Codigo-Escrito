// Función para enviar información del dispositivo al servidor.
function sendDeviceInfoToServer(deviceId, platforms) {
    // Realiza una solicitud POST al servidor Flask con el ID del dispositivo y las plataformas.
    fetch('http://172.28.32.1:5000/register-device', {
        method: 'POST', // Método HTTP POST.
        headers: { 'Content-Type': 'application/json' }, // Indica que se envía JSON.
        body: JSON.stringify({ deviceId, platforms }) // Cuerpo de la solicitud en formato JSON.
    })
    .then(response => {
        // Verifica si la respuesta del servidor es correcta.
        if (!response.ok) {
            throw new Error(`Error in the application: ${response.status}`); // Lanza un error si no es correcta.
        }
        return response.json(); // Convierte la respuesta en JSON.
    })
    .then(data => {
        // Imprime en la consola la confirmación del registro exitoso.
        console.log('Device information sent successfully:', data);
    })
    .catch(error => {
        // Maneja errores al enviar la información.
        console.error('Error sending device information:', error);
    });
}

// Evento principal que espera a que el DOM esté completamente cargado.
document.addEventListener('DOMContentLoaded', () => {
    // Obtiene los elementos HTML relevantes por su ID.
    const logTable = document.getElementById('logTable'); // Tabla donde se mostrarán los logs.
    const noLogsRow = document.getElementById('noLogs'); // Fila que muestra "No message logs detected".

    // Función para renderizar los logs en la tabla.
    function renderLogs(logs) {
        // Limpia la tabla antes de renderizar los logs.
        logTable.innerHTML = '';

        // Si no hay logs, muestra el mensaje "No message logs detected".
        if (logs.length === 0) {
            noLogsRow.style.display = 'table-row'; // Muestra la fila con el mensaje.
            return;
        }

        // Oculta el mensaje "No logs" si hay registros.
        noLogsRow.style.display = 'none';

        // Itera sobre los logs y los agrega a la tabla.
        logs.forEach(log => {
            const row = logTable.insertRow(); // Inserta una nueva fila en la tabla.
            row.innerHTML = `
                <td>${log.deviceId || "Unknown"}</td> <!-- ID del dispositivo o "Unknown". -->
                <td>${log.platform}</td> <!-- Plataforma del mensaje (WhatsApp, Facebook, etc.). -->
                <td>${log.timestamp}</td> <!-- Fecha y hora del registro. -->
                <td>${truncateMessage(log.message)}</td> <!-- Mensaje truncado si es demasiado largo. -->
                <td>${log.aggressionLevel}</td> <!-- Nivel de agresividad clasificado. -->
            `;

            // Agrega un evento de clic a la fila para interactuar con el mensaje.
            row.addEventListener('click', () => {
                classifyMessage(log.message, log.platform); // Clasifica el mensaje seleccionado.
            });
        });
    }

    // Función para truncar mensajes largos a un tamaño máximo.
    function truncateMessage(message, maxLength = 50) {
        return message.length > maxLength 
            ? message.substring(0, maxLength) + '...' // Agrega "..." al final si el mensaje es demasiado largo.
            : message; // Devuelve el mensaje sin cambios si es corto.
    }

    // Carga los logs almacenados en el almacenamiento local.
    chrome.storage.local.get({ logs: [] }, (result) => {
        renderLogs(result.logs); // Renderiza los logs recuperados en la tabla.
    });

    // Carga adicional para obtener el ID del dispositivo y las plataformas.
    chrome.storage.local.get({ deviceId: null, logs: [] }, (result) => {
        const deviceId = result.deviceId || "Unknown"; // Obtiene el ID del dispositivo.
        const logs = result.logs; // Obtiene los logs almacenados.
        renderLogs(logs); // Renderiza los logs.

        // Obtiene las plataformas únicas de los logs.
        const platforms = [...new Set(logs.map(log => log.platform))]; // Extrae plataformas únicas.

        // Envía el ID del dispositivo y las plataformas al servidor.
        sendDeviceInfoToServer(deviceId, platforms);
    });

    // Botón para borrar todos los logs.
    document.getElementById('clearLogs').addEventListener('click', () => {
        // Limpia los logs en el almacenamiento local.
        chrome.storage.local.set({ logs: [] }, () => {
            renderLogs([]); // Limpia la tabla de logs.
            console.log("All records have been deleted."); // Mensaje en la consola.
        });
    });

    // Botón para exportar los logs a un archivo Excel.
    document.getElementById('downloadExcel').addEventListener('click', () => {
        // Obtiene los logs almacenados.
        chrome.storage.local.get({ logs: [] }, (result) => {
            // Convierte los logs en un formato compatible con Excel.
            const data = result.logs.map(log => ({
                'ID': log.deviceId || "Unknown",
                'Platform': log.platform,
                'Time': log.timestamp,
                'Message': log.message,
                'Level of Aggressiveness': log.aggressionLevel
            }));

            // Utiliza la biblioteca XLSX para generar un archivo Excel.
            const workbook = XLSX.utils.book_new(); // Crea un nuevo libro de Excel.
            const worksheet = XLSX.utils.json_to_sheet(data); // Convierte los datos en una hoja.
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Registrations'); // Añade la hoja al libro.
            XLSX.writeFile(workbook, 'message_records.xlsx'); // Descarga el archivo Excel.
        });
    });
});
