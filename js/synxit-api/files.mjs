import { importAESCryptoKey, encryptAes, decryptAes } from "./crypto.mjs";
import { VFSC } from "./vfsc.mjs";

const CHUNK_SIZE = 1024 * 8;

function chunkSubstr(str, size) {
    const numChunks = Math.ceil(str.length / size);
    const chunks = new Array(numChunks);

    for (let i = 0, o = 0; i < numChunks; ++i, o += size) {
        chunks[i] = str.substr(o, size);
    }

    return chunks;
}

async function getAESKey() {
    return importAESCryptoKey(JSON.parse(localStorage.keyRing).fileKeyRing.myKeys.mainKey)
}

export async function newFile(path, fileName, content) {
    const resultSplit = content.split(",");
    const base64String = resultSplit[1];
    const fileChunks = chunkSubstr(base64String, 1024 * 8);
    const aesKey = await getAESKey();
    const id = Date.now();
    var result = [];


    // encrypt the file
    result.push(JSON.parse(await encryptAes(resultSplit[0], aesKey)));
    for (let i = 0; i < fileChunks.length; i++) {
        result.push(JSON.parse(await encryptAes(fileChunks[i], aesKey)));
    }


    // bundle and upload the file
    var bundeled = [];
    var bundelCount = 0;
    for (let i = 0; i < result.length; i++) {
        if (bundeled.length < 100) {
            bundeled.push(result[i]);
        } else {
            await VFSC.uploadChunkContent(id, bundelCount, bundeled);
            bundelCount++;
            bundeled = [];
        }
    }

    if (bundeled.length > 0) {
        await VFSC.uploadChunkContent(id, bundelCount, bundeled);
    }

    // create the file
    await VFSC.createFile(path, fileName, id, bundelCount + 1);
}

export async function getFile(path) {
    const file = await VFSC.getFileMetadata(path);
    const aesKey = await getAESKey();
    const encryptedChunks = [];

    for (let i = 0; i < file.size; i++) {
        const chunk = await VFSC.getFileChunk(file.id, i);
        console.log(chunk);
        chunk.forEach((chunk) => {
            encryptedChunks.push(chunk);
        });
    }

    var content = await decryptAes(encryptedChunks[0], aesKey) + ",";
    for (let i = 1; i < encryptedChunks.length; i++) {
        content += await decryptAes(encryptedChunks[i], aesKey);
    }

    return content;
}