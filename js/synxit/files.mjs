import { config } from "../../config.js";
import { decryptAes, encryptAes, importAESCryptoKey } from "./crypto.mjs";
import { telemetry } from "./telemetry.mjs";
import { translate } from "./translate.mjs";
import { createFileList } from "./ui.mjs";
import { downloadURI, getServerEndpoint, makeRequest } from "./utils.mjs";
import { vfscCreateFile, vfscCreateFolder, vfscDelete, vfscDeleteFile, vfscGetFile, vfscListContent } from "./vfsc.mjs";

export function init() {
  function synxitFileAppCreateMenu() {
    if (document.querySelector("#synxit-file-app-create-menu").style.display == "block") {
      document.getElementById("synxit-file-app-create-menu").style.display = "none";
    } else {
      document.getElementById("synxit-file-app-create-menu").style.display = "block";
    }
  }

  function hideFileAppMenu(e) {
    if (!e.target.matches("#synxit-file-app-create-menu-btn") && !document.querySelector("#synxit-file-app-create-menu").contains(e.target)) {
      resetFileAppMenu();
    }
  }

  function resetFileAppMenu() {
    document.getElementById("synxit-file-app-create-menu").style.display = "none";
    document.getElementById("synxit-file-app-create-folder-btn").style.display = "flex";
    document.getElementById("synxit-file-app-create-folder-container").classList.remove("no-hover");
    document.getElementById("synxit-file-app-create-folder-input").style.display = "none";
    document.getElementById("synxit-file-app-create-folder-value").value = "";
  }
  window.addEventListener("click", hideFileAppMenu);
  window.document.querySelector("#synxit-file-app-create-menu-btn").addEventListener("click", synxitFileAppCreateMenu);

  window.addEventListener("hashchange", function (e) {
    if (!window.location.hash.startsWith("#/files")) {
      document.querySelector("#synxit-file-app-create-menu-btn").removeEventListener("click", synxitFileAppCreateMenu);
      window.removeEventListener("click", hideFileAppMenu);
    }
  });

  document.getElementById("synxit-file-app-create-folder-btn").addEventListener("click", async () => {
    document.getElementById("synxit-file-app-create-folder-btn").style.display = "none";
    document.getElementById("synxit-file-app-create-folder-container").classList.add("no-hover");
    document.getElementById("synxit-file-app-create-folder-input").style.display = "flex";
  });

  document.getElementById("synxit-file-app-create-folder-apply").addEventListener("click", async () => {
    var currentPath = window.location.hash.split("#/files")[1];
    await vfscCreateFolder(currentPath, document.getElementById("synxit-file-app-create-folder-value").value);
    resetFileAppMenu();
    await update_file_list(currentPath);
  });

  vfscListContent("/").then((x) => {
    var flist = [];
    for (let i = 0; i < x.length; i++) {
      const element = x[i];
      var icon = "img/folder.svg";
      if (!x[i]["file"]) {
        flist.push({
          text: element["name"],
          icon: icon,
          click: () => {
            var link = "#/files/" + element["name"] + "/";
            window.location.hash = link;
          },
        });
      }
    }

    //Right Click Menu Options
    var options = {
      icon: true,
      contextMenu: false,
      contextMenuHandler: [],
    };
    document.getElementById("synxit-left-bar").innerHTML = "";
    if (flist.length == 0) {
      document.getElementById("synxit-file-app-main-list").innerHTML = "";
    } else {
      createFileList(document.getElementById("synxit-left-bar"), flist, options);
    }
  });

  document.querySelector("input[type=file]").addEventListener("change", async (e) =>
    uploadFilesToFileChunks(e, await importAESCryptoKey(JSON.parse(localStorage.keyRing).fileKeyRing.myKeys.mainKey), async (x) => {
      const file_id = Date.now();
      await vfscDeleteFile(window.location.hash.split("#/files")[1] + e.target.files[0].name);
      var c = [];
      var k = 0;
      document.getElementById("synxit-file-app-create-menu").style.display = "none";
      for (let i = 0; i < x.length; i++) {
        c.push(x[i]);
        if (c.length == 100) {
          await upload_file_data_chunk(file_id, k, c);
          c = [];
          k++;
        }
      }
      if (c !== []) {
        await upload_file_data_chunk(file_id, k, c);
        c = [];
        k++;
      }
      await vfscCreateFile(window.location.hash.split("#/files")[1], e.target.files[0].name, file_id, k);
      update_file_list(window.location.hash.split("#/files")[1]);
    })
  );
}
export async function main(hash) {
  // get current path
  const currentPath = hash.split("#/files")[1];
  if (currentPath == "") {
    window.location.hash = "#/files/";
    return;
  }
  if (currentPath.endsWith("/")) {
    update_file_list(currentPath);
  } else {
    const vfscFileInfo = await vfscGetFile(decodeURIComponent(currentPath));
    try {
      load_file_vfsc(vfscFileInfo["id"], JSON.parse(localStorage.keyRing).fileKeyRing.myKeys.mainKey, vfscFileInfo["size"]);
    } catch (e) {
      telemetry("client", "error", "Error while loading file:\n" + e);
      location.hash = "#/files/";
    }
    const parentPath = removeFileFromPath(currentPath);
    update_file_list(parentPath);
  }
}

