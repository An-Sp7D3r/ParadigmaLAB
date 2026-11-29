"use strict";

const form = document.querySelector("#fileguard-form");
const fileInput = document.querySelector("#file-input");
const fileInfo = document.querySelector("#file-info");
const calculateButton = document.querySelector("#calculate-button");
const runtimeStatus = document.querySelector("#runtime-status");
const resultPanel = document.querySelector("#hash-result");
const hashOutput = document.querySelector("#hash-output");
const copyButton = document.querySelector("#copy-button");
const expectedInput = document.querySelector("#expected-hash");
const compareButton = document.querySelector("#compare-button");
const comparison = document.querySelector("#comparison-result");
const appMessage = document.querySelector("#app-message");
const MAX_FILE_SIZE = 25 * 1024 * 1024;
let worker;
let requestId = 0;
let busy = false;
let actualHash = "";
let fileVersion = 0;
const pending = new Map();

function showMessage(message, error = false) {
  appMessage.textContent = message;
  appMessage.classList.toggle("is-error", error);
}

function setBusy(value) {
  busy = value;
  form.setAttribute("aria-busy", String(value));
  calculateButton.disabled = value || !fileInput.files.length;
  compareButton.disabled = value || !actualHash;
  copyButton.disabled = value || !actualHash;
}

function resetComparison() {
  comparison.textContent = "";
  comparison.className = "comparison-result";
  expectedInput.removeAttribute("aria-invalid");
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker("fileguard-worker.js");
  worker.onmessage = ({ data }) => {
    const request = pending.get(data.id);
    if (!request) return;
    clearTimeout(request.timeout);
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error));
    else request.resolve(data.result);
  };
  worker.onerror = () => {
    stopWorker("Python could not start. Check your connection and try again.");
  };
  return worker;
}

function stopWorker(message) {
  worker?.terminate();
  worker = undefined;
  for (const request of pending.values()) {
    clearTimeout(request.timeout);
    request.reject(new Error(message));
  }
  pending.clear();
  runtimeStatus.textContent = "Python is unavailable. Try again to reload it.";
}

function requestPython(type, payload = {}, transfer = []) {
  return new Promise((resolve, reject) => {
    const activeWorker = getWorker();
    const id = ++requestId;
    const timeout = setTimeout(() => {
      stopWorker("Python took too long to respond. Check your connection and try again.");
    }, 120000);
    pending.set(id, { resolve, reject, timeout });
    try {
      activeWorker.postMessage({ id, type, ...payload }, transfer);
    } catch (error) {
      clearTimeout(timeout);
      pending.delete(id);
      reject(error);
    }
  });
}

fileInput.addEventListener("change", () => {
  fileVersion += 1;
  actualHash = "";
  resultPanel.hidden = true;
  hashOutput.value = "";
  resetComparison();
  showMessage("");
  const file = fileInput.files[0];
  fileInfo.textContent = file
    ? `${file.name} · ${file.size.toLocaleString("en-US")} bytes`
    : "No file selected.";
  setBusy(busy);
});

expectedInput.addEventListener("input", resetComparison);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const file = fileInput.files[0];
  if (!file) {
    showMessage("Select a file first.", true);
    return;
  }
  actualHash = "";
  resultPanel.hidden = true;
  resetComparison();
  if (file.size > MAX_FILE_SIZE) {
    setBusy(false);
    showMessage("This version supports files up to 25 MiB. Select a smaller file.", true);
    return;
  }
  const version = fileVersion;
  setBusy(true);
  showMessage("Loading Python and reading your file. The first run may take a moment.");
  runtimeStatus.textContent = "Loading Python…";
  try {
    await requestPython("initialize");
    runtimeStatus.textContent = "Python is ready · Pyodide";
    let content;
    try {
      content = await file.arrayBuffer();
    } catch {
      throw new Error("Could not read the file. Select it again and retry.");
    }
    if (version !== fileVersion) return;
    showMessage("Calculating SHA-256…");
    const digest = await requestPython("hash", { content }, [content]);
    if (version !== fileVersion) return;
    actualHash = digest;
    hashOutput.value = digest;
    resultPanel.hidden = false;
    showMessage("Hash calculated. You can copy it or compare it with a reference hash.");
  } catch (error) {
    if (version === fileVersion) showMessage(error.message, true);
    if (!actualHash) runtimeStatus.textContent = "Calculation could not finish. You can try again.";
  } finally {
    setBusy(false);
  }
});

compareButton.addEventListener("click", async () => {
  if (busy || !actualHash) return;
  resetComparison();
  const expectedHash = expectedInput.value.trim();
  if (!/^[0-9a-fA-F]{64}$/.test(expectedHash)) {
    expectedInput.setAttribute("aria-invalid", "true");
    comparison.textContent = "Enter a valid SHA-256 hash (64 hexadecimal characters).";
    comparison.classList.add("is-error");
    expectedInput.focus();
    return;
  }
  const version = fileVersion;
  const reference = expectedInput.value;
  setBusy(true);
  try {
    const matches = await requestPython("compare", { actualHash, expectedHash });
    if (version !== fileVersion || reference !== expectedInput.value) return;
    comparison.textContent = matches
      ? "Match — the file matches the reference hash."
      : "Mismatch — the file does not match the reference hash.";
    comparison.classList.add(matches ? "is-match" : "is-mismatch");
  } catch (error) {
    if (version === fileVersion) showMessage(error.message, true);
  } finally {
    setBusy(false);
  }
});

copyButton.addEventListener("click", async () => {
  if (!actualHash || busy) return;
  const digest = actualHash;
  try {
    await navigator.clipboard.writeText(digest);
    if (actualHash === digest) showMessage("Hash copied to clipboard.");
  } catch {
    if (actualHash === digest) {
      hashOutput.focus();
      hashOutput.select();
      showMessage("Automatic copying is unavailable. The hash is selected; copy it manually.");
    }
  }
});

if (location.protocol === "file:") {
  showMessage("Open this page using a local HTTP server or GitHub Pages to run Python.", true);
}
setBusy(false);
