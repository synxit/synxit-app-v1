import { addListener } from "./broadcast.mjs";
import { int as dashboardInt, main as dashboardMain } from "./dashboard.mjs";
import { init as filesInit, main as filesMain } from "./files.mjs";
import { telemetry } from "./telemetry.mjs";
import { translateElement, translateText } from "./translate.mjs";
import { initUI } from "./ui.mjs";
import { getServerEndpoint, isElectron, makeRequest } from "./utils.mjs";

var _BackgroundServices = {
  currentApp: [],
  global: [],
};

var _SessionData = {};

if (localStorage.getItem("session") == null) {
  login();
}

window.addEventListener("load", async () => {
  translateElement(document.body);
  const session_data = await makeRequest(getServerEndpoint() + "api/session", JSON.stringify({ function: "get_session", session: localStorage.getItem("session") }));
  if (session_data["success"]) {
    _SessionData = session_data["data"];
    document.getElementById("synxit-main-overlay-login").remove();
  } else {
    login();
  }
  initUI();
  // For tabbing for checkboxes with labels
  document.querySelectorAll("label").forEach((x) => {
    x.addEventListener(
      "keypress",
      function (evt) {
        if (evt.key === " ") {
          document.getElementById(x.htmlFor).checked = !document.getElementById(x.htmlFor).checked;
        }
      },
      false
    );
  });

  render_function_classes();
  init();
});

window.addEventListener("hashchange", init);
var currentApp = "";
async function init() {
  var hash = window.location.hash;
  _BackgroundServices.currentApp.forEach((id) => {
    clearInterval(id);
  });
  _BackgroundServices.currentApp = [];
  if (hash == "#/chats") {
    currentApp = "chats";
  } else if (hash.startsWith("#/files")) {
    if (currentApp != "files") {
      telemetry("client", "debug", "Loading files app");
      await loadAppHTML("files");
      filesInit();
    }
    telemetry("client", "debug", "Running file app main function");
    currentApp = "files";
    filesMain(hash);
  } else if (hash.startsWith("#/@")) {
    currentApp = "profile";
  } else if (hash == "#/passwords") {
    currentApp = "passwords";
  } else if (hash.startsWith("#/dashboard")) {
    if (currentApp != "dashboard") {
      telemetry("client", "debug", "Loading Dashboard app");
      await loadAppHTML("dashboard");
      dashboardInt();
    }
    telemetry("client", "debug", "Running dashboard app main function");
    currentApp = "dashboard";
    dashboardMain(hash);
  } else {
    window.location.hash = "#/dashboard";
  }
}

function loadAppHTML(app) {
  return new Promise(function (resolve) {
    let resURL = "html/" + app + ".html";
    const xhr = new XMLHttpRequest();
    xhr.open("GET", resURL, true);
    xhr.send();
    xhr.onload = function () {
      document.querySelector("#synxit-page-content").innerHTML = translateText(xhr.response);
      render_function_classes();
      resolve(true);
    };
  });
}

function render_function_classes() {
  document.querySelectorAll(".user-display-name-data-value-me").forEach((e) => {
    e.innerText = _SessionData["user"]["displayName"];
  });

  document.querySelectorAll(".user-status-data-value-me").forEach((e) => {
    e.innerText = _SessionData["user"]["statusIcon"];
  });
  document.querySelectorAll(".user-avatar-data-value-me").forEach((e) => {
    e.src = getServerEndpoint() + "avatar/" + _SessionData["user"]["id"];
  });
}

function login() {
  if (isElectron()) {
    document.body.innerHTML = "";
    addListener("logged_in", () => {
      window.location.reload();
      window.focus();
    });
    window.open("login.html", "login", "menubar=0,frame=0,width=360,height=400");
    return;
  } else {
    window.location.href = "login.html";
    return;
  }
}
