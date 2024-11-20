from flask import Flask, request, jsonify
from transformers import AutoModelForSequenceClassification, AutoTokenizer
import torch

app = Flask(__name__)

# Ruta al directorio que contiene los archivos del modelo
model_path = "./modelo_local" 

# Cargar el modelo y el tokenizador desde los archivos locales
model = AutoModelForSequenceClassification.from_pretrained(model_path)
tokenizer = AutoTokenizer.from_pretrained(model_path)

# Definir las etiquetas personalizadas
labels = ["Humor y Comentarios Ofensivos", "Sexismo", "Violencia"]

@app.route('/classify', methods=['POST'])
def classify_text():
    try:
        # Obtener el texto del JSON recibido
        data = request.json
        text = data.get("text", "")

        if not text:
            return jsonify({"error": "No se proporcionó texto para clasificar"}), 400

        # Tokenizar el texto y obtener los logits
        inputs = tokenizer(text, return_tensors="pt")
        with torch.no_grad():
            outputs = model(**inputs)
            logits = outputs.logits

        # Convertir logits a probabilidades con softmax
        probs = torch.nn.functional.softmax(logits, dim=-1).cpu().numpy().tolist()[0]
        max_index = probs.index(max(probs))

        # Formatear la respuesta
        response = {
            "level": labels[max_index],
            "probability": probs[max_index]
        }
        return jsonify(response)
    except Exception as e:
        print(f"Error al clasificar el texto: {e}")
        return jsonify({"error": "Error interno del servidor"}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)






# from flask import Flask, request, jsonify
# from transformers import AutoModelForSequenceClassification, AutoTokenizer
# import torch

# app = Flask(__name__)

# # Ruta al directorio que contiene los archivos del modelo
# model_path = "./modelo_local" 

# # Cargar el modelo y el tokenizador desde los archivos locales
# model = AutoModelForSequenceClassification.from_pretrained(model_path)
# tokenizer = AutoTokenizer.from_pretrained(model_path)

# @app.route('/classify', methods=['POST'])
# def classify_text():
#     try:
#         # Obtener el texto del JSON recibido
#         data = request.json
#         text = data.get("text", "")

#         if not text:
#             return jsonify({"error": "No se proporcionó texto para clasificar"}), 400

#         # Tokenizar el texto y obtener los logits
#         inputs = tokenizer(text, return_tensors="pt")
#         with torch.no_grad():
#             outputs = model(**inputs)
#             logits = outputs.logits

#         # Convertir logits a probabilidades con softmax
#         probs = torch.nn.functional.softmax(logits, dim=-1).cpu().numpy().tolist()[0]
#         max_index = probs.index(max(probs))

#         # Formatear la respuesta
#         response = {
#             "predicted_label_index": max_index,
#             "probability": probs[max_index],
#             "all_probabilities": probs  # Incluye todas las probabilidades de cada clase
#         }
#         return jsonify(response)
#     except Exception as e:
#         print(f"Error al clasificar el texto: {e}")
#         return jsonify({"error": "Error interno del servidor"}), 500

# if __name__ == '__main__':
#     app.run(host='0.0.0.0', port=5000)
