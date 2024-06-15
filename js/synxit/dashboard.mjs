import { translate } from "./translate.mjs";
import { createFileList } from "./ui.mjs";
import { listFolderContent } from "../synxit-api/index.mjs";

export function int() { }
export function main(hash) {
  updateDashboardFileList();
  updateDashboardGreeting();
}
function updateDashboardGreeting() {
  var hours = new Date().getHours();
  var message = hours < 12 ? translate("{__synxit_translate_good_morning}") : hours < 18 ? translate("{__synxit_translate_good_afternoon}") : translate("{__synxit_translate_good_evening}");
  document.getElementById("dashboard-pre-greeting").innerText = message;
}
async function updateDashboardFileList() {
  const currentpath = "/";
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
          var link = "#/files/" + element["name"];
        } else {
          var link = "#/files/" + element["name"] + "/";
        }
        window.location.hash = link;
      },
    });
  }

  //Right Click Menu Options
  var options = {
    icon: true,
    contextMenu: false,
    contextMenuHandler: [],
  };
  document.getElementById("dashboard-file-list").innerHTML = "";
  if (flist.length == 0) {
    document.getElementById("dashboard-file-list").innerHTML = "<div style='text-align: center; padding: 20px'>" + translate("{__synxit_translate_files_no_files_exist}") + "</div>";
  } else {
    createFileList(document.getElementById("dashboard-file-list"), flist, options);
  }
}