function removeFileFromPath(path) {
  var pathParts = path.split("/");
  pathParts.pop();
  return pathParts.join("/") + "/";
}

async function update_file_list(currentpath) {
  var folderContent = await vfscListContent(currentpath);
  var flist = [];
  for (let i = 0; i < folderContent.length; i++) {
    const element = folderContent[i];
    var icon = "";
    if (element["file"]) {
      icon = "img/file.svg";
    } else {
      icon = "img/folder.svg";
    }
    flist.push({
      text: element["name"],
      icon: icon,
      click: () => {
        if (element["file"]) {
          var link = "#/files" + currentpath + element["name"];
        } else {
          var link = "#/files" + currentpath + element["name"] + "/";
        }
        window.location.hash = link;
      },
    });
  }

  //Right Click Menu Options
  var options = {
    icon: true,
    contextMenu: true,
    contextMenuHandler: [
      {
        text: "Details", //Details
        click: (e) => {
          console.log(currentpath + e.closest(".synxit-list-box").dataset.name);
        },
      },
      {
        text: "Delete", //Delete
        click: async (e) => {
          await vfscDelete(currentpath + e.closest(".synxit-list-box").dataset.name);
          await update_file_list(currentpath);
        },
      },
    ],
  };
  document.getElementById("synxit-file-app-main-list").innerHTML = "";
  if (flist.length == 0) {
    document.getElementById("synxit-file-app-main-list").innerHTML = "<div style='text-align: center; padding: 20px'>" + translate("{__synxit_translate_files_no_files_exist}") + "</div>";
  } else {
    createFileList(document.getElementById("synxit-file-app-main-list"), flist, options);
  }
  update_file_top_bar(currentpath);
}

function update_file_top_bar(path) {
  var topbar_path = document.getElementById("file-top-bar-path");
  topbar_path.innerHTML = "";
  function add_separator() {
    var separator = document.createElement("img");
    separator.src = "img/sub_dir.svg";
    separator.draggable = false;
    topbar_path.append(separator);
  }
  var link = "#/files/";
  const path_parts = path.split("/");
  path_parts.forEach((e) => {
    if (e !== "") {
      link += e.replace("%20", " ") + "/";
      add_separator();
      var link_el = document.createElement("a");
      link_el.href = link;
      link_el.innerText = e.replace("%20", " ");
      topbar_path.append(link_el);
    }
  });
}

function chunkSubstr(str, size) {
  const numChunks = Math.ceil(str.length / size);
  const chunks = new Array(numChunks);

  for (let i = 0, o = 0; i < numChunks; ++i, o += size) {
    chunks[i] = str.substr(o, size);
  }

  return chunks;
}

