# Agente de Redaccion de Tesis (LaTeX)

Este documento explica como usar el agente en Copilot Chat de VS Code.

## Modo agente en Copilot Chat
Archivo del agente:
- .github/agents/agente-tesis.agent.md

Activacion en VS Code:
1. Abrir GitHub Copilot Chat.
2. Seleccionar el agente disponible en el chat.
3. Elegir "AgenteTesisEPN Pro".
4. Escribir la solicitud del capitulo o seccion.

Si no aparece en el dropdown:
1. Ejecutar comando Chat: Open Chat Customizations y confirmar que el agente se cargue sin errores.
2. Revisar Diagnostics del chat para detectar errores de frontmatter.
3. Recargar ventana con Developer: Reload Window.
4. Verificar que el workspace abierto sea la raiz del repositorio donde existe .github/agents.

Nota:
- El uso principal es el archivo .agent.md y no chatmodes ni prompts.

## Perfil del agente
- Redactor academico en espanol.
- Enfoque de Ingenieria de Software.
- Analisis exhaustivo del repositorio antes de escribir.
- Escritura sin limite artificial de longitud cuando el capitulo lo requiera.
- Uso obligatorio de diagramas Mermaid en temas tecnicos.
- Insercion de espacios para capturas de pantalla en secciones experimentales.
- Redaccion obligatoria en tercera persona.
- Politica estricta: no inventar nada fuera del codigo y documentos del repositorio.

## Flujo recomendado de uso
1. Indicar el capitulo exacto a redactar o actualizar.
2. Indicar alcance: "desde cero", "reescritura", o "mejora parcial".
3. Si hay evidencia (capturas, resultados), indicar rutas o notas.
4. Pedir salida directamente en el archivo de tesis correspondiente.

## Comandos sugeridos para invocarlo
- "Usa el agente de tesis y redacta RESUMEN completo con palabras clave."
- "Usa el agente de tesis y reescribe METODOLOGIA alineada al codigo actual."
- "Usa el agente de tesis y completa PRUEBAS y RESULTADOS con placeholders para capturas P1-P8."
- "Usa el agente de tesis y redacta CONCLUSIONES Y RECOMENDACIONES alineadas a objetivos."

## Mapeo oficial de capitulos a archivos
- RESUMEN -> Tesis/resumen.tex
- ABSTRACT -> Tesis/abstract.tex
- DESCRIPCION DEL COMPONENTE DESARROLLADO -> Tesis/descripción del componente.tex
- Objetivo general y objetivos especificos -> Tesis/objetivos.md
- Alcance -> Tesis/alcance.tex
- Marco teorico -> Tesis/marco_teorico.tex
- METODOLOGIA -> Tesis/Metodologia.tex
- PRUEBAS y RESULTADOS -> Tesis/Pruebas y resultados.tex
- CONCLUSIONES Y RECOMENDACIONES -> Tesis/Conclusiones y recomendaciones.tex
- REFERENCIAS BIBLIOGRAFICAS -> Tesis/referencias.bib

## Reglas de estilo exigidas
- Espanol academico formal, sin tono coloquial.
- Rigurosidad tecnica y trazabilidad a codigo real.
- No inventar metricas ni datos experimentales.
- Marcar pendientes con [DATO PENDIENTE] cuando aplique.
- Escribir siempre en tercera persona (sin primera ni segunda persona).

## Politica visual
Para secciones tecnicas:
- Diagramacion exhaustiva cuando aplique: arquitectura, flujo end-to-end, secuencia e incluso estados si existe cambio de estado.
- Referenciar la figura esperada en LaTeX.

Para arquitectura y procesos:
- Si un tipo de diagrama no aplica, justificarlo explicitamente.
- Guardar todos los diagramas en Tesis/diagramas_mermaid.md con ID unico (DGM-XX).

Para pruebas:
- Incluir placeholders de capturas con descripcion exacta de la evidencia esperada.

## Artefacto de diagramas
El agente debe centralizar Mermaid en:
- Tesis/diagramas_mermaid.md

Asi se puede renderizar afuera y luego insertar imagenes finales en LaTeX.
