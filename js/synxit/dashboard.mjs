import { translate } from "./translate.mjs";

export function int() {}
export function main(hash) {
  updateDashboardGreeting();
}
function updateDashboardGreeting() {
  var hours = new Date().getHours();
  var message = hours < 12 ? translate("{__synxit_translate_good_morning}") : hours < 18 ? translate("{__synxit_translate_good_afternoon}") : translate("{__synxit_translate_good_evening}");
  document.getElementById("dashboard-pre-greeting").innerText = message;
}
