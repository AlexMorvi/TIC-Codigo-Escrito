# Diagramas Mermaid — TIC Extensión de Seguridad y Monitoreo

> Cada diagrama incluye su ID, título, y referencia a la sección y línea de `Metodologia.tex` donde se invoca.

---

## DGM-01 — Vista de Contexto y Contenedores

**Sección:** Fase de Diseño Arquitectónico > Modelado de contexto y contenedores  
**Referencia:** `Metodologia.tex`, Figura `\ref{fig:dgm01-contexto}` (~línea 356)

```mermaid
graph TB
    subgraph Usuarios
        U["👤 Estudiante"]
    end

    subgraph Plataformas Educativas Externas
        MOO["Moodle EPN"]
        TEAMS["Microsoft Teams"]
        CLASS["Google Classroom"]
        MEET["Google Meet"]
        ZOOM["Zoom"]
    end

    subgraph Navegador Chromium
        subgraph Extension["Extensión: Entorno Digital Seguro"]
            CS["Content Script\n(Captura de texto)"]
            SW["Service Worker\n(Orquestación, cifrado,\nnotificación, mitigación)"]
            POP["Popup\n(Estado y desbloqueo)"]
            OPT["Options Page\n(Historial y exportación)"]
        end
    end

    subgraph Servidor Local
        FLASK["Backend Flask\n(localhost:5000)"]
        BERT["Modelo BERT\n(Clasificación IA)"]
        DB["SQLite\n(logs.db)"]
    end

    U -->|"Escribe mensajes"| MOO
    U -->|"Escribe mensajes"| TEAMS
    U -->|"Escribe mensajes"| CLASS
    U -->|"Escribe mensajes"| MEET
    U -->|"Escribe mensajes"| ZOOM

    CS -->|"Captura texto"| SW
    SW -->|"POST /classify\n(AES-CBC)"| FLASK
    FLASK -->|"Descifra y clasifica"| BERT
    FLASK -->|"Persiste logs"| DB
    SW -->|"Notificación"| U
    SW -->|"Estado"| POP
    OPT -->|"Lee logs"| SW

    style Extension fill:#1a237e,color:#fff
    style FLASK fill:#1b5e20,color:#fff
    style BERT fill:#e65100,color:#fff
    style DB fill:#4e342e,color:#fff
```

---

## DGM-02 — Flujo End-to-End de Captura, Clasificación y Mitigación

**Sección:** Fase de Diseño Arquitectónico > Modelado del flujo end-to-end  
**Referencia:** `Metodologia.tex`, Figura `\ref{fig:dgm02-flujo}` (~línea 399)

```mermaid
flowchart TD
    A["Usuario escribe mensaje\nen plataforma educativa"] --> B{"¿Campo de texto\ndetectado?"}
    B -->|No| Z["Ignorar evento"]
    B -->|Sí| C["Content Script\nacumula texto en buffer"]
    C --> D{"¿Evento de envío?\n(Enter / clic en botón)"}
    D -->|No| C
    D -->|Sí| E["Enviar texto al\nService Worker"]
    E --> F["Cifrar texto\n(AES-CBC, IV aleatorio)"]
    F --> G["POST /classify\nal backend local"]
    G --> H["Backend descifra\ny clasifica con BERT"]
    H --> I{"Nivel de\nclasificación"}
    I -->|"No Offensive"| J["Notificación informativa"]
    I -->|"Humor/Offensive"| J
    I -->|"Intolerance"| K["Incrementar contador\n(persistente)"]
    K --> L{"¿Contador ≥ 5?"}
    L -->|No| J
    L -->|Sí| M["Activar mitigación\npor dominio"]
    I -->|"Violence"| M
    M --> N["Preaviso con\ncuenta regresiva (6s)"]
    N --> O["Crear regla DNR\n||dominio^"]
    O --> P["Redirigir tabs\nabiertos a about:blank"]
    P --> Q["Registrar auditoría\nen backend"]
    J --> R["Guardar log local\n+ log en SQLite"]

    style M fill:#c62828,color:#fff
    style N fill:#e65100,color:#fff
    style O fill:#b71c1c,color:#fff
    style F fill:#1565c0,color:#fff
    style H fill:#2e7d32,color:#fff
```

---

## DGM-03 — Diagrama de Secuencia: Clasificación y Mitigación

**Sección:** Fase de Diseño Arquitectónico > Modelado de secuencia  
**Referencia:** `Metodologia.tex`, Figura `\ref{fig:dgm03-secuencia}` (~línea 440)

