import { downloadSynxitRecoveryKey } from "./crypto.mjs";
import { translateElement } from "./translate.mjs";
import { delete_local_storage, makeRequest, getServerEndpoint } from "./utils.mjs";

class select {
  createChat(a, options) {
    if (this.element.contains(this.element.querySelector(".synxit-chat-container"))) {
      var chat_element = this.element.querySelector(".synxit-chat-container");
    } else {
      var chat_element = document.createElement("div");
      chat_element.classList.add("synxit-chat-container");
    }
    a.forEach((message) => {
      var frame = document.createElement("div");
      async function d_message(message) {
        message["envelope"]["head"]["meta"] = JSON.parse(await decryptAes(JSON.stringify(message["envelope"]["head"]["meta"]), await importAESCryptoKey(options.key)));
        message["envelope"]["body"] = JSON.parse(await decryptAes(JSON.stringify(message["envelope"]["body"]), await importAESCryptoKey(options.key)));
        return message;
      }
      d_message(message).then((element) => {
        if (element.envelope.head.meta.type == "synxit.message") {
          var b = document.createElement("div");
          b.classList.add("synxit-chat-message");
          b.dataset.hash = element.envelope.msgid;

          if (element.envelope.body.cite !== null) {
            var cite_row = document.createElement("div");
            cite_row.classList.add("synxit-chat-message-cite-row");

            var cite_from = document.createElement("div");
            cite_from.classList.add("cite-sender");
            cite_from.innerText = element.envelope.head.meta.sender + " schrieb am " + "1. Dezember";
            cite_row.appendChild(cite_from);

            var cite_content = document.createElement("div");
            cite_content.classList.add("cite-content");
            decryptAes(element.cite.content, options.key).then((r) => {
              cite_content.innerText = r;
            });
            cite_row.appendChild(cite_content);

            b.appendChild(cite_row);
          }

          sender_row = document.createElement("div");
          sender_row.classList.add("synxit-chat-message-sender-row");

          sender_user_img = document.createElement("img");
          sender_user_img.classList.add("synxit-chat-message-sender-row-user-img");
          sender_user_img.src = "/avatar/" + element.envelope.head.meta.sender;
          sender_user_img.loading = "lazy";
          sender_row.appendChild(sender_user_img);

          sender_user_name = document.createElement("div");
          sender_user_name.classList.add("synxit-chat-message-sender-row-user-name");
          sender_user_name.innerText = element.envelope.head.meta.sender;
          sender_row.appendChild(sender_user_name);

          if (element.sender == "moderator") {
            sender_user_role = document.createElement("img");
            sender_user_role.classList.add("synxit-chat-message-sender-row-user-role");
            sender_user_role.src = "img/chat_moderator.svg";
            sender_user_role.loading = "lazy";
            sender_row.appendChild(sender_user_role);
          }

          b.appendChild(sender_row);

          var list_text = document.createElement("div");
          list_text.classList.add("synxit-chat-message-body");
          list_text.innerHTML = render_message(element.envelope.body.message);

          b.appendChild(list_text);
          b.dataset.rawdata = JSON.stringify(message);

          if (options.contextMenu) {
            select(b).addContextMenu(options.contextMenuHandler);
          }

          frame.appendChild(b);
        } else {
          element.type;
          b = document.createElement("div");
          b.classList.add("synxit-chat-message-event");
          b.dataset.hash = element.hash;
          b.innerText = element.added_by + " hat " + element.added_user + " hinzugefügt";

          frame.appendChild(b);
        }
      });
      chat_element.appendChild(frame);
    });

    this.element = this.element.appendChild(chat_element);
    return this;
  }

  showLoader() {
    const outer = document.createElement("div");
    outer.classList.add("spin-container");
    const inner1 = document.createElement("div");
    const inner2 = document.createElement("div");
    outer.append(inner1);
    outer.append(inner2);
    this.element.append(outer);
    return this;
  }
}

