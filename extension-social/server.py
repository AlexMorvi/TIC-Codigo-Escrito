# from flask import Flask, request, jsonify
# from transformers import AutoModelForSequenceClassification, AutoTokenizer
# import torch
# import psutil
# import threading
# from Crypto.Cipher import AES
# from Crypto.Util.Padding import unpad
# from binascii import unhexlify




# app = Flask(__name__)

# # Ruta al directorio que contiene los archivos del modelo
# model_path = "./modelo_local" 

# # Cargar el modelo y el tokenizador desde los archivos locales
# model = AutoModelForSequenceClassification.from_pretrained(model_path)
# tokenizer = AutoTokenizer.from_pretrained(model_path)

# # Definir las etiquetas personalizadas
# labels = ["Humor y Comentarios Ofensivos", "Sexismo", "Violencia"]

# device_keys = {}
# device_keys_lock = threading.Lock()

# @app.route('/register-device', methods=['POST'])
# def register_device():
#     try:
#         data = request.json
#         deviceId = data.get("deviceId", "")
#         platforms = data.get("platforms", [])
#         encryptionKey = data.get("encryptionKey", "")

#         if not deviceId or not encryptionKey:
#             return jsonify({"error": "No se proporcionó deviceId o encryptionKey"}), 400

#         with device_keys_lock:
#             device_keys[deviceId] = encryptionKey

#         # Aquí puedes procesar el deviceId y las plataformas como desees
#         print(f"Device ID recibido: {deviceId}")
#         print(f"Llave de encriptación recibida: {encryptionKey}")
#         print(f"Plataformas: {platforms}")



#         #JOHAN ESTO DE LA LLAVE CREO QUE LE DEBES PONER EN LA BASE DE DATOS...

#         return jsonify({"status": "Información del dispositivo recibida"}), 200
#     except Exception as e:
#         print(f"Error en register_device: {e}")
#         return jsonify({"error": "Error interno del servidor"}), 500


# @app.route('/classify', methods=['POST'])
# def classify_text():
#     try:
#         # Obtener el texto del JSON recibido
#         data = request.json
#         encrypted_text_hex = data.get("text", "")
#         platform = data.get("platform", "")
#         deviceId = data.get("deviceId", "")
#         ivHex = data.get("iv", "")

#         if not encrypted_text_hex or not deviceId or not ivHex:
#             return jsonify({"error": "Faltan datos en la solicitud"}), 400

#         # Obtener la clave de cifrado correspondiente al deviceId
#         with device_keys_lock:
#             encryptionKeyHex = device_keys.get(deviceId)

#         if not encryptionKeyHex:
#             return jsonify({"error": "Device ID no registrado"}), 400

#         encryptionKey = bytes.fromhex(encryptionKeyHex)
#         iv = bytes.fromhex(ivHex)

#         # --- Nuevo log: ver el texto cifrado y el IV en el server ---
#         #  primero el texto cifrado recibido
#         print(f"Texto cifrado (hex) recibido: {encrypted_text_hex}")
#         # el vector de inicialización (IV) usado para descifrar
#         print(f"IV (hex) recibido: {ivHex}")


#          # Descifrar el texto
#         encrypted_text_bytes = unhexlify(encrypted_text_hex)
#         cipher = AES.new(encryptionKey, AES.MODE_CBC, iv)
#         decrypted_bytes = unpad(cipher.decrypt(encrypted_text_bytes), AES.block_size)
#         text = decrypted_bytes.decode('utf-8')

#         print(f"Texto descifrado del dispositivo {deviceId}: {text}")
#         print(f"Clasificando texto de la plataforma: {platform}, Device ID: {deviceId}")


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
#             "level": labels[max_index],
#             "probability": probs[max_index]
#         }
#         return jsonify(response)
#     except Exception as e:
#         print(f"Error al clasificar el texto: {e}")
#         return jsonify({"error": "Error interno del servidor"}), 500


# @app.route('/get-mac', methods=['GET'])
# def get_mac_address():
#     """
#     Obtener la dirección MAC de las interfaces de red.
#     """
#     try:
#         mac_addresses = []
#         for interface, addrs in psutil.net_if_addrs().items():
#             for addr in addrs:
#                 if addr.family == psutil.AF_LINK:  # Tipo de dirección MAC
#                     mac_addresses.append(addr.address)

#         if mac_addresses:
#             mac = mac_addresses[0]  # Seleccionar la primera MAC válida
#             print(f"Dirección MAC solicitada: {mac}")  # <-- Mensaje en la consola del servidor
#             return jsonify({"mac": mac}), 200
#         else:
#             print("No se encontraron direcciones MAC válidas.")  # <-- Mensaje de error en la consola del servidor
#             return jsonify({"error": "No se encontraron direcciones MAC"}), 404
#     except Exception as e:
#         print(f"Error al obtener la MAC: {e}")  # <-- Mensaje de error en la consola del servidor
#         return jsonify({"error": "Error interno del servidor"}), 500