```mermaid
sequenceDiagram
    actor Usuario
    participant Página as Plataforma Educativa
    participant CS as Content Script
    participant SW as Service Worker
    participant API as Backend Flask
    participant BERT as Modelo BERT
    participant DB as SQLite
    participant Popup as Popup

    Usuario->>Página: Escribe mensaje en campo de texto
    Página->>CS: Evento keyup/click detectado
    CS->>CS: Valida isMessageInput() y acumula buffer
    CS->>SW: chrome.runtime.sendMessage({type: classifyText, text})

    SW->>SW: ensureDeviceRegistration()
    SW->>SW: Cifrar texto (AES-CBC + IV aleatorio)
    SW->>API: POST /classify {text, iv, deviceId, platform}
    API->>API: Recuperar llave del dispositivo
    API->>API: Descifrar texto (PyCryptodome)
    API->>BERT: Tokenizar + inferencia
    BERT-->>API: {level, probability}
    API->>DB: INSERT INTO logs (...)
    API-->>SW: {level: "Violence", probability: 0.92}

    SW->>SW: Evaluar política de mitigación
    SW->>CS: showBlockAlert(razón, 6 segundos)
    CS->>Página: Renderizar overlay de preaviso

    Note over SW: Esperar 6 segundos...

    SW->>SW: chrome.declarativeNetRequest.updateDynamicRules()
    SW->>SW: chrome.tabs.query() → redirigir tabs
    SW->>SW: chrome.storage.local.set({internetBlocked: true})
    SW->>API: POST /block-internet {deviceId, domain}
    API->>DB: INSERT INTO firewall_actions (BLOCK)
    SW->>SW: chrome.notifications.create()
    SW->>Popup: Estado actualizado (storage.onChanged)
```

---

## DGM-04 — Diagrama de Estados Operativos

**Sección:** Fase de Diseño Arquitectónico > Modelado de estados operativos  
**Referencia:** `Metodologia.tex`, Figura `\ref{fig:dgm04-estados}` (~línea 474)

```mermaid
stateDiagram-v2
    [*] --> MonitoreoActivo: Extensión instalada / habilitada

    MonitoreoActivo --> ClasificacionSolicitada: Texto capturado y enviado
    ClasificacionSolicitada --> MonitoreoActivo: Nivel = No Offensive / Humor

    ClasificacionSolicitada --> ConteoIntolerancia: Nivel = Intolerance
    ConteoIntolerancia --> MonitoreoActivo: Contador < 5
    ConteoIntolerancia --> PrebloqueoConAviso: Contador ≥ 5

    ClasificacionSolicitada --> PrebloqueoConAviso: Nivel = Violence

    PrebloqueoConAviso --> DominioBloqueado: Cuenta regresiva finalizada (6s)

    DominioBloqueado --> SolicitudDesbloqueo: Usuario abre popup y solicita desbloqueo
    SolicitudDesbloqueo --> DominioBloqueado: Contraseña incorrecta
    SolicitudDesbloqueo --> MonitoreoActivo: Contraseña correcta → reglas eliminadas

    state MonitoreoActivo {
        [*] --> Observando
        Observando --> Capturando: Campo de texto detectado
        Capturando --> Observando: Texto enviado para clasificación
    }
```

---

## DGM-05 — Secuencia Metodológica SDLC

**Sección:** Enfoque General de Implementación  
**Referencia:** `Metodologia.tex`, Figura `\ref{fig:sdlc-secuencia}` (~línea 697)

```mermaid
flowchart LR
    F1["1. Descubrimiento\ny Delimitación"]
    F2["2. Análisis\ny Especificación"]
    F3["3. Diseño\nArquitectónico"]
    F4["4. Construcción\nIncremental"]
    F5["5. Integración\ny Estabilización"]
    F6["6. Réplica\ny Trazabilidad"]

    F1 --> F2 --> F3 --> F4 --> F5 --> F6

    F5 -.->|"Retroalimentación\n(bugs en operación real)"| F4

    style F1 fill:#1565c0,color:#fff
    style F2 fill:#1976d2,color:#fff
    style F3 fill:#1e88e5,color:#fff
    style F4 fill:#e65100,color:#fff
    style F5 fill:#ef6c00,color:#fff
    style F6 fill:#2e7d32,color:#fff
```

---

## DGM-06 — Mapa de Dependencia entre Incrementos

**Sección:** Construcción Incremental del Producto Software  
**Referencia:** `Metodologia.tex`, Figura `\ref{fig:dgm06-incrementos}` (~línea 716)

```mermaid
graph TD
    I1["I1: Identidad y\nregistro de dispositivo"]
    I2["I2: Captura contextual\nde texto"]
    I3["I3: Clasificación segura\ny contrato de intercambio"]
    I4["I4: Notificación\ny bitácora local"]
    I5["I5: Mitigación por\ndominio con preaviso"]
    I6["I6: Desbloqueo\nautorizado"]
    I7["I7: Explotación de\nregistros y exportación"]
    I8["I8: Estabilización y\nendurecimiento técnico"]

    I1 --> I3
    I2 --> I3
    I3 --> I4
    I4 --> I5
    I5 --> I6
    I4 --> I7
    I5 --> I8
    I6 --> I8

    style I1 fill:#1565c0,color:#fff
    style I2 fill:#1565c0,color:#fff
    style I3 fill:#1976d2,color:#fff
    style I4 fill:#1e88e5,color:#fff
    style I5 fill:#c62828,color:#fff
    style I6 fill:#e65100,color:#fff
    style I7 fill:#2e7d32,color:#fff
    style I8 fill:#4e342e,color:#fff
```

