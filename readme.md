# Sistema de Bloqueo de Internet - Guía de Instalación y Uso

## Proyecto Académico - Escuela Politécnica Nacional
**Desarrollo de un prototipo para bloquear contenido abusivo en plataformas educativas en línea**

---

## 📋 Descripción General

Este sistema bloquea temporalmente el acceso a internet cuando detecta contenido abusivo en plataformas educativas:
- **Violencia**: Bloqueo inmediato al primer mensaje violento detectado
- **Sexismo**: Bloqueo después de 5 mensajes sexistas acumulados
- **Registro completo**: Todas las acciones quedan registradas en base de datos para auditoría

Etiquetas actuales que devuelve el servidor:
- `No Offensive`
- `Humor and Offensive Comments`
- `Sexism`
- `Violence`

---

## ⚙️ Cómo Funciona (Seguro y Transparente)

El sistema utiliza **Windows Firewall** de manera legítima:

1. **Detección**: La extensión detecta contenido ofensivo usando IA
2. **Clasificación**: El servidor clasifica el mensaje (`No Offensive`, `Humor and Offensive Comments`, `Sexism`, `Violence`)
3. **Acción**: Si se cumplen las reglas, se ejecuta el bloqueo
4. **Firewall**: Script PowerShell crea una regla en Windows Firewall para bloquear internet
5. **Auditoría**: Todas las acciones se registran en la base de datos

### Regla de Firewall
- **Nombre**: `EPN_ContentFilter_BlockAll`
- **Tipo**: Regla de salida (Outbound)
- **Acción**: Bloquear tráfico hacia internet
- **Alcance**: Solo tráfico remoto (no afecta red local)

---

## 🔧 Requisitos Previos

### 1. Sistema Operativo
- Windows 10/11 (con PowerShell 5.1+)

### 2. Permisos
- **Administrador**: Los scripts de firewall requieren permisos de administrador
- El usuario será notificado mediante UAC (User Access Control)

### 3. Software
- Python 3.10+ con entorno virtual configurado
- Node.js (para compilar la extensión)
- Navegador Chrome/Edge

---

## 📦 Instalación

### Paso 1: Configurar el Servidor Python

```powershell
# Navegar al directorio del proyecto
cd "C:\Users\ariel.morales\Documents\UiPath\AutoConsultaPrecios\Aplicacion"

# Activar el entorno virtual
.\.venv\Scripts\Activate.ps1

# Instalar dependencias (si no están instaladas)
pip install flask transformers torch psutil pycryptodome

# Iniciar el servidor
python server.py
```

El servidor debe estar corriendo en `http://localhost:5000`

#### Nota sobre el tokenizer (primer arranque)
El servidor carga el modelo local desde `./modelo_local`. Si faltan archivos del tokenizer en esa carpeta, el servidor **descargará** un tokenizer base (por defecto `dccuchile/bert-base-spanish-wwm-cased`) y lo guardará en `./modelo_local`.

- Si vas a probar el bloqueo de internet, **arranca el servidor al menos una vez con internet disponible** para que el tokenizer pueda “bootstrapearse”.
- Puedes cambiar el tokenizer con la variable de entorno `TOKENIZER_MODEL`.

### Paso 2: Compilar la Extensión

```powershell
# Navegar a la carpeta de la extensión
cd "\Aplicacion\extension-social"

# Instalar dependencias
npm install

# Compilar la extensión
npm run build
```

### Paso 3: Cargar la Extensión en Chrome

1. Abrir Chrome/Edge
2. Ir a `chrome://extensions/` o `edge://extensions/`
3. Activar **"Modo de desarrollador"**
4. Clic en **"Cargar extensión sin empaquetar"**
5. Seleccionar la carpeta: `extension-social` (la que contiene `manifest.json`)

> Importante: `npm run build` genera los bundles en `extension-social/dist`, pero Chrome/Edge debe cargar la carpeta raíz porque ahí están `manifest.json`, `popup.html`, `options/`, `icons/`, etc.

---

## 🚀 Uso del Sistema

### Funcionamiento Automático

1. **Activar la extensión**: Usar el interruptor en el popup de la extensión
2. **Navegar**: Ingresar a plataformas educativas (Moodle, Teams, Google Classroom, etc.)
3. **Escribir**: El sistema monitorea automáticamente los mensajes
4. **Notificaciones**: Recibirás alertas sobre el nivel de agresividad detectado

