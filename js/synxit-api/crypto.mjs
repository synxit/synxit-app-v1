/* HELPERS */

import { downloadURI } from "./utils.mjs";

function encode(data) {
    const encoder = new TextEncoder();
    return encoder.encode(data);
}

function decode(bytestream) {
    const decoder = new TextDecoder();
    return decoder.decode(bytestream);
}

function pack(buffer) {
    var r = "";
    var a = new Uint8Array(buffer);
    for (let i = 0; i < a.length; i++) {
        r += String.fromCharCode(a[i]);
    }
    return window.btoa(r);
}

function unpack(packed) {
    const string = window.atob(packed);
    const buffer = new ArrayBuffer(string.length);
    const bufferView = new Uint8Array(buffer);
    for (let i = 0; i < string.length; i++) {
        bufferView[i] = string.charCodeAt(i);
    }
    return buffer;
}

function hex2buf(hex) {
    var typedArray = new Uint8Array(
        hex.match(/[\da-f]{2}/gi).map(function (h) {
            return parseInt(h, 16);
        })
    );
    return typedArray.buffer;
}

function buf2hex(buffer) {
    return [...new Uint8Array(buffer)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

const generateIv = () => {
    return window.crypto.getRandomValues(new Uint8Array(12));
};

/* AES */

/**
 *
 * @param {string} key
 * @returns {CryptoKey}
 */
export async function importAESCryptoKey(key) {
    return await window.crypto.subtle.importKey("raw", hex2buf(key), "AES-GCM", false, ["encrypt", "decrypt"]);
}

/**
 * Encrypt data with AES-GCM
 * @param {string} data
 * @param {CryptoKey|string} key
 * @returns
 */

export async function encryptAes(data, key) {
    if (!key instanceof CryptoKey) {
        key = importAESCryptoKey(key);
    }
    const encoded = encode(data);
    const iv = generateIv();
    const cipher = await window.crypto.subtle.encrypt(
        {
            name: "AES-GCM",
            iv: iv,
        },
        key,
        encoded
    );
    return JSON.stringify({ cipher: pack(cipher), iv: buf2hex(iv) });
}

/**
 * Decrypt data with AES-GCM
 * @param {Object} data
 * @param {CryptoKey|string} key
 * @returns
 */
export async function decryptAes(data, key) {
    if (typeof data === "string")
        data = JSON.parse(data);
    else
        data = data;

    if (!key instanceof CryptoKey) {
        key = importAESCryptoKey(key);
    }
    const encoded = await window.crypto.subtle.decrypt(
        {
            name: "AES-GCM",
            iv: hex2buf(data["iv"]),
        },
        key,
        unpack(data["cipher"])
    );

    return decode(encoded);
}

/* PBKDF2 */

async function exportPBKDF2(plaintext, password) {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await generateKeyMaterial(password);
    const key = await window.crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: salt,
            iterations: 100000,
            hash: "SHA-256",
        },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
    );
    var enc = JSON.parse(await encryptAes(plaintext, key));
    enc.salt = buf2hex(salt);
    return enc;
}

export async function importPBKDF2(encrypted, password) {
    var salt = JSON.parse(encrypted)["salt"];
    const keyMaterial = await generateKeyMaterial(password);
    const key = await window.crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: hex2buf(salt),
            iterations: 100000,
            hash: "SHA-256",
        },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
    );
    return await decryptAes(encrypted, key);
}

/* JWK */

async function exportJwkCryptoKey(key) {
    return await window.crypto.subtle.exportKey("jwk", key);
}

async function importJwkCryptoKey(jwk, name, ops) {
    return await window.crypto.subtle.importKey(
        "jwk",
        jwk,
        {
            name: name,
            namedCurve: "P-521",
        },
        true,
        ops
    );
}
/* SHA */

export async function sha512(data) {
    return buf2hex(await crypto.subtle.digest("SHA-512", encode(data)));
}

async function generateKeyMaterial(password) {
    return await window.crypto.subtle.importKey("raw", encode(password), "PBKDF2", false, ["deriveBits", "deriveKey"]);
}

function random_key() {
    return buf2hex(window.crypto.getRandomValues(new Uint8Array(32)));
}

function deriveSecretKey(privateKey, publicKey) {
    return window.crypto.subtle.deriveKey(
        {
            name: "ECDH",
            public: publicKey,
        },
        privateKey,
        {
            name: "AES-GCM",
            length: 256,
        },
        false,
        ["encrypt", "decrypt"]
    );
}

export async function createKeyRings(loginPassword, backupPassword) {
    const fileKeyRing = {
        myKeys: {
            mainKey: random_key(),
        },
        sharedKeys: {},
    };
    const keyRingPassword = random_key();
    const loginKeyRing = await exportPBKDF2(keyRingPassword, loginPassword);
    var backupKeyRing;
    if (backupPassword != undefined) {
        backupKeyRing = { encrypted: true, key: await exportPBKDF2(keyRingPassword, backupPassword) };
    } else {
        backupKeyRing = { encrypted: false, key: keyRingPassword };
    }
    const keyRingData = {
        fileKeyRing: fileKeyRing,
    };

    const salt = buf2hex(window.crypto.getRandomValues(new Uint8Array(16)));
    const hash = await sha512(salt + loginPassword);

    const keyRing = await exportPBKDF2(JSON.stringify(keyRingData), keyRingPassword);
    // save key on server
    const userKeyring = {
        keyRing: keyRing,
        loginKeyRing: loginKeyRing,
    };

    const authData = {
        salt: salt,
        hash: hash,
        require_2FA: false,
        totp_secret: "",
    };

    console.log(JSON.stringify(userKeyring));

    downloadURI("data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupKeyRing)), "synxit-recovery.json");
    return { userKeyring: userKeyring, authData: authData };
}

/**
 * Download the synxit recovery key
 * @returns {void}
 */

export function downloadSynxitRecoveryKey() {
    downloadURI("data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ encrypted: false, key: localStorage.getItem("keyRingPassword") })), "synxit-recovery.json");
}

async function decryptKeyring(keyRing, password) {
    return await importPBKDF2(keyRing, password);
}

/**
 * Unlock the main KeyRing
 * @param {string} keyRing
 * @param {string} password
 * @returns {boolean}
 */
export async function loginKeyRing(keyRing, password) {
    const keyRingPassword = await decryptKeyring(JSON.stringify(keyRing["loginKeyRing"]), password);
    const keyRingData = await decryptKeyring(JSON.stringify(keyRing["keyRing"]), keyRingPassword);
    localStorage.setItem("keyRing", keyRingData);
    localStorage.setItem("keyRingPassword", keyRingPassword);
    return true;
}

/**
 * Generate a new ECDSA key pair
 * @returns {boolean} success
 */
export async function generateECDSAKeyPair() {
    const key = await window.crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-384" }, true, ["sign", "verify"]);
    const publicKeySpki = await window.crypto.subtle.exportKey("spki", key.publicKey);
    const privateKey = await window.crypto.subtle.exportKey("jwk", key.privateKey);
    const publicKey = await window.crypto.subtle.exportKey("jwk", key.publicKey);
    return { publicKey: publicKey, privateKey: privateKey, publicKeySpkiHex: buf2hex(publicKeySpki) };
}

/**
 *
 * @param {string} data
 * @param {string} privateKey
 * @returns {string} signature
 */
export async function signECDSA(data, privateKey) {
    const key = await importJwkCryptoKey(privateKey, "ECDSA", ["sign"]);
    const signature = await window.crypto.subtle.sign({ name: "ECDSA", hash: "SHA-512" }, key, encode(data));
    return buf2hex(signature);
}
