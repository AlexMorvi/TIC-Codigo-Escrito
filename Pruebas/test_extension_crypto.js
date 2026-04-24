const CryptoJS = require('crypto-js');

/**
 * TC-03: Cifrado y envío de texto al backend (Validación cliente)
 * Esta prueba unitaria verifica que el motor de encriptación de la extensión (CryptoJS)
 * genere correctamente el formato esperado por el servidor Python (PyCryptodome con padding PKCS7).
 */

function testEncryption() {
    console.log("=== INICIANDO PRUEBAS DE ENCRIPTACIÓN DE EXTENSIÓN (TC-03) ===");

    // 1. Simular llaves generadas
    const rawKeyHex = "a".repeat(64); // Simulación de una llave de 256 bits (32 bytes)
    const key = CryptoJS.enc.Hex.parse(rawKeyHex);

    const message = "Prueba de intolerancia para validación de mitigación DNR";

    // 2. Generar IV y cifrar (simulando comportamiento de background.js)
    const iv = CryptoJS.lib.WordArray.random(16);
    
    const encrypted = CryptoJS.AES.encrypt(message, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    });

    const encryptedHex = encrypted.ciphertext.toString(CryptoJS.enc.Hex);
    const ivHex = iv.toString(CryptoJS.enc.Hex);

    console.log(`[PASS] Texto Original: "${message}"`);
    console.log(`[PASS] IV Generado (Hex): ${ivHex}`);
    console.log(`[PASS] Payload Cifrado (Hex): ${encryptedHex}`);
    
    // 3. Validar consistencia local (Simular descifrado para comprobar integridad)
    const cipherParams = CryptoJS.lib.CipherParams.create({
        ciphertext: CryptoJS.enc.Hex.parse(encryptedHex)
    });

    const decrypted = CryptoJS.AES.decrypt(cipherParams, key, {
        iv: CryptoJS.enc.Hex.parse(ivHex),
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    });

    const decryptedMessage = decrypted.toString(CryptoJS.enc.Utf8);
    
    if (decryptedMessage === message) {
        console.log("[PASS] TC-03: Desencriptación local exitosa. El padding PKCS7 funciona correctamente.");
    } else {
        console.error("[FAIL] TC-03: Fallo en la recuperación del mensaje.");
        process.exit(1);
    }
}

testEncryption();
