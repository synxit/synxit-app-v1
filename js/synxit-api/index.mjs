import { newFile, getFile } from "./files.mjs";

import { VFSC } from "./vfsc.mjs";

async function newFolder(path, folderName) {
    await VFSC.createFolder(path, folderName);
}

async function deleteFile(path) {
    await VFSC.deleteFile(path);
}

async function deleteFolder(path) {
    await VFSC.deleteFolder(path);
}

async function listFolderContent(path) {
    return await VFSC.listFolderContent(path);
}

async function deletePath(path) {
    await VFSC.deletePath(path);
}

export { newFolder, newFile, getFile, deleteFile, deleteFolder, listFolderContent, deletePath };