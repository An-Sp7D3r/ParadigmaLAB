/* Python runs in a worker to keep the page responsive during hashing. */
const PYODIDE_BASE_URL = new URL("./vendor/pyodide/", self.location.href).href;
let runtime;

async function initializePython() {
  let loadPyodide;
  try {
    ({ loadPyodide } = await import("./vendor/pyodide/pyodide.mjs"));
  } catch (error) {
    throw new Error(`Could not load the Python module: ${error.message}`);
  }
  const python = await loadPyodide({ indexURL: PYODIDE_BASE_URL });
  const response = await fetch("fileguard.py");
  if (!response.ok) throw new Error("Could not load fileguard.py.");
  python.FS.writeFile("fileguard.py", await response.text());
  python.runPython("import json\nfrom fileguard import calculate_hash, compare_hashes, create_report");
  return python;
}

self.onmessage = async ({ data }) => {
  const { id, type } = data;
  try {
    runtime ??= initializePython();
    const python = await runtime;
    let result;
    if (type === "initialize") {
      result = "ready";
    } else if (type === "hash") {
      const content = python.toPy(new Uint8Array(data.content));
      try {
        python.globals.set("file_content", content);
        result = python.runPython("calculate_hash(bytes(file_content))");
      } finally {
        python.globals.delete("file_content");
        content.destroy();
      }
    } else if (type === "compare") {
      python.globals.set("actual_hash", data.actualHash);
      python.globals.set("expected_hash", data.expectedHash);
      try {
        result = python.runPython("compare_hashes(actual_hash, expected_hash)");
      } finally {
        python.globals.delete("actual_hash");
        python.globals.delete("expected_hash");
      }
    } else if (type === "report") {
      python.globals.set("report_data", JSON.stringify(data.report));
      try {
        result = python.runPython("create_report(**json.loads(report_data))");
      } finally {
        python.globals.delete("report_data");
      }
    } else {
      throw new Error("Unknown FileGuard request.");
    }
    self.postMessage({ id, result });
  } catch (error) {
    if (type === "initialize") runtime = undefined;
    self.postMessage({ id, error: error.message });
  }
};