### Bloqueo de Internet

Cuando se detecta contenido que cumple las reglas:

1. Se mostrará una **notificación de Windows**
2. Aparecerá un cuadro de **UAC solicitando permisos de administrador**
3. El usuario debe **aprobar la acción** para que el bloqueo se ejecute
4. Internet quedará bloqueado hasta que se desbloquee manualmente

### Desbloquear Internet Manualmente

#### Opción 1: Endpoint del Servidor
```powershell
# Desde PowerShell o terminal
curl -X POST http://localhost:5000/unblock-internet -H "Content-Type: application/json" -d '{}'
```

#### Opción 2: Script Directo
```powershell
# Ejecutar como administrador
powershell -ExecutionPolicy Bypass -File "Aplicacion\scripts\unblockInternet.ps1"
```

#### Opción 3: Firewall de Windows (Manual)
1. Abrir **Windows Defender Firewall con seguridad avanzada**
2. Ir a **Reglas de salida**
3. Buscar la regla: `EPN_ContentFilter_BlockAll`
4. Clic derecho → **Eliminar regla**

#### Opción 4: Desde el popup de la extensión
Si el bloqueo se ejecutó desde la extensión, el popup muestra una sección de desbloqueo con contraseña. La contraseña está hardcodeada para la demo (ver `extension-social/src/background.js`) y se recomienda cambiarla antes de usar en un entorno real.

---

## 🔌 Endpoints del Servidor (HTTP)

Base URL: `http://localhost:5000`

- `GET /get-mac` → Devuelve `{ mac, macs }`.
- `POST /register-device` → Registra/actualiza dispositivo.
  - Registro inicial: `{ deviceId, encryptionKey }`
  - Actualización de plataformas: `{ deviceId, platforms }`
- `POST /classify` → Clasifica texto cifrado.
  - Body: `{ text: <hex>, iv: <hex>, platform, deviceId }`
  - Response: `{ level, probability }`
- `POST /block-internet` → Ejecuta `scripts/blockInternet.ps1` elevando permisos (UAC).
  - Body opcional: `{ deviceId, reason }`
- `POST /unblock-internet` → Ejecuta `scripts/unblockInternet.ps1` elevando permisos (UAC).
  - Body opcional: `{ deviceId, reason }`
- `POST /reset-counter` → Resetea un contador interno del servidor (actualmente no es necesario para el flujo principal; el contador de sexismo se gestiona en la extensión).

---

## 📊 Auditoría y Logs

### Base de Datos SQLite: `logs.db`

#### Tabla: `devices`
Registra dispositivos y su llave de cifrado (persistente):
- `device_id`: ID del dispositivo
- `encryption_key`: clave AES en hex (se usa para descifrar lo que envía la extensión)
- `platforms_json`: plataformas reportadas por la extensión
- `registered_at`, `updated_at`

#### Tabla: `firewall_actions`
Registra todas las acciones de bloqueo/desbloqueo:
- `action`: "BLOCK" o "UNBLOCK"
- `device_id`: ID del dispositivo que originó la acción
- `reason`: Razón del bloqueo (ej: "Contenido violento detectado")
- `timestamp`: Fecha y hora
- `success`: 1 si exitoso, 0 si falló
- `error_message`: Mensaje de error si hubo fallo

#### Tabla: `logs`
Registra todos los mensajes clasificados:
- `mac`: Dirección MAC del servidor
- `device_id`: ID del dispositivo
- `platform`: Plataforma (Moodle, Teams, etc.)
- `message`: Mensaje original **descifrado** (el cifrado es en tránsito entre extensión → servidor)
- `classification`: Resultado (No Offensive, Sexism, Violence, etc.)
- `salt`: Salt aleatorio usado para el hash
- `hash`: Hash SHA-256 para verificar integridad

### Logs de PowerShell

Ubicación: `scripts/firewall_actions.log`

Contiene registro detallado de cada acción de firewall:
```
[2026-01-18 15:30:45] =========================================
[2026-01-18 15:30:45] Iniciando bloqueo de internet...
[2026-01-18 15:30:45] Creando nueva regla de firewall...
[2026-01-18 15:30:46] Regla de firewall creada exitosamente
[2026-01-18 15:30:46] ÉXITO: Internet bloqueado correctamente
```

---

## 🔒 Seguridad y Consideraciones

