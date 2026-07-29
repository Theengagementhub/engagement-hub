// Stand-in for the Claude-artifact "window.storage" API, backed by
// this browser's localStorage. Data here is LOCAL TO EACH BROWSER —
// it is not synced between different managers/devices. Swap this file
// out for a real backend (Supabase, Firebase, your own API, etc.)
// when you're ready for a shared, multi-user version.

const PREFIX = "engagement-hub:";

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + "data") || "{}");
  } catch (e) {
    return {};
  }
}

function writeAll(data) {
  localStorage.setItem(PREFIX + "data", JSON.stringify(data));
}

export const storage = {
  async get(key) {
    const data = readAll();
    if (!(key in data)) return null;
    return { key, value: data[key], shared: false };
  },
  async set(key, value) {
    const data = readAll();
    data[key] = value;
    writeAll(data);
    return { key, value, shared: false };
  },
  async delete(key) {
    const data = readAll();
    const existed = key in data;
    delete data[key];
    writeAll(data);
    return { key, deleted: existed, shared: false };
  },
  async list(prefix = "") {
    const data = readAll();
    return { keys: Object.keys(data).filter((k) => k.startsWith(prefix)), prefix, shared: false };
  },
};
