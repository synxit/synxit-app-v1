const channel = "synxit_channel";
const bc = new BroadcastChannel(channel);
export function addListener(key, callback) {
  bc.addEventListener("message", (event) => {
    if (event.data.key === key) {
      callback(event.data.value);
    }
  });
}
export function broadcast(key, value) {
  bc.postMessage({ key, value });
}
export function removeListener(key, callback) {
  bc.removeEventListener("message", (event) => {
    if (event.data.key === key) {
      callback(event.data.value);
    }
  });
}