function addContextMenu(element, a = []) {
  element.addEventListener("contextmenu", (ev) => {
    var removeElement = document.querySelectorAll(".synxit-context-menu.synxit-auto-create");
    removeElement.forEach((e) => {
      document.body.removeChild(e);
    });
    var popup_element = document.createElement("div");
    popup_element.classList.add("synxit-context-menu");
    popup_element.classList.add("synxit-auto-create");
    function popup_close() {
      document.body.removeChild(popup_element);
    }
    a.forEach((element) => {
      const b = document.createElement("div");
      b.classList.add("synxit-menu-option");
      b.innerText = element.text;
      b.addEventListener("click", (e) => {
        element.click(ev.target);
        popup_close();
      });
      popup_element.appendChild(b);
    });

    document.body.appendChild(popup_element);
    window.addEventListener("click", function close() {
      if (!popup_element.contains(ev.target)) {
        if (document.body.contains(popup_element)) {
          popup_close();
          window.removeEventListener("click", close);
        }
      }
    });
    ev.preventDefault();
    var posX = ev.x;
    var posY = ev.y;
    var wwi = window.innerWidth;
    var hwi = window.innerHeight;
    var ofh = popup_element.offsetHeight;
    var ofw = popup_element.offsetWidth;
    if (hwi - ofh > posY) {
      popup_element.style.top = posY + "px";
    } else {
      popup_element.style.top = posY - ofh + "px";
    }
    if (wwi - ofw > posX) {
      popup_element.style.left = posX + "px";
    } else {
      popup_element.style.left = posX - ofw + "px";
    }
  });
}

function addOptionMenu(a = [], target_element) {
  var removeElement = document.querySelectorAll(".synxit-context-menu.synxit-auto-create");
  removeElement.forEach((e) => {
    document.body.removeChild(e);
  });
  var popup_element = document.createElement("div");
  popup_element.classList.add("synxit-context-menu");
  popup_element.classList.add("synxit-auto-create");
  function popup_close() {
    document.body.removeChild(popup_element);
  }
  a.forEach((element) => {
    const b = document.createElement("div");
    b.classList.add("synxit-menu-option");
    b.innerText = element.text;
    b.addEventListener("click", (e) => {
      element.click(target_element);
      popup_close();
    });
    popup_element.appendChild(b);
  });

  document.body.appendChild(popup_element);
  window.addEventListener("mousedown", function close(e) {
    if (!popup_element.contains(e.target)) {
      if (document.body.contains(popup_element)) {
        popup_close();
        window.removeEventListener("click", close);
      }
    }
  });
  function real_height(element) {
    var top = 0,
      left = 0;
    do {
      top += element.offsetTop || 0;
      left += element.offsetLeft || 0;
      element = element.offsetParent;
    } while (element);

    return {
      top: top,
      left: left,
    };
  }

  var pos = real_height(target_element);
  var posX = pos.left + target_element.offsetWidth;
  var posY = pos.top + target_element.offsetHeight;
  var wwi = window.innerWidth;
  var hwi = window.innerHeight;
  var ofh = popup_element.offsetHeight;
  var ofw = popup_element.offsetWidth;
  if (hwi - ofh > posY) {
    popup_element.style.top = posY + "px";
  } else {
    popup_element.style.top = posY - ofh + "px";
  }
  if (wwi - ofw > posX) {
    popup_element.style.left = posX - 20 + "px";
  } else {
    popup_element.style.left = posX - ofw - 20 + "px";
  }
}
export function createFileList(element, a, options = {}) {
  const list_element = document.createElement("div");
  list_element.classList.add("synxit-list-container");

  a.forEach((element) => {
    const b = document.createElement("div");
    b.classList.add("synxit-list-box");
    b.dataset.name = element.text;

    if (options.icon) {
      const list_icon = document.createElement("img");
      list_icon.classList.add("synxit-list-icon");
      list_icon.src = element.icon;
      list_icon.loading = "lazy";
      b.appendChild(list_icon);
    }

    const list_text = document.createElement("div");
    list_text.classList.add("synxit-list-text");
    list_text.innerText = element.text;
    b.appendChild(list_text);

    if (options.contextMenu) {
      const list_context_btn = document.createElement("img");
      list_context_btn.classList.add("synxit-list-context-btn");
      list_context_btn.src = "img/menu.svg";
      list_context_btn.loading = "lazy";
      list_context_btn.addEventListener("click", (e) => {
        e.preventDefault();
        addOptionMenu(options.contextMenuHandler, e.target);
      });
      b.appendChild(list_context_btn);
      addContextMenu(b, options.contextMenuHandler);
    }

    b.addEventListener("click", (ev) => {
      if (!ev.target.matches(".synxit-list-context-btn")) {
        element.click(ev);
      }
    });

    list_element.appendChild(b);
  });

  element.appendChild(list_element);
}

