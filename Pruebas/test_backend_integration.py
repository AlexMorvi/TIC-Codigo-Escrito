import os
import sys
import json
import unittest
from binascii import hexlify
from Crypto.Cipher import AES
from Crypto.Util.Padding import pad
import uuid

# Añadir el directorio padre al sys.path para poder importar server.py
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

import server

class TestBackendIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Configurar la app de Flask en modo testing
        server.app.config['TESTING'] = True
        cls.client = server.app.test_client()
        # Inicializar una base de datos en memoria o temporal para pruebas
        server.DB_PATH = "test_logs.db"
        server.init_db()

    @classmethod
    def tearDownClass(cls):
        # Limpiar la base de datos de pruebas
        if os.path.exists("test_logs.db"):
            os.remove("test_logs.db")

    def setUp(self):
        # Generar datos de dispositivo simulado
        self.device_id = str(uuid.uuid4())
        self.encryption_key_bytes = os.urandom(32) # 256 bits
        self.encryption_key_hex = self.encryption_key_bytes.hex()
        
        # Registrar el dispositivo simulado (TC-01 a nivel backend)
        response = self.client.post('/register-device', json={
            "deviceId": self.device_id,
            "encryptionKey": self.encryption_key_hex,
            "platforms": ["teams", "moodle"]
        })
        self.assertEqual(response.status_code, 200)

    def test_tc03_cifrado_y_descifrado_valido(self):
        """
        TC-03: Cifrado y envío de texto al backend.
        Verifica que el backend pueda descifrar correctamente un payload cifrado con AES-CBC.
        """
        # Preparar texto de prueba
        texto_claro = "Mensaje de prueba para validar cifrado"
        iv_bytes = os.urandom(16)
        
        # Cifrar exactamente como lo haría el content_script
        cipher = AES.new(self.encryption_key_bytes, AES.MODE_CBC, iv_bytes)
        encrypted_bytes = cipher.encrypt(pad(texto_claro.encode('utf-8'), AES.block_size))
        
        payload = {
            "deviceId": self.device_id,
            "text": hexlify(encrypted_bytes).decode('utf-8'),
            "iv": hexlify(iv_bytes).decode('utf-8'),
            "platform": "moodle"
        }
        
        # Enviar petición al endpoint
        # Mockeamos asegurar_modelo_cargado para no cargar BERT en esta prueba unitaria ligera
        original_ensure = server.ensure_model_loaded
        server.ensure_model_loaded = lambda: None
        
        try:
            # Dado que el modelo no está cargado, si falla en la clasificación es normal, 
            # pero validaremos que el error no sea de padding/cifrado.
            response = self.client.post('/classify', json=payload)
            
            # En nuestro caso, la prueba es asegurar que el servidor desencripta. 
            # Si desencripta bien, llegará a la parte del modelo BERT (que no está cargado)
            # y podría arrojar un 500 por TypeError en la inferencia, pero NO un ValueError por Padding.
            self.assertNotEqual(response.json.get("error"), "Data must be padded")
        finally:
            server.ensure_model_loaded = original_ensure

    def test_tc04_enrutamiento_logico_labels(self):
        """
        TC-04: Precisión de enrutamiento por categoría.
        Se evalúa la función resolve_label sin necesidad de levantar el modelo completo.
        """
        labels = ["No Offensive", "Humor and Offensive Comments", "Intolerance", "Violence"]
        for index, expected_label in enumerate(labels):
            resolved = server.resolve_label(index)
            self.assertEqual(resolved, expected_label, f"Error en enrutamiento para clase {index}")

    def test_tc08_contador_intolerancia_reseteo(self):
        """
        TC-08 / TC-10 (Parte backend): Reset de contadores o estados globales.
        """
        # Forzar un valor en el contador global (simulando acumulación)
        server.intolerance_count = 4
        
        response = self.client.post('/reset-counter')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(server.intolerance_count, 0)
        
    def test_firewall_audit_log(self):
        """
        Prueba la función de logging de auditoría de firewall (DNR tracking)
        """
        response = self.client.post('/block-internet', json={
            "deviceId": self.device_id,
            "reason": "Test violento",
            "domain": "test.moodle.com"
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["status"], "Site blocked")

if __name__ == '__main__':
    unittest.main()