### ✅ Aspectos Seguros
- **Transparente**: Usuario es notificado de cada acción
- **Requiere autorización**: UAC solicita aprobación del administrador
- **Auditable**: Todo queda registrado en base de datos
- **Reversible**: Puede desbloquearse fácilmente
- **Sin ofuscación**: Código claro y documentado
- **API oficial**: Usa comandos legítimos de Windows

### ⚠️ Consideraciones Importantes

1. **Permisos de Administrador**: 
   - Necesarios para modificar reglas de firewall
   - El usuario debe aprobar cada acción mediante UAC

2. **Bloqueo Global**:
   - Afecta TODO el tráfico de internet del equipo
   - Solo red local seguirá funcionando

3. **Educación del Usuario**:
   - Explicar claramente el propósito del sistema
   - Obtener consentimiento informado para uso académico

4. **Uso Académico**:
   - Este sistema es para DEMOSTRACIÓN EDUCATIVA
   - Debe usarse en entorno controlado
   - Para producción, considerar soluciones empresariales

---

## 🐛 Solución de Problemas

### El bloqueo no funciona

**Problema**: Script no se ejecuta
```powershell
# Verificar permisos de ejecución
Get-ExecutionPolicy

# Si está en Restricted, cambiar a RemoteSigned (como admin)
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**Problema**: Ruta incorrecta
- Verificar que los scripts estén en: `scripts/blockInternet.ps1` y `scripts/unblockInternet.ps1`
- Verificar que server.py pueda encontrar los scripts

### Verificar estado actual del firewall

```powershell
# Ver si la regla existe y está activa
Get-NetFirewallRule -DisplayName "EPN_ContentFilter_BlockAll" | Format-List

# Ver todas las reglas de bloqueo activas
Get-NetFirewallRule | Where-Object {$_.Enabled -eq $true -and $_.Action -eq "Block"} | Format-Table DisplayName, Direction, Action
```

### El servidor no responde

```powershell
# Verificar que el servidor esté corriendo
curl http://localhost:5000/get-mac

# Verificar logs del servidor
# Revisar la consola donde se ejecutó python server.py
```


---

## 📝 Ejemplos de Requests

### POST `/register-device`
Registro inicial (cuando se instala la extensión):
```json
{
  "deviceId": "device-uuid-here",
  "encryptionKey": "<hex-64>"
}
```

Actualización de plataformas (cuando se exportan logs/opciones):
```json
{
  "deviceId": "device-uuid-here",
  "platforms": ["Moodle", "Microsoft Teams"]
}
```

### POST `/classify`
Clasificación de texto cifrado (lo envía la extensión):
```json
{
  "text": "<ciphertext-hex>",
  "iv": "<iv-hex>",
  "platform": "Moodle",
  "deviceId": "device-uuid-here"
}
```

### POST `/block-internet`
Bloquea el acceso a internet (eleva permisos con UAC):
```json
{
  "deviceId": "device-uuid-here",
  "reason": "Contenido violento detectado"
}
```

### POST `/unblock-internet`
Restaura el acceso a internet (eleva permisos con UAC):
```json
{
  "deviceId": "device-uuid-here",
  "reason": "Desbloqueo manual por administrador"
}
```

---

## 👥 Equipo del Proyecto

- **Estudiante**: Ariel Alexander Morales Viracocha (Extensión), Sonia Elizabeth Silva Herrera (Servidor), Johan Sebastian Illicachi Manzano (Modelo de clásificación), Andrea Damarys Oña Calahorrano (Análisis de datos)
- **Profesor**: Patricio Xavier Zambrano Rodríguez
- **Institución**: Escuela Politécnica Nacional

---

## 📄 Licencia y Uso Académico

Este proyecto es parte de un trabajo de integración curricular con fines **exclusivamente académicos**. 

**Uso permitido**:
- Demostración en entorno educativo controlado
- Investigación académica
- Documentación de tesis

**No permitido**:
- Uso en producción sin supervisión adecuada
- Distribución sin autorización
- Uso malicioso o invasivo de privacidad

---

## 📚 Referencias

- [Windows Firewall with Advanced Security](https://docs.microsoft.com/en-us/windows/security/threat-protection/windows-firewall/)
- [PowerShell NetSecurity Module](https://docs.microsoft.com/en-us/powershell/module/netsecurity/)
- [Chrome Extension API](https://developer.chrome.com/docs/extensions/)

---

**Fecha de última actualización**: Enero 18, 2026