# if __name__ == '__main__':
#     app.run(host='0.0.0.0', port=5000)






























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
















































from flask import Flask, request, jsonify
from transformers import AutoModelForSequenceClassification, AutoTokenizer
import torch
import psutil
import threading
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad
from binascii import unhexlify
import sqlite3
from datetime import datetime
import hashlib
import os


DB_PATH = "logs.db"

# Función para inicializar la base de datos
def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    # Crear la tabla si no existe
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            mac TEXT NOT NULL,
            device_id TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            platform TEXT NOT NULL,
            message TEXT NOT NULL,
            classification TEXT NOT NULL,
            salt TEXT NOT NULL,
            hash TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()

# Llamar a la función al iniciar el servidor
init_db()

# Función para registrar un log
def log_to_db(mac, device_id, platform, message, classification):
    # Generar un timestamp
    timestamp = datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')

    # Generar un salt aleatorio
    salt = os.urandom(16).hex()

    # Crear el hash con los datos proporcionados
    hash_input = f"{mac}{device_id}{timestamp}{platform}{message}{classification}{salt}"
    hash_output = hashlib.sha256(hash_input.encode()).hexdigest()

    # Guardar en la base de datos
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO logs (mac, device_id, timestamp, platform, message, classification, salt, hash)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (mac, device_id, timestamp, platform, message, classification, salt, hash_output))
    conn.commit()
    conn.close()

app = Flask(__name__)


# Ruta al directorio que contiene los archivos del modelo
model_path = "./modelo_local" 

# Cargar el modelo y el tokenizador desde los archivos locales
model = AutoModelForSequenceClassification.from_pretrained(model_path)
tokenizer = AutoTokenizer.from_pretrained(model_path)

# Definir las etiquetas personalizadas
labels = ["Humor y Comentarios Ofensivos", "Sexismo", "Violencia"]

device_keys = {}
device_keys_lock = threading.Lock()

@app.route('/register-device', methods=['POST'])
def register_device():
    try:
        data = request.json
        deviceId = data.get("deviceId", "")
        platforms = data.get("platforms", [])
        encryptionKey = data.get("encryptionKey", "")

        if not deviceId or not encryptionKey:
            return jsonify({"error": "No se proporcionó deviceId o encryptionKey"}), 400

        with device_keys_lock:
            device_keys[deviceId] = encryptionKey

        # Aquí puedes procesar el deviceId y las plataformas como desees
        print(f"Device ID recibido: {deviceId}")
        print(f"Llave de encriptación recibida: {encryptionKey}")
        print(f"Plataformas: {platforms}")



        #JOHAN ESTO DE LA LLAVE CREO QUE LE DEBES PONER EN LA BASE DE DATOS...

        return jsonify({"status": "Información del dispositivo recibida"}), 200
    except Exception as e:
        print(f"Error en register_device: {e}")
        return jsonify({"error": "Error interno del servidor"}), 500


# Modificar el endpoint classify para registrar los logs
@app.route('/classify', methods=['POST'])
def classify_text():
    try:
        # Obtener el texto del JSON recibido
        data = request.json
        encrypted_text_hex = data.get("text", "")
        platform = data.get("platform", "")
        deviceId = data.get("deviceId", "")
        ivHex = data.get("iv", "")

        if not encrypted_text_hex or not deviceId or not ivHex:
            return jsonify({"error": "Faltan datos en la solicitud"}), 400

        # Obtener la clave de cifrado correspondiente al deviceId
        with device_keys_lock:
            encryptionKeyHex = device_keys.get(deviceId)

        if not encryptionKeyHex:
            return jsonify({"error": "Device ID no registrado"}), 400

        encryptionKey = bytes.fromhex(encryptionKeyHex)
        iv = bytes.fromhex(ivHex)

        # --- Nuevo log: ver el texto cifrado y el IV en el server ---
        print(f"Texto cifrado (hex) recibido: {encrypted_text_hex}")
        print(f"IV (hex) recibido: {ivHex}")

        # Descifrar el texto
        encrypted_text_bytes = unhexlify(encrypted_text_hex)
        cipher = AES.new(encryptionKey, AES.MODE_CBC, iv)
        decrypted_bytes = unpad(cipher.decrypt(encrypted_text_bytes), AES.block_size)
        text = decrypted_bytes.decode('utf-8')

        print(f"Texto descifrado del dispositivo {deviceId}: {text}")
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
        classification = labels[max_index]
        response = {
            "level": classification,
            "probability": probs[max_index]
        }

        # Obtener la MAC del servidor
        mac_addresses = []
        for interface, addrs in psutil.net_if_addrs().items():
            for addr in addrs:
                if addr.family == psutil.AF_LINK:  # Tipo de dirección MAC
                    mac_addresses.append(addr.address)
        mac = mac_addresses[0] if mac_addresses else "00:00:00:00:00:00"

        # Registrar en la base de datos
        log_to_db(mac, deviceId, platform, text, classification)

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
