import { broadcast } from "./broadcast.mjs";

window.addEventListener("load", () => {
  document.getElementById("synxit-login-btn").addEventListener("click", () => {
    broadcast("logged_in", true);
    localStorage.setItem("session", "x1234");
    window.close();
  });
});
