// PDF.js worker bootstrap. The worker runs in a separate global from index.html,
// so it needs its own runtime compatibility polyfills.
import "./math-sum-precise";
if (typeof (Map.prototype as any).getOrInsertComputed !== "function") {
  Object.defineProperty(Map.prototype, "getOrInsertComputed", {
    configurable: true,
    writable: true,
    value: function (key: unknown, callback: (key: unknown) => unknown) {
      if (this.has(key)) return this.get(key);
      const value = callback(key);
      this.set(key, value);
      return value;
    }
  });
}

// @ts-ignore PDF.js worker entrypoint is executable JavaScript without a TS declaration.
await import("pdfjs-dist/build/pdf.worker.min.mjs");