function uploadFilesToFileChunks(e, aesKey, callback) {
  // Get a reference to the file
  const file = e.target.files[0];

  // Encode the file using the FileReader API
  const reader = new FileReader();
  reader.onloadend = async () => {
    // Use a regex to remove data url part
    const resultSplit = reader.result.split(",");
    const base64String = resultSplit[1];
    const fileChunks = chunkSubstr(base64String, 1024 * 8);
    var r = [];
    r.push(JSON.parse(await encryptAes(resultSplit[0], aesKey)));
    for (let i = 0; i < fileChunks.length; i++) {
      r.push(JSON.parse(await encryptAes(fileChunks[i], aesKey)));
    }
    callback(r);
  };
  reader.readAsDataURL(file);
}

async function decryptFileChunks(c, aesKey, callback) {
  callback((await decryptAes(JSON.stringify(c[0]), aesKey)) + ",", 0, c.length);
  for (let i = 1; i < c.length; i++) {
    callback(await decryptAes(JSON.stringify(c[i]), aesKey), i, c.length);
  }
}

async function upload_file_data_chunk(file, chunk, content) {
  let url = getServerEndpoint() + "api/files";
  var data = JSON.stringify({
    function: "upload_file_chunk",
    session: localStorage.getItem("session"),
    data: {
      file: file,
      chunk: chunk,
      content: content,
    },
  });
  return await makeRequest(url, data);
}

async function get_file_data_chunk(file, chunk) {
  let url = getServerEndpoint() + "api/files";
  var data = JSON.stringify({
    function: "get_file_chunk",
    session: localStorage.getItem("session"),
    data: {
      file: file,
      chunk: chunk,
    },
  });
  return await makeRequest(url, data);
}

async function load_file_vfsc(file, key, size) {
  const aesKey = await importAESCryptoKey(key);
  var x = [];
  for (let i = 0; i < size; i++) {
    var chunk = await get_file_data_chunk(file, i);
    if (chunk.success) {
      if (i == 0) {
        // select("#synxit-file-app-main-list").showLoader();
      }
      for (let k = 0; k < chunk["data"].length; k++) {
        x.push(chunk["data"][k]);
      }
    } else {
      telemetry("server", "error", "file chunk not found, abort file chunk loading [file: " + file + ", chunk_id: " + i + "] ");
      return false;
    }
  }
  telemetry("client", "success", "Downloaded all chunks successfully");

  var fileURI = "";
  var fileType = "";
  decryptFileChunks(x, aesKey, (c, p, f) => {
    fileURI += c;
    if (p === 0) {
      fileType = c;
    }
    if (p + 1 === f) {
      if (fileType.startsWith("data:video/")) {
        openFile('<video style="width: calc(100% - 40px); height: calc(100% - 40px); padding: 15px 20px; object-fit: contain" controls id="file-view-element"></video>');
        document.getElementById("file-view-element").src = fileURI;
      } else if (fileType.startsWith("data:image/")) {
        openFile('<img style="object-fit: contain; max-width: 100%; max-height: 100%; width: auto; height: auto; z-index: 10" id="file-view-element" />');
        document.getElementById("file-view-element").src = fileURI;
      } else {
        downloadURI(fileURI, "file");
      }
      telemetry("client", "success", "All Chunks decrypted");
    }
  });
}

function openFile(p) {
  const container = document.createElement("div");
  const closeBtn = document.createElement("button");
  closeBtn.innerText = "X";
  container.classList.add("synxit-file-app-file-view-background");
  closeBtn.addEventListener("click", () => {
    container.remove();
    window.location.hash = "#/files" + removeFileFromPath(window.location.hash.split("#/files")[1]);
  });
  const fileView = document.createElement("div");
  fileView.innerHTML = p;
  fileView.classList.add("synxit-file-app-file-view");
  container.append(closeBtn);
  container.append(fileView);
  document.body.append(container);
}
