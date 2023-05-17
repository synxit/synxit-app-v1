import { config } from "../../config.js";
import { getServerEndpoint, makeRequest } from "./utils.mjs";
/**
 * Delete a file from the vfsc and the server
 * @param {string} path
 * @param {Object} [vfscParam]
 * @returns {boolean}
 */
export async function vfscDeleteFile(path, vfscParam = undefined) {
  var vfsc = await getVFSC(vfscParam);
  const pathArray = path2array(path);
  const fileArray = await vfscGetFile(path, vfsc);
  if (fileArray != undefined) {
    await delete_file(fileArray["id"]);
  }
  vfsc = deleteFileFromVFSCArray(pathArray, vfsc);
  return (await setVFSC(vfsc))["success"];
}

export async function vfscDelete(path) {
  if (await isFile(path)) {
    console.log("is file");
    await vfscDeleteFile(path);
  } else {
    console.log("is folder");
    await vfscDeleteFolder(path);
  }
}

/**
 * Get file meta from vfsc
 * @param {string} path
 * @param {Object} [vfscParam]
 * @returns {Object}
 */
export async function vfscGetFile(path, vfscParam = undefined) {
  const vfsc = await getVFSC(vfscParam);
  const pathArray = path2array(path);

  function get_path(obj, [prop, ...rest]) {
    if (!rest.length) {
      return obj[prop];
    } else {
      return get_path(obj[prop], rest);
    }
  }

  return get_path(vfsc, pathArray);
}

/**
 * Get an list of the content of a folder
 * @param {string} path
 * @param {Object} [vfscParam]
 * @returns {Array}
 */
export async function vfscListContent(path, vfscParam = undefined) {
  const vfsc = await getVFSC(vfscParam);
  const pathArray = path2array(path);

  function get_path(obj, [prop, ...rest]) {
    if (!rest.length) {
      return obj[prop];
    } else {
      return get_path(obj[prop], rest);
    }
  }
  if (path.startsWith("/")) {
    pathArray.pop();
  }
  var returnArray = [];
  var keys = Object.keys(get_path(vfsc, pathArray));
  for (let i = 0; i < keys.length; i++) {
    returnArray.push({
      name: keys[i],
      file: await isFile(path + keys[i], vfsc),
    });
  }
  return returnArray;
}

/**
 * Create a file in the vfsc
 * @param {string} path path to the parent folder
 * @param {string} file file name
 * @param {string} id file id
 * @param {number} chunks number of chunks
 * @param {Object} [vfscParam] vfsc object
 * @returns {boolean}
 */
export async function vfscCreateFile(path, file, id, chunks, vfscParam) {
  var vfsc = await getVFSC(vfscParam);
  if (path != "/") {
    if (path.endsWith("/")) {
      path = path.slice(0, -1);
    }
    const pathArray = path2array(path);
    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        if (obj[prop]["_content"].length == 0) {
          obj[prop]["_content"] = {};
        }
        obj[prop]["_content"][file] = {
          id: id,
          size: chunks,
          file: true,
        };
        return true;
      } else {
        return get_path(obj[prop], rest);
      }
    }
    get_path(vfsc, pathArray);
  } else {
    if (vfsc["_content"].length == 0) {
      vfsc["_content"] = {};
    }
    vfsc["_content"][file] = {
      id: id,
      size: chunks,
      file: true,
    };
  }
  console.log(vfsc);
  await setVFSC(vfsc);
  return true;
}
/**
 * Create a folder in the vfsc
 * @param {string} path path to the parent folder
 * @param {string} folder folder name
 * @param {Object} [vfscParam] vfsc object
 */
export async function vfscCreateFolder(path, folder, vfscParam) {
  var vfsc = await getVFSC(vfscParam);
  if (path != "/") {
    if (path.endsWith("/")) {
      path = path.slice(0, -1);
    }
    const pathArray = path2array(path);
    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        if (obj[prop]["_content"].length == 0) {
          obj[prop]["_content"] = {};
        }
        obj[prop]["_content"][folder] = {
          file: false,
          _content: {},
        };
        return true;
      } else {
        return get_path(obj[prop], rest);
      }
    }
    get_path(vfsc, pathArray);
  } else {
    if (vfsc["_content"].length == 0) {
      vfsc["_content"] = {};
    }
    vfsc["_content"][folder] = {
      file: false,
      _content: {},
    };
  }
  await setVFSC(vfsc);
  console.log(vfsc);
}

