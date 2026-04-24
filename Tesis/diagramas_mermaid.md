# Diagramas Mermaid de la Tesis

Este archivo centraliza los diagramas fuente utilizados en la tesis.
Cada diagrama posee identificador unico DGM-XX, titulo y descripcion.

## DGM-01 - Arquitectura de contexto y contenedores del componente

Descripcion: representa los actores externos, los contenedores de la extension MV3 y los servicios locales de soporte que intervienen en la operacion del prototipo.

```mermaid
flowchart LR
  U[Usuario] --> P[Plataformas educativas web]

  subgraph EXT[Extension de navegador MV3]
    CS[Content Script]
    BG[Service Worker Background]
    POP[Popup]
    OPT[Options]
    ST[(chrome.storage.local)]
  end

  subgraph LOCAL[Servicios locales]
    API[Servidor Flask]
    ML[Modelo Transformer local]
    DB[(SQLite logs.db)]
  end

  P --> CS
  CS --> BG
  BG --> ST
  POP --> BG
  OPT --> ST

  BG -->|POST /classify| API
  API --> ML
  API --> DB
  OPT -->|POST /register-device| API
```

## DGM-02 - Flujo end-to-end de captura, clasificacion y mitigacion

Descripcion: modela el proceso completo desde el evento de envio en una plataforma educativa hasta la respuesta operativa de la extension y la auditoria de acciones criticas.

```mermaid
flowchart TD
  A[Usuario redacta mensaje] --> B{Evento de envio detectado}
  B -->|Enter o clic| C[Content Script envia mensaje interno]
  C --> D[Background cifra texto con AES-CBC e IV aleatorio]
  D --> E[POST /classify al servidor local]
  E --> F[Servidor descifra y clasifica]
  F --> G[Respuesta con nivel y probabilidad]
  G --> H[Notificacion contextual al usuario]
  G --> I[Registro local en chrome.storage.local]
  G --> J{Regla de mitigacion}
  J -->|Violence| K[Preaviso y bloqueo de dominio]
  J -->|Intolerance y umbral alcanzado| K
  J -->|Sin criterio critico| L[Continuar monitoreo]
  K --> M[Aplicar regla dinamica DNR]
  M --> N[Redirigir tabs del dominio bloqueado]
  N --> O[Registrar evento en /block-internet]
  O --> P[Habilitar flujo de desbloqueo en popup]
  P --> Q{Password valida}
  Q -->|Si| R[Eliminar reglas dinamicas y registrar /unblock-internet]
  Q -->|No| S[Mantener bloqueo y mostrar error]
```

## DGM-03 - Secuencia de interaccion cliente-extension-backend

Descripcion: detalla la secuencia temporal entre usuario, content script, background, API local y almacenamiento durante clasificacion, mitigacion y desbloqueo.

```mermaid
sequenceDiagram
  participant User as Usuario
  participant CS as Content Script
  participant BG as Background MV3
  participant API as API Flask
  participant DB as SQLite logs.db
  participant DNR as declarativeNetRequest

  User->>CS: Redacta y envia mensaje
  CS->>BG: Mensaje interno de clasificacion
  BG->>BG: Cifrar texto + IV
  BG->>API: POST /classify
  API->>API: Descifrar y ejecutar inferencia
  API->>DB: Registrar clasificacion
  API-->>BG: level, probability
  BG->>User: Notificar resultado
  BG->>BG: Guardar log local

  alt Nivel critico
    BG->>CS: Mostrar preaviso
    BG->>DNR: Crear regla de bloqueo por dominio
    BG->>API: POST /block-internet (auditoria)
  else Nivel no critico
    BG->>BG: Mantener monitoreo
  end

  User->>BG: Solicitud de desbloqueo desde popup
  alt Password valida
    BG->>DNR: Eliminar reglas dinamicas
    BG->>API: POST /unblock-internet (auditoria)
  else Password invalida
    BG->>User: Notificar error de desbloqueo
  end
```

## DGM-04 - Diagrama de estados del componente durante mitigacion

Descripcion: formaliza los estados operativos del componente y sus transiciones segun clasificacion, politica de bloqueo y flujo de desbloqueo.

```mermaid
stateDiagram-v2
  [*] --> MonitoreoActivo
  MonitoreoActivo --> ClasificacionSolicitada: Evento de envio detectado
  ClasificacionSolicitada --> MonitoreoActivo: Nivel no critico
  ClasificacionSolicitada --> ConteoIntolerancia: Nivel = Intolerance
  ConteoIntolerancia --> MonitoreoActivo: Contador por debajo del umbral
  ConteoIntolerancia --> Prebloqueo: Umbral de intolerancia alcanzado
  ClasificacionSolicitada --> Prebloqueo: Nivel = Violence
  Prebloqueo --> DominioBloqueado: Fin de cuenta regresiva
  DominioBloqueado --> SolicitudDesbloqueo: Accion en popup
  SolicitudDesbloqueo --> DominioBloqueado: Password invalida
  SolicitudDesbloqueo --> MonitoreoActivo: Password valida y reglas eliminadas
```

## DGM-05 - Fases SDLC aplicadas al desarrollo del componente

Descripcion: sintetiza la secuencia metodologica de construccion desde la delimitacion tecnica hasta la preparacion de replicacion.

```mermaid
flowchart LR
  A[Descubrimiento y delimitacion] --> B[Analisis y especificacion]
  B --> C[Diseno de arquitectura]
  C --> D[Implementacion incremental]
  D --> E[Integracion y estabilizacion]
  E --> F[Preparacion de replicacion]
  F --> G[Documentacion de evidencia]
  G -. Retroalimentacion .-> C
```

## DGM-06 - Mapa de incrementos funcionales

Descripcion: muestra dependencias entre incrementos y su contribucion progresiva hasta la operacion end-to-end del componente.

```mermaid
flowchart TD
  I1[Inc-1 Identidad y persistencia base] --> I2[Inc-2 Captura robusta en DOM]
  I2 --> I3[Inc-3 Cifrado y clasificacion]
  I3 --> I4[Inc-4 Notificacion y bitacora local]
  I4 --> I5[Inc-5 Mitigacion por dominio]
  I5 --> I6[Inc-6 Desbloqueo autorizado]
  I6 --> I7[Inc-7 Consulta y exportacion]
  I7 --> F[Operacion integrada del componente]
```
