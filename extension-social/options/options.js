document.addEventListener('DOMContentLoaded', () => {
    // Obtener los registros guardados en el almacenamiento local de Chrome
    chrome.storage.local.get({ logs: [] }, (result) => {
        const logs = result.logs;
        const logTable = document.getElementById('logTable');
        
        // Añadir cada registro a la tabla
        logs.forEach(log => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${log.author}</td>
                <td>${log.timestamp}</td>
                <td>${log.message}</td>
                <td>${log.aggressionLevel}</td>
            `;
            logTable.appendChild(row);
        });
    });
});

document.getElementById('clearLogs').addEventListener('click', () => {
    chrome.storage.local.set({ logs: [] }, () => {
        // Limpia la tabla después de eliminar los registros
        document.getElementById('logTable').innerHTML = '';
        console.log("Todos los registros han sido eliminados.");
    });
});

// Código para exportar a Excel
const downloadExcelButton = document.getElementById('downloadExcel');
const logTableBody = document.getElementById('logTable');

downloadExcelButton.addEventListener('click', () => {
  const data = [];

  // Iterar sobre las filas de la tabla y recopilar los datos
  const rows = logTableBody.getElementsByTagName('tr');
  for (let i = 0; i < rows.length; i++) {
    const cells = rows[i].getElementsByTagName('td');
    const rowData = {
      Autor: cells[0].textContent,
      Hora: cells[1].textContent,
      Mensaje: cells[2].textContent,
      'Nivel de Agresividad': cells[3].textContent
    };
    data.push(rowData);
  }

  // Utilizar la librería XLSX para generar el archivo Excel
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Registros');
  XLSX.writeFile(workbook, 'registros_de_mensajes.xlsx');
});