---

## DGM-07 — Arquitectura de Captura de Texto (Content Script)

**Sección:** Construcción Incremental > Captura contextual de texto  
**Referencia:** `Metodologia.tex`, subsección `\ref{subsec:inc-i2}` (~línea 855)

```mermaid
flowchart TD
    A["Evento en el DOM"] --> B{"¿Tipo de evento?"}
    B -->|keyup| C["Obtener activeElement"]
    B -->|click| D["Obtener target.closest\n(button, div[role=button])"]
    B -->|mutation| E["MutationObserver\ndetecta nuevo botón"]

    C --> F{"isMessageInput()"}
    F -->|No| Z["Ignorar"]
    F -->|Sí| G{"¿Tecla = Enter?"}
    G -->|No| H["Acumular texto\nen buffer"]
    G -->|Sí| I["Enviar buffer\npara clasificación"]

    D --> J{"¿Texto/aria-label\ncoincide con patrón?"}
    J -->|No| Z
    J -->|Sí| I

    E --> K["Agregar texto/aria-label\nal Set de patrones"]

    subgraph "Validación isMessageInput()"
        V1["role='textbox'"]
        V2["contenteditable"]
        V3["INPUT type=text/search/email"]
        V4["TEXTAREA"]
        V5["isContentEditable"]
    end

    style I fill:#1565c0,color:#fff
    style H fill:#1976d2,color:#fff
    style K fill:#2e7d32,color:#fff
```

---

## DGM-08 — Modelo de Persistencia (Dos Capas)

**Sección:** Integración con Servicio Local y Persistencia > Modelo de persistencia  
**Referencia:** `Metodologia.tex`, subsección `\ref{subsec:integracion-persistencia}` (~línea 1537)

```mermaid
graph LR
    subgraph "Capa Cliente (chrome.storage.local)"
        CL1["deviceId"]
        CL2["encryptionKey"]
        CL3["extensionEnabled"]
        CL4["logs[ ]"]
        CL5["blockedRules[ ]"]
        CL6["intoleranceCount"]
        CL7["internetBlocked"]
        CL8["macAddress"]
    end

    subgraph "Capa Servidor (SQLite — logs.db)"
        SV1["devices\n(device_id, encryption_key,\nplatforms_json, timestamps)"]
        SV2["logs\n(mac, device_id, timestamp,\nplatform, message,\nclassification, salt, hash)"]
        SV3["firewall_actions\n(action, device_id, reason,\ntimestamp, success)"]
    end

    CL1 -.->|"POST /register-device"| SV1
    CL2 -.->|"POST /register-device"| SV1
    CL4 -.->|"POST /classify"| SV2
    CL5 -.->|"POST /block-internet\nPOST /unblock-internet"| SV3

    style CL1 fill:#1565c0,color:#fff
    style CL2 fill:#1565c0,color:#fff
    style SV1 fill:#2e7d32,color:#fff
    style SV2 fill:#2e7d32,color:#fff
    style SV3 fill:#c62828,color:#fff
```

---

## DGM-09 — Tres Capas de Bloqueo por Dominio

**Sección:** Construcción Incremental > Mitigación por dominio con preaviso  
**Referencia:** `Metodologia.tex`, subsección `\ref{subsec:inc-i5}` (~línea 1085)

```mermaid
flowchart TD
    TRIGGER["Clasificación: Violence\no Intolerance ≥ 5"] --> ALERT["Preaviso en pantalla\n(cuenta regresiva 6s)"]
    ALERT --> CAPA1

    subgraph "Capa 1 — Regla de Red"
        CAPA1["chrome.declarativeNetRequest\n.updateDynamicRules()\nUrlFilter: ||dominio^"]
    end

    CAPA1 --> CAPA2

    subgraph "Capa 2 — Redirección de Tabs"
        CAPA2["chrome.tabs.query()\n→ Extraer hostname\n→ Redirigir a about:blank"]
    end

    CAPA2 --> CAPA3

    subgraph "Capa 3 — Interceptación Caché/SW"
        CAPA3["chrome.tabs.onUpdated\nlistener (status=loading)\n→ Verificar contra blockedRules\n→ Redirigir si bloqueado"]
    end

    CAPA1 -.->|"Bloquea navegación\nnueva a nivel de red"| NET["Red del navegador"]
    CAPA2 -.->|"Cierra tabs ya\nabiertos del dominio"| TABS["Tabs existentes"]
    CAPA3 -.->|"Cubre contenido\nservido desde caché"| CACHE["Caché / SW de sitio"]

    style CAPA1 fill:#c62828,color:#fff
    style CAPA2 fill:#d32f2f,color:#fff
    style CAPA3 fill:#e53935,color:#fff
    style TRIGGER fill:#b71c1c,color:#fff
```
