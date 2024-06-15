import { config } from "../../config.js";
import { getServerEndpoint, makeRequest } from "./utils.mjs";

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

  if (x[x.length - 1] == "") {
    x.pop();
  }

  return x;
}

export class VFSC {

  static endpoint = getServerEndpoint() + "api/files";


  /**
   * Get the VFSC from the server or from the cache
   * @param _vfsc 
   * @returns 
   */
  static async getVFSC(_vfsc = undefined) {
    if (_vfsc != undefined) {
      return _vfsc;
    }
    var data = JSON.stringify({
      function: "get_vfsc",
      session: localStorage.getItem("session"),
    });
    return (await makeRequest(config["api"] + "api/files", data))["data"];
  }

  /**
   * Set the VFSC on the server
   * @param {} vfsc 
   * @returns 
   */
  static async setVFSC(vfsc) {
    var data = JSON.stringify({
      function: "update_vfsc",
      session: localStorage.getItem("session"),
      data: {
        vfsc: vfsc,
      },
    });
    return await makeRequest(VFSC.endpoint, data);
  }

  /**
   * Get the file ID from a path
   * @param {string} path 
   * @param _vfsc 
   * @returns 
   */
  static async getFileID(path, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);
    const pathArray = path2array(path);

    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        return obj[prop];
      } else {
        return get_path(obj[prop], rest);
      }
    }
    return get_path(vfsc, pathArray)["id"];
  }

  /**
   * delete a id from the server
   * @param {string} id 
   * @returns 
   */
  static async #deleteFile(id) {
    var data = JSON.stringify({
      function: "delete_file",
      session: localStorage.getItem("session"),
      data: {
        file: id,
      },
    });
    return await makeRequest(VFSC.endpoint, data);
  }

  /**
   * Delete a file from the VFSC array
   * @param {*} file 
   * @param _vfsc 
   * @returns 
   */
  static async #deleteFileFromVFSCArray(file, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);
    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        delete obj[prop];
        return true;
      } else {
        return get_path(obj[prop], rest);
      }
    }
    get_path(vfsc, file);
    if (_vfsc != undefined) {
      return vfsc;
    } else {
      return await VFSC.setVFSC(vfsc);
    }
  }


  static async deleteFile(path, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);
    const id = await VFSC.getFileID(path);
    await VFSC.#deleteFile(id);
    vfsc = await VFSC.#deleteFileFromVFSCArray(path2array(path), vfsc);
    if (_vfsc != undefined) {
      return vfsc;
    } else {
      await VFSC.setVFSC(vfsc);
    }
  }

  static async isFile(path, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);
    const pathArray = path2array(path);

    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        return obj[prop]["file"];
      } else {
        return get_path(obj[prop], rest);
      }
    }
    return get_path(vfsc, pathArray);
  }

  static async listFolderContent(path, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);
    const pathArray = path2array(path);

    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        return obj[prop];
      } else {
        return get_path(obj[prop], rest);
      }
    }
    var keys = Object.keys(get_path(vfsc, pathArray));
    var returnArray = [];
    for (let i = 0; i < keys.length; i++) {
      returnArray.push({
        name: keys[i],
        file: get_path(vfsc, pathArray.concat(keys[i]))["file"],
      });
    }
    return returnArray;
  }

  static async #getAllFileIDsInFolder(path, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);
    const pathArray = path2array(path);

    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        return obj[prop];
      } else {
        return get_path(obj[prop], rest);
      }
    }

    function collect_ids(obj) {
      var ids = [];
      for (let key in obj) {
        if (obj[key].file) {
          ids.push(obj[key].id);
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
          ids = ids.concat(collect_ids(obj[key]));
        }
      }
      return ids;
    }

    var folder = get_path(vfsc, pathArray);
    return collect_ids(folder);
  }

  static async #deleteFolder(path, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);

    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        delete obj[prop];
        return true;
      } else {
        return get_path(obj[prop], rest);
      }
    }
    get_path(vfsc, path2array(path));
    if (_vfsc != undefined) {
      return vfsc;
    } else {
      await VFSC.setVFSC(vfsc);
    }
  }

  static async deleteFolder(path, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);
    const fileIDs = await VFSC.#getAllFileIDsInFolder(path, vfsc);
    console.log(fileIDs);
    for (let i = 0; i < fileIDs.length; i++) {
      await VFSC.#deleteFile(fileIDs[i]);
    }
    vfsc = await VFSC.#deleteFolder(path, vfsc);

    if (_vfsc != undefined) {
      return vfsc;
    } else {
      await VFSC.setVFSC(vfsc);
    }
  }

  static async createFolder(path, folderName, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);
    var pathArray = [];

    pathArray = path2array(path);
    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        if (obj[prop].length == 0)
          obj[prop] = {};
        obj[prop][folderName] = {
          _content: {},
          file: false,
        };
      } else {
        return get_path(obj[prop], rest);
      }
    }
    get_path(vfsc, pathArray);

    if (_vfsc != undefined) {
      return vfsc;
    } else {
      await VFSC.setVFSC(vfsc);
    }
  }

  static async createFile(path, fileName, id, size, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(_vfsc);
    var pathArray = [];

    pathArray = path2array(path);
    function get_path(obj, [prop, ...rest]) {
      if (!rest.length) {
        if (obj[prop].length == 0)
          obj[prop] = {};
        obj[prop][fileName] = {
          file: true,
          id: id,
          size: size,
        };
      } else {
        return get_path(obj[prop], rest);
      }
    }
    get_path(vfsc, pathArray);

    if (_vfsc != undefined) {
      return vfsc;
    } else {
      await VFSC.setVFSC(vfsc);
    }
  }

  static async uploadChunkContent(id, chunk, content) {
    var data = JSON.stringify({
      function: "upload_file_chunk",
      session: localStorage.getItem("session"),
      data: {
        file: id,
        chunk: chunk,
        content: content,
      },
    });
    return await makeRequest(VFSC.endpoint, data);
  }

  static async getFileChunk(id, chunk) {
    var data = JSON.stringify({
      function: "get_file_chunk",
      session: localStorage.getItem("session"),
      data: {
        file: id,
        chunk: chunk,
      },
    });
    return (await makeRequest(VFSC.endpoint, data))["data"];
  }

  static async getFileMetadata(path, _vfsc = undefined) {
    var vfsc = await VFSC.getVFSC(vfsc);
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

  static async deletePath(path) {
    var vfsc = await VFSC.getVFSC();
    if (await VFSC.isFile(path, vfsc)) {
      vfsc = await VFSC.deleteFile(path, vfsc);
    } else {
      vfsc = await VFSC.deleteFolder(path, vfsc);
    }
    await VFSC.setVFSC(vfsc);
  }
}