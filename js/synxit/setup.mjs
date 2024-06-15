import { createKeyRings } from "./../synxit-api/crypto.mjs";
import { getServerEndpoint, makeRequest } from "./utils.mjs";
var user, setupKey;
function int() {
  var hash = window.location.hash.split("#")[1];
  var hashDecoded = JSON.parse(atob(hash));
  setupKey = hashDecoded["setup_key"];
  user = hashDecoded["user"];

  document.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    setup();
  });
  console.log(user, setupKey);
}

window.addEventListener("load", int);

async function setup() {
  const password = document.getElementById("password").value;
  const passwordConfirm = document.getElementById("password-confirm").value;
  if (password != passwordConfirm) {
    alert("Passwords do not match");
    return;
  }
  const out = await createKeyRings(password);
  const keyRing = out["userKeyring"];
  const authData = out["authData"];
  await makeRequest(getServerEndpoint() + "api/auth", JSON.stringify({ function: "setup_user", data: { user: user, setup_key: setupKey, keyRing: keyRing, authData: authData } }));
  alert("Setup complete");
  window.location.href = "login.html";
}
