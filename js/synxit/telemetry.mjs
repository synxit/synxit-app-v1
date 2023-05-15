export function telemetry(from, type, message) {
  var f = "";
  if (from == "server") {
    f = "SERVER";
  } else {
    f = "CLIENT";
  }
  if (type == "success") {
    console.log("%c[" + f + "]%c[SUCCESS]%c " + message, "color: #4488FF;  font-weight: bold;", "color: #44FF44;  font-weight: bold;", "color: unset");
  } else if (type == "error") {
    console.log("%c[" + f + "]%c[ ERROR ]%c " + message, "color: #4488FF;  font-weight: bold;", "color: #FF0000;  font-weight: bold;", "color: unset");
  } else {
    console.log("%c[" + f + "]%c[ DEBUG ]%c " + message, "color: #4488FF;  font-weight: bold;", "color: #888;  font-weight: bold;", "color: unset");
  }
}
