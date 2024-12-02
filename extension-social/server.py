from flask import Flask, request, jsonify
from transformers import AutoModelForSequenceClassification, AutoTokenizer
import torch
import psutil

app = Flask(__name__)

# Ruta al directorio que contiene los archivos del modelo
model_path = "./modelo_local" 

# Cargar el modelo y el tokenizador desde los archivos locales
model = AutoModelForSequenceClassification.from_pretrained(model_path)
tokenizer = AutoTokenizer.from_pretrained(model_path)

# Definir las etiquetas personalizadas
labels = ["Humor y Comentarios Ofensivos", "Sexismo", "Violencia"]

@app.route('/register-device', methods=['POST'])
def register_device():
    try:
        data = request.json
        deviceId = data.get("deviceId", "")
        platforms = data.get("platforms", [])

        if not deviceId:
            return jsonify({"error": "No se proporcionó deviceId"}), 400

        # Aquí puedes procesar el deviceId y las plataformas como desees
        print(f"Device ID recibido: {deviceId}")
        print(f"Plataformas: {platforms}")

        return jsonify({"status": "Información del dispositivo recibida"}), 200
    except Exception as e:
        print(f"Error en register_device: {e}")
        return jsonify({"error": "Error interno del servidor"}), 500


@app.route('/classify', methods=['POST'])
def classify_text():
    try:
        # Obtener el texto del JSON recibido
        data = request.json
        text = data.get("text", "")
        platform = data.get("platform", "")
        deviceId = data.get("deviceId", "")

        print(f"Clasificando texto de la plataforma: {platform}, Device ID: {deviceId}")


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


@app.route('/get-mac', methods=['GET'])
def get_mac_address():
    """
    Obtener la dirección MAC de las interfaces de red.
    """
    try:
        mac_addresses = []
        for interface, addrs in psutil.net_if_addrs().items():
            for addr in addrs:
                if addr.family == psutil.AF_LINK:  # Tipo de dirección MAC
                    mac_addresses.append(addr.address)

        if mac_addresses:
            mac = mac_addresses[0]  # Seleccionar la primera MAC válida
            print(f"Dirección MAC solicitada: {mac}")  # <-- Mensaje en la consola del servidor
            return jsonify({"mac": mac}), 200
        else:
            print("No se encontraron direcciones MAC válidas.")  # <-- Mensaje de error en la consola del servidor
            return jsonify({"error": "No se encontraron direcciones MAC"}), 404
    except Exception as e:
        print(f"Error al obtener la MAC: {e}")  # <-- Mensaje de error en la consola del servidor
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
