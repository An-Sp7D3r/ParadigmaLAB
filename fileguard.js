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
const comparisonMode = document.querySelector("#comparison-mode");
const referenceFields = document.querySelector("#reference-fields");
const secondFileFields = document.querySelector("#second-file-fields");
const secondFileInput = document.querySelector("#second-file-input");
const secondFileInfo = document.querySelector("#second-file-info");
const secondHashPanel = document.querySelector("#second-hash-result");
const secondHashOutput = document.querySelector("#second-hash-output");
const downloadButton = document.querySelector("#download-button");
const MAX_FILE_SIZE = 25 * 1024 * 1024;
let worker;
let requestId = 0;
let busy = false;
let actualHash = "";
let fileVersion = 0;
let comparisonVersion = 0;
let fileResult = null;
let comparisonRecord = null;
const pending = new Map();

function showMessage(message, error = false) {
  appMessage.textContent = message;
  appMessage.classList.toggle("is-error", error);
}

function setBusy(value) {
  busy = value;
  form.setAttribute("aria-busy", String(value));
  calculateButton.disabled = value || !fileInput.files.length;
  const canCompare = comparisonMode.value === "files"
    ? fileInput.files.length && secondFileInput.files.length
    : actualHash;
  compareButton.disabled = value || !canCompare;
  copyButton.disabled = value || !actualHash;
  downloadButton.disabled = value || !fileResult;
}

function resetComparison() {
  comparisonVersion += 1;
  comparisonRecord = null;
  comparison.textContent = "";
  comparison.className = "comparison-result";
  expectedInput.removeAttribute("aria-invalid");
  secondHashPanel.hidden = true;
  secondHashOutput.value = "";
}

function describeFile(file) {
  return file ? `${file.name} · ${file.size.toLocaleString("en-US")} bytes` : "No file selected.";
}

function clearFileResult() {
  actualHash = "";
  fileResult = null;
  resultPanel.hidden = true;
  hashOutput.value = "";
}

function saveFileResult(file, digest) {
  actualHash = digest;
  fileResult = { file_name: file.name, file_size: file.size,
    file_hash: digest, checked_at: new Date().toISOString() };
  hashOutput.value = digest;
  resultPanel.hidden = false;
}

function validateFile(file) {
  if (!file) throw new Error("Select a file first.");
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("This version supports files up to 25 MiB each. Select a smaller file.");
  }
}

async function initializeRuntime() {
  runtimeStatus.textContent = "Loading Python…";
  await requestPython("initialize");
  runtimeStatus.textContent = "Python is ready · Pyodide";
}

async function hashFile(file) {
  validateFile(file);
  let content;
  try {
    content = await file.arrayBuffer();
  } catch {
    throw new Error("Could not read the file. Select it again and retry.");
  }
  return requestPython("hash", { content }, [content]);
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker("fileguard-worker.js?v=module-runtime-2", { type: "module" });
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
  clearFileResult();
  resetComparison();
  showMessage("");
  fileInfo.textContent = describeFile(fileInput.files[0]);
  setBusy(busy);
});

expectedInput.addEventListener("input", () => {
  resetComparison();
  showMessage("");
});

secondFileInput.addEventListener("change", () => {
  resetComparison();
  secondFileInfo.textContent = describeFile(secondFileInput.files[0]);
  showMessage("");
  setBusy(busy);
});

