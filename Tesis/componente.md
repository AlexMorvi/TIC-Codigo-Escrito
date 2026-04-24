# FORMULARIO DEL PROYECTO DE TRABAJO DE INTEGRACIÓN CURRICULAR

## DATOS GENERALES

- **Unidad Académica:** Facultad de Ingeniería de Sistemas  
- **Carrera:** Ingeniería en Software  
- **Proyecto:** Desarrollo de un prototipo para bloquear contenido abusivo en plataformas educativas en línea – Contexto Escuela Politécnica Nacional  
- **Número de participantes:** 4  
- **Departamento:** Departamento de Informática y Ciencias de la Computación  
- **Línea de investigación:** Ciberseguridad, Ciberdefensa y Gobernanza Estratégica  
- **Asignaturas:**  
  - Tecnologías de Seguridad  
  - Inteligencia Artificial y Aprendizaje Automático  
- **Profesor:** Patricio Xavier Zambrano Rodríguez  

---

## DESCRIPCIÓN DEL PROYECTO

El proyecto consiste en el desarrollo de un prototipo inteligente que detecte y bloquee contenido abusivo en plataformas educativas virtuales de la Escuela Politécnica Nacional. Para ello, se construirá un dataset en español que incluya jerga local, se entrenará un modelo de inteligencia artificial para la clasificación de textos sensibles y se implementará una solución compuesta por un servidor de clasificación y una extensión de navegador que permita el monitoreo y bloqueo en tiempo real.

---

## OBJETIVO DEL PROYECTO

### Objetivo General

Desarrollar un prototipo de sistema inteligente que detecte y bloquee contenido abusivo en plataformas de educación virtual, en el contexto de la Escuela Politécnica Nacional.

---

## ALCANCE DEL PROYECTO

El alcance del proyecto incluye:

1. Recopilación de una base de datos (dataset) en español con argot ecuatoriano.  
2. Clasificación del contenido en categorías relevantes (no agresivo, humor ofensivo, intolerancia y violencia) y depuración del dataset.  
3. Entrenamiento de un modelo de inteligencia artificial utilizando técnicas avanzadas de aprendizaje automático, optimizado para detectar y clasificar textos relacionados con temas sensibles.  
4. Identificación de los requerimientos técnicos y funcionales necesarios para la correcta implementación del sistema.  
5. Desarrollo de un prototipo del sistema inteligente que integre el modelo de IA optimizado y las herramientas necesarias para su despliegue en plataformas de educación virtual.  

---

## RESPONSABLE DEL COMPONENTE

- **Estudiante:** Ariel Alexander Morales Viracocha  
- **Componente:** Extensión de Seguridad y Monitoreo de Contenido  

---

## ACTIVIDADES ESPECÍFICAS Y HORAS ASIGNADAS

### Comunicación con el servidor (80 horas)

| No. | Actividad específica | Horas |
|----|----------------------|-------|
| 1 | Configurar y gestionar las claves de cifrado | 15 |
| 2 | Generar un identificador único de dispositivo al instalar la extensión | 18 |
| 3 | Integrar la funcionalidad para obtener y almacenar direcciones MAC desde el servidor | 10 |
| 4 | Desarrollar la funcionalidad de cifrado y envío de texto al servidor | 20 |
| 5 | Implementar la funcionalidad para guardar entradas de registro | 17 |

---

### Escaneo de páginas web (35 horas)

| No. | Actividad específica | Horas |
|----|----------------------|-------|
| 1 | Determinar la plataforma en base a la URL | 8 |
| 2 | Detectar campos de entrada de texto y asegurar la compatibilidad | 10 |
| 3 | Implementar la lógica de monitoreo de eventos de teclado y clic para capturar texto dinámico | 17 |

---

### Funcionalidades de la extensión (45 horas)

| No. | Actividad específica | Horas |
|----|----------------------|-------|
| 1 | Desarrollar notificaciones contextuales basadas en el nivel de agresividad del texto clasificado | 10 |
| 2 | Sincronizar el estado visual con el estado almacenado en el almacenamiento local | 12 |
| 3 | Sincronizar el estado visual con el estado almacenado en el almacenamiento local | 12 |
| 4 | Implementar el evento `change` del interruptor para enviar actualizaciones de estado al script de fondo | 11 |

---

### Registro de clasificaciones del dispositivo (15 horas)

| No. | Actividad específica | Horas |
|----|----------------------|-------|
| 1 | Implementar el endpoint `/get-mac` para devolver la dirección MAC del servidor | 10 |
| 2 | Recuperar direcciones MAC de las interfaces de red disponibles | 5 |

---

### Registro de dispositivos (25 horas)

| No. | Actividad específica | Horas |
|----|----------------------|-------|
| 1 | Diseñar la interfaz de usuario para visualizar registros de mensajes detectados en una tabla dinámica | 12 |
| 2 | Exportar registros a un archivo Excel utilizando la biblioteca `xlsx` | 13 |

---

### Documentación y presentación de resultados (40 horas)

| No. | Actividad específica | Horas |
|----|----------------------|-------|
| 1 | Redacción del informe final | 40 |

---

## PRODUCTOS ESPERADOS

- Extensión de monitoreo, clasificación y gestión de contenido sensible.  
- Informe académico detallado que incluya:  
  - Descripción del proceso de creación de la extensión  
  - Análisis de resultados  
  - Evaluación de la extensión  
  - Recomendaciones  
  - Conclusiones  
