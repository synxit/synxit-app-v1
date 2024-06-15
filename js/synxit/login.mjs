import { broadcast } from "./broadcast.mjs";
import { isElectron, makeRequest, getServerEndpoint } from "./utils.mjs";
import { telemetry } from "./telemetry.mjs";
import { sha512, importPBKDF2, loginKeyRing } from "./../synxit-api/crypto.mjs";
import { translate } from "./translate.mjs";
import { config } from "../../config.js";
var username = "";
var password = "";

window.addEventListener("load", () => {
  document.querySelector("#synxit-login-server-value").placeholder = config.api;
});

document.querySelector("form").addEventListener("submit", (e) => {
  e.preventDefault();
  username = document.querySelector("#username").value;
  password = document.querySelector("#password").value;
  const server_endpoint = document.querySelector("#synxit-login-server-value").value;
  if (server_endpoint != "") {
    localStorage.setItem("server_endpoint", server_endpoint);
  } else {
    localStorage.setItem("server_endpoint", config.api);
  }
  getChallenge(username, password);
});

async function validateChallenge(hash, callback = challenge_result) {
  const out = await makeRequest(getServerEndpoint() + "api/auth", JSON.stringify({ function: "validate_challenge", data: { challenge: hash }, session: localStorage.getItem("session") }));
  if (out["success"]) {
    telemetry("server", "success", "Challenge verified");
  } else {
    telemetry("server", "debug", "Challenge incorrect result");
  }
  callback(out);
}

function validate_totp(totp, callback = challenge_result) {
  let xhr = new XMLHttpRequest();
  let url = getServerEndpoint() + "api/auth";
  xhr.open("POST", url, true);
  xhr.setRequestHeader("Content-Type", "application/json");
  xhr.onreadystatechange = function () {
    if (xhr.readyState === 4 && xhr.status === 200) {
      var out = JSON.parse(xhr.responseText);
      callback(out);
    }
  };
  var data = JSON.stringify({
    function: "auth_totp",
    data: {
      totp: totp,
    },
  });
  xhr.send(data);
}

async function challenge_result(out) {
  if (out["success"]) {
    if (out["data"]["require_2FA"]) {
      // require 2FA
    } else {
      await loginKeyRing(out["data"]["privateKeyRing"], password);
      // Login successful - redirect to dashboard

      if (isElectron()) {
        broadcast("logged_in", true);
        window.close();
      } else {
        window.location.href = "./";
      }
    }
  } else {
    if (isElectron()) {
      document.querySelector("#username").value = "";
      document.querySelector("#password").value = "";
      alert(translate("{__synxit_translate_wrong_credentials}"));
    }
    // Login failed
  }
}

async function getChallenge(user, pass) {
  const out = await makeRequest(getServerEndpoint() + "api/auth", JSON.stringify({ function: "get_challenge", data: { user: user }, session: localStorage.getItem("session") }));
  if (out["success"]) {
    telemetry("server", "debug", "Challenge generated");
    telemetry("client", "debug", "Challenge received");
    const hash = await sha512(out["data"]["salt"] + pass);
    telemetry("client", "info", "Password hashed with SHA512");
    const challenge = await sha512(hash + out["data"]["challenge"]);
    localStorage.setItem("session", out["data"]["session"]);
    validateChallenge(challenge);
  } else {
  }
}
telemetry("client", "debug", "synxit/telemetry loaded successfully");
