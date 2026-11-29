const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
let loadPyodide;

const sampleHash = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
let lastReply;
let postedRequests = 0;
let activeWorker;
const downloads = [];
const blobs = new Map();
const pythonContext = vm.createContext({
  console, Uint8Array, URL,
  importScripts: () => { throw new TypeError("importScripts is unavailable in module workers"); },
  loadPyodide: (options) => {
    assert.equal(options.indexURL, "https://example.test/ParadigmaLAB/vendor/pyodide/");
    return loadPyodide({ indexURL: path.resolve("vendor/pyodide") + path.sep });
  },
  fetch: async (url) => {
    assert.equal(url, "fileguard.py");
    return { ok: true, text: async () => fs.readFileSync("fileguard.py", "utf8") };
  },
  self: { location: { href: "https://example.test/ParadigmaLAB/fileguard-worker.js?v=module-runtime-2" }, postMessage: (reply) => { lastReply = reply; } },
});
const loaderModule = new vm.SyntheticModule(["loadPyodide"], function() {
  this.setExport("loadPyodide", pythonContext.loadPyodide);
}, { context: pythonContext });
vm.runInContext(fs.readFileSync("fileguard-worker.js", "utf8"), pythonContext, {
  importModuleDynamically: (specifier) => {
    assert.equal(specifier, "./vendor/pyodide/pyodide.mjs");
    return loaderModule;
  },
});

async function checkWorkerEnvironments() {
  function makeContext(moduleWorker) {
    class WorkerGlobalScope {}
    return vm.createContext({
      console, URL, WebAssembly, WorkerGlobalScope,
      self: new WorkerGlobalScope(),
      navigator: { userAgent: "Chrome" },
      importScripts: () => {
        if (moduleWorker) throw new TypeError("importScripts is unavailable in module workers");
      },
    });
  }
  // Execute the actual browser environment detection that Node-only tests missed.
  const legacyLoader = fs.readFileSync("vendor/pyodide/pyodide.js", "utf8");
  assert.throws(() => vm.runInContext(legacyLoader, makeContext(false)),
    /Classic web workers are not supported/);
  const esmLoader = new vm.SourceTextModule(fs.readFileSync("vendor/pyodide/pyodide.mjs", "utf8"), {
    context: makeContext(true),
    identifier: "https://example.test/ParadigmaLAB/vendor/pyodide/pyodide.mjs",
  });
  await esmLoader.link(() => { throw new Error("Unexpected static dependency"); });
  await esmLoader.evaluate();
  assert.equal(typeof esmLoader.namespace.loadPyodide, "function");
  console.log("PASS: actual Pyodide browser detection rejects a classic worker and accepts the ES module worker environment");
}

async function request(type, payload = {}) {
  await pythonContext.self.onmessage({ data: { id: ++postedRequests, type, ...payload } });
  return lastReply;
}

class Element {
  constructor() {
    this.value = "";
    this.textContent = "";
    this.files = [];
    this.hidden = false;
    this.listeners = {};
    this.attributes = {};
    this.classes = new Set();
    this.classList = {
      add: (name) => this.classes.add(name),
      toggle: (name, enabled) => enabled ? this.classes.add(name) : this.classes.delete(name),
    };
  }
  set className(value) { this.classes = new Set(value.split(" ")); }
  addEventListener(name, handler) { this.listeners[name] = handler; }
  setAttribute(name, value) { this.attributes[name] = value; }
  removeAttribute(name) { delete this.attributes[name]; }
  focus() { this.focused = true; }
  select() { this.selected = true; }
}