export async function vfscDeleteFolder(path, vfscParam) {
  var vfsc = await getVFSC(vfscParam);
  var folderContent = await vfscFolderContent(path, vfsc);
  function recursiveGetFileIDs(obj) {
    var fileIDs = [];
    console.log(obj);
    Object.keys(obj).forEach((key) => {
      if (obj[key]["file"]) {
        fileIDs.push(obj[key]["id"]);
      } else {
        fileIDs = fileIDs.concat(recursiveGetFileIDs(obj[key]["_content"]));
      }
    });
    return fileIDs;
  }
  var ids = recursiveGetFileIDs(folderContent["_content"]);
  for (let i = 0; i < ids.length; i++) {
    await delete_file(ids[i]);
  }
  vfsc = deleteFileFromVFSCArray(path2array(path), vfsc);
  await setVFSC(vfsc);
}

async function vfscFolderContent(path, vfscParam) {
  var vfsc = await getVFSC(vfscParam);
  if (path != "/") {
    if (path.endsWith("/")) {
      path = path.slice(0, -1);
    }
    const pathArray = path2array(path);
    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        return obj[prop];
      } else {
        return get_path(obj[prop], rest);
      }
    }
    return get_path(vfsc, pathArray);
  } else {
    return vfsc;
  }
}

/**
 * Check if path a file or a folder
 * @param {string} path
 * @param {Object} [vfscParam]
 * @returns {boolean}
 */
export async function isFile(path, vfscParam = undefined) {
  const vfsc = await getVFSC(vfscParam);
  const pathArray = path2array(path);

  function get_path(obj, [prop, ...rest]) {
    if (!rest.length) {
      return obj[prop];
    } else {
      return get_path(obj[prop], rest);
    }
  }

  if (get_path(vfsc, pathArray)["file"]) {
    return true;
  } else {
    return false;
  }
}

/**
 * Get the vfsc from the server
 * @param {Object} vfscParam
 * @returns
 */
async function getVFSC(vfscParam = undefined) {
  if (vfscParam != undefined) {
    return vfscParam;
  } else {
    var data = JSON.stringify({
      function: "get_vfsc",
      session: localStorage.getItem("session"),
    });
    return (await makeRequest(config["api"] + "api/files", data))["data"];
  }
}

/**
 * Set the vfsc on the server
 * @param {Object} vfsc
 * @returns
 */
async function setVFSC(vfsc) {
  var data = JSON.stringify({
    function: "update_vfsc",
    session: localStorage.getItem("session"),
    data: {
      vfsc: vfsc,
    },
  });
  return await makeRequest(getServerEndpoint() + "api/files", data);
}

/**
 * Convert a path to an array
 * @param {string} path
 * @returns {Array}
 */
function path2array(path) {
  var pathArray = path.split("/");
  if (path.startsWith("/")) {
    pathArray.shift();
  }
  var x = ["_content"];
  for (let i = 0; i < pathArray.length - 1; i++) {
    x.push(pathArray[i]);
    x.push("_content");
  }
  x.push(pathArray[pathArray.length - 1]);
  return x;
}

/**
 * Delete file from server
 * @param {number} file file id
 * @returns
 */
async function delete_file(file) {
  let url = getServerEndpoint() + "api/files";
  var data = JSON.stringify({
    function: "delete_file",
    session: localStorage.getItem("session"),
    data: {
      file: file,
    },
  });
  return await makeRequest(url, data);
}

function deleteFileFromVFSCArray(file, vfsc) {
  function get_path(obj, [prop, ...rest]) {
    if (!rest.length) {
      delete obj[prop];
      return true;
    } else {
      return get_path(obj[prop], rest);
    }
  }
  get_path(vfsc, file);
  return vfsc;
}
