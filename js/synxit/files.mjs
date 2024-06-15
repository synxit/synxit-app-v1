import { telemetry } from "./telemetry.mjs";
import { translate } from "./translate.mjs";
import { createFileList } from "./ui.mjs";
import { downloadURI } from "./utils.mjs";
import { newFile, newFolder, listFolderContent, getFile, deletePath } from "./../synxit-api/index.mjs";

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
    await newFolder(currentPath, document.getElementById("synxit-file-app-create-folder-value").value);
    resetFileAppMenu();
    await update_file_list(currentPath);
  });

  listFolderContent("/").then((x) => {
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

  document.querySelector("input[type=file]").addEventListener("change", async (e) => {
    var currentPath = window.location.hash.split("#/files")[1];
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onloadend = async () => {
      await newFile(currentPath, file.name, reader.result);
      await update_file_list(currentPath);
      telemetry("client", "success", "File uploaded successfully");
    };
    reader.readAsDataURL(file);
  }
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
    openFile(currentPath);
  }
}

function removeFileFromPath(path) {
  var pathParts = path.split("/");
  pathParts.pop();
  return pathParts.join("/") + "/";
}

async function update_file_list(currentpath) {
  var folderContent = await listFolderContent(currentpath);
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
          await deletePath(currentpath + e.closest(".synxit-list-box").dataset.name);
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

async function openFile(file) {
  const fileURI = await getFile(file);
  const fileType = fileURI.split(",")[0];

  telemetry("client", "success", "Downloaded all chunks successfully");
  if (fileType.startsWith("data:video/")) {
    openFileModal('<video style="width: calc(100% - 40px); height: calc(100% - 40px); padding: 15px 20px; object-fit: contain" controls id="file-view-element"></video>');
    document.getElementById("file-view-element").src = fileURI;
  } else if (fileType.startsWith("data:image/")) {
    openFileModal('<img style="object-fit: contain; max-width: 100%; max-height: 100%; width: auto; height: auto; z-index: 10" id="file-view-element" />');
    document.getElementById("file-view-element").src = fileURI;
  } else {
    downloadURI(fileURI, "file");
  }
}

function openFileModal(p) {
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