async function main() {
  await checkWorkerEnvironments();
  ({ loadPyodide } = await import("../vendor/pyodide/pyodide.mjs"));
  await loaderModule.link(() => { throw new Error("Unexpected dependency"); });
  await loaderModule.evaluate();
  assert.equal((await request("initialize")).result, "ready");
  for (const content of [Buffer.from("abc"), Buffer.alloc(0), Buffer.from(Array.from({ length: 256 }, (_, i) => i))]) {
    const buffer = Uint8Array.from(content).buffer;
    assert.equal((await request("hash", { content: buffer })).result,
      crypto.createHash("sha256").update(content).digest("hex"));
  }
  assert.equal((await request("compare", { actualHash: sampleHash, expectedHash: " " + sampleHash.toUpperCase() + "\n" })).result, true);
  assert.equal((await request("compare", { actualHash: sampleHash, expectedHash: "0".repeat(64) })).result, false);
  assert.match((await request("compare", { actualHash: sampleHash, expectedHash: "invalid" })).error, /valid SHA-256/);
  const report = await request("report", { report: { file_name: "sample.txt", file_size: 3,
    file_hash: sampleHash, checked_at: "2026-11-29T03:00:00Z" } });
  assert.match(report.result, /Comparison: Not compared/);
  assert.match(report.result, /File: sample.txt/);
  console.log("PASS: production worker uses real Pyodide for known, empty and binary hashes; match, mismatch and invalid reference");

  const html = fs.readFileSync("index.html", "utf8");
  const elements = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map((match) => ["#" + match[1], new Element()]));
  const uiContext = vm.createContext({
    console, setTimeout, clearTimeout, Blob,
    URL: {
      createObjectURL: (blob) => { const url = "blob:test/" + blobs.size; blobs.set(url, blob); return url; },
      revokeObjectURL: (url) => blobs.delete(url),
    },
    location: { protocol: "http:" },
    navigator: { clipboard: { writeText: async () => { throw new Error("Clipboard denied"); } } },
    document: {
      querySelector: (id) => { assert.ok(elements[id], id); return elements[id]; },
      body: { appendChild() {} },
      createElement: (tag) => {
        assert.equal(tag, "a");
        return { click() { downloads.push({ name: this.download, blob: blobs.get(this.href) }); }, remove() {} };
      },
    },
    Worker: class {
      constructor(url, options) {
        assert.equal(url, "fileguard-worker.js?v=module-runtime-2");
        assert.equal(options.type, "module");
        activeWorker = this;
      }
      async postMessage(data) {
        await pythonContext.self.onmessage({ data });
        this.onmessage({ data: lastReply });
      }
      terminate() {}
    },
  });
  vm.runInContext(fs.readFileSync("fileguard.js", "utf8"), uiContext);
  const el = (id) => elements["#" + id];
  const select = (file) => { el("file-input").files = file ? [file] : []; el("file-input").listeners.change(); };
  const selectSecond = (file) => { el("second-file-input").files = file ? [file] : []; el("second-file-input").listeners.change(); };
  const setMode = (value) => { el("comparison-mode").value = value; el("comparison-mode").listeners.change(); };
  const downloadReport = async () => {
    await el("download-button").listeners.click();
    assert.match(downloads.at(-1).name, /^fileguard-report-.*\.txt$/);
    return downloads.at(-1).blob.text();
  };
  const submit = () => el("fileguard-form").listeners.submit({ preventDefault() {} });
  const sample = { name: "sample.txt", size: 3, arrayBuffer: async () => Uint8Array.from([97, 98, 99]).buffer };

  assert.equal(el("calculate-button").disabled, true);
  await submit();
  assert.match(el("app-message").textContent, /Select a file/);
  select(sample);
  await submit();
  assert.equal(el("hash-output").value, sampleHash);
  assert.equal(el("hash-result").hidden, false);
  assert.equal(el("compare-button").disabled, false);
  assert.match(await downloadReport(), /Comparison: Not compared/);
  el("expected-hash").value = sampleHash.toUpperCase();
  await el("compare-button").listeners.click();
  assert.ok(el("comparison-result").classes.has("is-match"));
  assert.match(await downloadReport(), /Comparison mode: Reference hash/);
  assert.match(await downloadReport(), /Comparison: Match/);
  el("expected-hash").value = "0".repeat(64);
  el("expected-hash").listeners.input();
  assert.equal(el("comparison-result").textContent, "");
  await el("compare-button").listeners.click();
  assert.ok(el("comparison-result").classes.has("is-mismatch"));
  el("expected-hash").value = "invalid";
  await el("compare-button").listeners.click();
  assert.equal(el("expected-hash").attributes["aria-invalid"], "true");
  const unComparedReport = await downloadReport();
  assert.match(unComparedReport, /Comparison: Not compared/);
  assert.doesNotMatch(unComparedReport, /Reference SHA-256/);
  await el("copy-button").listeners.click();
  assert.equal(el("hash-output").selected, true);
  assert.match(el("app-message").textContent, /copy it manually/);
  select(null);
  assert.equal(el("hash-result").hidden, true);
  assert.equal(el("copy-button").disabled, true);
  assert.equal(el("hash-output").value, "");
  select({ name: "big.bin", size: 25 * 1024 * 1024 + 1 });
  await submit();
  assert.match(el("app-message").textContent, /25 MiB/);
  select({ ...sample, arrayBuffer: async () => { throw new Error("Read failed"); } });
  await submit();
  assert.match(el("app-message").textContent, /Could not read the file/);
  assert.equal(el("calculate-button").disabled, false);
  select({ ...sample, arrayBuffer: async () => { select({ ...sample, name: "new.txt" }); return new ArrayBuffer(0); } });
  await submit();
  assert.equal(el("hash-result").hidden, true);
  assert.equal(el("hash-output").value, "");
  select(sample);
  await submit();
  assert.equal(el("hash-output").value, sampleHash);
  setMode("files");
  assert.equal(el("reference-fields").hidden, true);
  select(sample);
  selectSecond({ ...sample, name: "different-name.txt" });
  assert.equal(el("compare-button").disabled, false);
  await el("compare-button").listeners.click();
  assert.equal(el("hash-output").value, sampleHash);
  assert.equal(el("second-hash-output").value, sampleHash);
  assert.equal(el("second-hash-result").hidden, false);
  assert.ok(el("comparison-result").classes.has("is-match"));
  const twoFileReport = await downloadReport();
  assert.match(twoFileReport, /Comparison mode: Two files/);
  assert.match(twoFileReport, /Comparison file: different-name.txt/);
  assert.match(twoFileReport, /Comparison file size: 3 bytes/);
  assert.match(twoFileReport, /Comparison: Match/);
  assert.match(twoFileReport, /Checked at \(UTC\): \d{4}-\d{2}-\d{2}T/);
  assert.match(twoFileReport, /Compared at \(UTC\): \d{4}-\d{2}-\d{2}T/);
  selectSecond({ ...sample, arrayBuffer: async () => Uint8Array.from([97, 98, 100]).buffer });
  assert.equal(el("second-hash-output").value, "");
  assert.match(await downloadReport(), /Comparison: Not compared/);
  await el("compare-button").listeners.click();
  assert.ok(el("comparison-result").classes.has("is-mismatch"));
  assert.match(await downloadReport(), /Comparison: Mismatch/);
  selectSecond({ name: "large.bin", size: 25 * 1024 * 1024 + 1 });
  await el("compare-button").listeners.click();
  assert.match(el("app-message").textContent, /25 MiB/);
  assert.match(await downloadReport(), /Comparison: Not compared/);
  selectSecond({ ...sample, arrayBuffer: async () => { throw new Error("Read error"); } });
  await el("compare-button").listeners.click();
  assert.match(el("app-message").textContent, /Could not read the file/);
  assert.match(await downloadReport(), /Comparison: Not compared/);
  selectSecond({ ...sample, arrayBuffer: async () => {
    selectSecond({ ...sample, name: "replacement.txt" });
    return Uint8Array.from([97, 98, 99]).buffer;
  } });
  await el("compare-button").listeners.click();
  assert.equal(el("comparison-result").textContent, "");
  assert.equal(el("second-hash-result").hidden, true);
  assert.match(await downloadReport(), /Comparison: Not compared/);
  const empty = { name: "empty.bin", size: 0, arrayBuffer: async () => new ArrayBuffer(0) };
  select(empty);
  selectSecond({ ...empty, name: "empty-copy.bin" });
  await el("compare-button").listeners.click();
  assert.ok(el("comparison-result").classes.has("is-match"));
  assert.match(await downloadReport(), /Size: 0 bytes/);
  const originalPostMessage = activeWorker.postMessage;
  activeWorker.postMessage = function(data) {
    if (data.type === "report") select(sample);
    return originalPostMessage.call(this, data);
  };
  const downloadCount = downloads.length;
  await el("download-button").listeners.click();
  assert.equal(downloads.length, downloadCount);
  assert.equal(el("download-button").disabled, true);
  activeWorker.postMessage = originalPostMessage;
  setMode("reference");
  await submit();
  activeWorker.postMessage = () => { queueMicrotask(() => activeWorker.onerror()); };
  el("expected-hash").value = sampleHash;
  await el("compare-button").listeners.click();
  assert.match(el("app-message").textContent, /Check your connection/);
  assert.equal(el("calculate-button").disabled, false);
  console.log("PASS: UI handlers with real Python: original flows, two-file matches/mismatches, empty files, Python-generated report blobs, errors and stale comparison/report invalidation");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