function render_message(text) {
  let reg_url = /((?:https?|ftp):\/\/[a-zA-Z0-9][\w+\d+&@\-#\/%?=~_|!:,.;+]*)/gim;
  let reg_www = /(?<!\/)(www\.[a-zA-Z0-9][\w+\d+&@\-#\/%?=~_|!:,.;+]*)/gim;
  let reg_user = /\B@[a-z0-9_.-]+/gi;

  text = text.replace(/</g, "&lt;");
  text = text.replace(/>/g, "&gt;");

  var match_www = text.match(reg_www);
  var match_url = text.match(reg_url);
  var match_user = text.match(reg_user);
  if (match_www != null) {
    match_www.forEach((e) => {
      text = text.replace(e, '<div class="tooltip"><a href="https://' + e + '">' + e + '</a><span class="tooltiptext">' + e + "</span></div>");
    });
  }

  if (match_url != null) {
    match_url.forEach((e) => {
      text = text.replace(e, '<div class="tooltip"><a href="https://' + e + '">' + e + '</a><span class="tooltiptext">' + e + "</span></div>");
    });
  }

  if (match_user != null) {
    match_user.forEach((e) => {
      text = text.replace(
        e,
        '<div class="tooltip"><b><a class="mention-container"  href="#/' +
          e +
          '">' +
          e +
          '</a></b><div class="tooltiptext" style="display: flex;"><img style="heigth: 80px; width: 80px;" src="/avatar/' +
          e.replace("@", "") +
          '"><span style="font-size: 20px">' +
          e.replace("@", "") +
          "</span></div></div>"
      );
    });
  }
  return text;
}

function createModal(a, template = document.createElement("div")) {
  var modal_element = document.createElement("div");
  var modal_topBar = document.createElement("div");
  var modal_title = document.createElement("div");
  var modal_close_btn = document.createElement("img");
  var modal_background = document.createElement("div");
  var modal_box = document.createElement("div");
  var modal_body = document.createElement("div");
  modal_close_btn.src = "img/close.svg";
  modal_close_btn.loading = "lazy";
  function modal_close() {
    document.body.removeChild(modal_element);
  }
  modal_background.addEventListener("click", (e) => {
    modal_close();
  });
  modal_close_btn.addEventListener("click", (e) => {
    modal_close();
  });
  modal_topBar.classList.add("synxit-modal-topbar");
  modal_close_btn.classList.add("synxit-modal-close-btn");
  modal_background.classList.add("synxit-modal-background");
  modal_element.classList.add("synxit-modal-container");
  modal_box.classList.add("synxit-modal-box");
  modal_title.classList.add("synxit-modal-title");
  modal_title.innerText = a;
  modal_body.classList.add("synxit-modal-box-body");
  modal_body.appendChild(template.cloneNode(true));
  modal_topBar.appendChild(modal_title);
  modal_topBar.appendChild(modal_close_btn);
  modal_element.appendChild(modal_background);
  modal_box.appendChild(modal_topBar);
  modal_box.appendChild(modal_body);
  modal_element.appendChild(modal_box);
  document.body.appendChild(modal_element);
}

function showNotification(title, type, content, callback, timeout) {
  function native(t, msg, icon = "img/icon.svg") {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notification");
    } else if (Notification.permission === "granted") {
      var notification = new Notification(t, {
        body: msg,
        icon: icon,
        vibrate: [200, 100, 200],
      });
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then(function (permission) {
        if (permission === "granted") {
          var notification = new Notification(t, {
            body: msg,
            icon: icon,
            vibrate: [200, 100, 200],
          });
        }
      });
    }
  }
  if (!document.hasFocus()) {
    native(title, content);
  } else {
  }
}

function show_settings() {
  createModal("Einstellungen", document.getElementById("synxit-settings-template"));
  document.querySelectorAll(".synxit-download-recovery-key").forEach((e) => {
    e.addEventListener("click", () => {
      downloadSynxitRecoveryKey();
    });
  });

  document.querySelectorAll(".synxit-dropbtn").forEach((e) => {
    e.addEventListener("click", () => {
      toggleDropdown(e);
    });
  });

  document.querySelectorAll(".select-language-dropdown-entry").forEach((element) => {
    element.addEventListener("click", () => {
      localStorage.setItem("lang", element.dataset.language);
    });
  });
}

function toggleDropdown(element) {
  element.parentElement.querySelector(".synxit-dropdown-content").classList.toggle("synxit-dropdown-show");
}

export function initUI() {
  window.addEventListener("click", (e) => {
    if (!e.target.matches("#header-user-avatar") && !document.querySelector("#synxit-header-menu").contains(e.target)) {
      document.querySelector("#synxit-header-menu").style.display = "none";
    }
  });
  window.onclick = function (event) {
    if (!event.target.matches(".synxit-dropbtn")) {
      var dropdowns = document.getElementsByClassName("synxit-dropdown-content");
      var i;
      for (i = 0; i < dropdowns.length; i++) {
        var openDropdown = dropdowns[i];
        if (openDropdown.classList.contains("synxit-dropdown-show")) {
          openDropdown.classList.remove("synxit-dropdown-show");
        }
      }
    }
  };
  document.querySelector("#header-user-avatar").addEventListener("click", (e) => {
    if (document.querySelector("#synxit-header-menu").style.display == "block") {
      document.querySelector("#synxit-header-menu").style.display = "none";
    } else {
      document.querySelector("#synxit-header-menu").style.display = "block";
    }
  });
  document.querySelector("#header-menu-status-btn").addEventListener("click", (e) => {
    createModal("Status Setzen", document.getElementById("synxit-set-status-template"));
    document.querySelector("#synxit-header-menu").style.display = "none";
  });
  document.querySelector("#header-menu-settings-btn").addEventListener("click", (e) => {
    show_settings();
    document.querySelector("#synxit-header-menu").style.display = "none";
  });
  document.querySelector("#header-search").addEventListener("click", (e) => {
    if (document.querySelector("#synxit-search-menu").style.display == "block") {
      document.querySelector("#synxit-search-menu").style.display = "none";
    } else {
      document.querySelector("#synxit-search-menu").style.display = "block";
    }
  });
  document.querySelector("#synxit-menu-logout").addEventListener("click", async (e) => {
    await makeRequest(getServerEndpoint() + "api/session", JSON.stringify({ function: "destroy_session", session: localStorage.getItem("session") }));
    delete_local_storage();
    window.location.reload();
  });
  window.addEventListener("click", (e) => {
    if (!e.target.matches("#header-search") && !document.querySelector("#synxit-search-menu").contains(e.target)) {
      document.querySelector("#synxit-search-menu").style.display = "none";
    }
  });
  window.addEventListener("keydown", function (e) {
    if (e.code === "KeyF" && e.ctrlKey) {
      e.preventDefault();
      if (document.querySelector("#synxit-search-menu").style.display == "block") {
        document.querySelector("#synxit-search-menu").style.display = "none";
      } else {
        document.querySelector("#synxit-search-menu").style.display = "block";
        document.getElementById("synxit-search-menu-input").focus();
      }
    } else if (e.code === "KeyM" && e.ctrlKey) {
      e.preventDefault();
      if (document.querySelector("#synxit-header-menu").style.display == "block") {
        document.querySelector("#synxit-header-menu").style.display = "none";
      } else {
        document.querySelector("#synxit-header-menu").style.display = "block";
        document.querySelector("#header-menu-status-btn").focus();
      }
    }
  });
}