function updateComparisonMode() {
  resetComparison();
  const twoFiles = comparisonMode.value === "files";
  referenceFields.hidden = twoFiles;
  secondFileFields.hidden = !twoFiles;
  compareButton.textContent = twoFiles ? "Compare files" : "Compare hashes";
  showMessage("");
  setBusy(busy);
}
comparisonMode.addEventListener("change", updateComparisonMode);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const file = fileInput.files[0];
  if (!file) {
    showMessage("Select a file first.", true);
    return;
  }
  clearFileResult();
  resetComparison();
  try {
    validateFile(file);
  } catch (error) {
    setBusy(false);
    showMessage(error.message, true);
    return;
  }
  const version = fileVersion;
  setBusy(true);
  showMessage("Loading Python and reading your file. The first run may take a moment.");
  try {
    await initializeRuntime();
    if (version !== fileVersion) return;
    showMessage("Calculating SHA-256…");
    const digest = await hashFile(file);
    if (version !== fileVersion) return;
    saveFileResult(file, digest);
    showMessage("Hash calculated. You can copy it, compare it or download a report.");
  } catch (error) {
    if (version === fileVersion) showMessage(error.message, true);
    if (!actualHash) runtimeStatus.textContent = "Calculation could not finish. You can try again.";
  } finally {
    setBusy(false);
  }
});

compareButton.addEventListener("click", async () => {
  if (busy) return;
  resetComparison();
  const mode = comparisonMode.value;
  const file = fileInput.files[0];
  const secondFile = secondFileInput.files[0];
  let expectedHash = expectedInput.value.trim();
  if (mode !== "files" && !actualHash) return;
  if (mode === "files") {
    try {
      validateFile(file);
      validateFile(secondFile);
    } catch (error) {
      showMessage(error.message, true);
      return;
    }
  } else if (!/^[0-9a-fA-F]{64}$/.test(expectedHash)) {
    expectedInput.setAttribute("aria-invalid", "true");
    comparison.textContent = "Enter a valid SHA-256 hash (64 hexadecimal characters).";
    comparison.classList.add("is-error");
    expectedInput.focus();
    return;
  }
  const version = fileVersion;
  const comparisonSnapshot = comparisonVersion;
  const isCurrent = () => version === fileVersion && comparisonSnapshot === comparisonVersion;
  setBusy(true);
  showMessage(mode === "files" ? "Calculating file hashes. The first run may take a moment." : "Comparing hashes…");
  try {
    if (mode === "files") {
      await initializeRuntime();
      if (!isCurrent()) return;
      if (!actualHash) {
        const digest = await hashFile(file);
        if (version !== fileVersion) return;
        saveFileResult(file, digest);
      }
      if (!isCurrent()) return;
      expectedHash = await hashFile(secondFile);
      if (!isCurrent()) return;
    }
    const matches = await requestPython("compare", { actualHash, expectedHash });
    if (!isCurrent()) return;
    comparisonRecord = { reference_hash: expectedHash, compared_at: new Date().toISOString() };
    if (mode === "files") {
      comparisonRecord.comparison_file_name = secondFile.name;
      comparisonRecord.comparison_file_size = secondFile.size;
      secondHashOutput.value = expectedHash;
      secondHashPanel.hidden = false;
    }
    const subject = mode === "files" ? "the files have the same SHA-256 hash." : "the file matches the reference hash.";
    const difference = mode === "files" ? "the files have different SHA-256 hashes." : "the file does not match the reference hash.";
    comparison.textContent = matches ? `Match — ${subject}` : `Mismatch — ${difference}`;
    comparison.classList.add(matches ? "is-match" : "is-mismatch");
    showMessage("Comparison complete. You can download the report.");
  } catch (error) {
    if (isCurrent()) showMessage(error.message, true);
  } finally {
    setBusy(false);
  }
});

downloadButton.addEventListener("click", async () => {
  if (busy || !fileResult) return;
  const version = fileVersion;
  const comparisonSnapshot = comparisonVersion;
  const report = { ...fileResult, ...comparisonRecord };
  setBusy(true);
  try {
    const text = await requestPython("report", { report });
    if (version !== fileVersion || comparisonSnapshot !== comparisonVersion) return;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `fileguard-report-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showMessage("Report download requested.");
  } catch (error) {
    if (version === fileVersion && comparisonSnapshot === comparisonVersion) showMessage(error.message, true);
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

updateComparisonMode();
if (location.protocol === "file:") {
  showMessage("Open this page using a local HTTP server or GitHub Pages to run Python.", true);
}
setBusy(false);
