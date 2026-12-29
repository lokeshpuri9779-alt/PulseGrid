(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PulseGridImageTarget = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  async function findUnderTarget(encode, targetBytes, options = {}) {
    if (typeof encode !== "function") throw new TypeError("encode must be a function");
    if (!Number.isFinite(targetBytes) || targetBytes < 1) throw new RangeError("targetBytes must be positive");
    const minQuality = options.minQuality ?? 0.35;
    const maxQuality = options.maxQuality ?? 0.95;
    const qualitySteps = options.qualitySteps ?? 9;
    const maxScaleSteps = options.maxScaleSteps ?? 8;
    const scaleFactor = options.scaleFactor ?? 0.85;
    if (!(minQuality > 0 && minQuality <= maxQuality && maxQuality <= 1)) throw new RangeError("Invalid quality range");
    if (!Number.isInteger(qualitySteps) || qualitySteps < 1 || !Number.isInteger(maxScaleSteps) || maxScaleSteps < 0) throw new RangeError("Invalid search limits");
    if (!(scaleFactor > 0 && scaleFactor < 1)) throw new RangeError("scaleFactor must be between zero and one");

    let scale = 1;
    let attempts = 0;
    let smallest = null;

    for (let scaleStep = 0; scaleStep <= maxScaleSteps; scaleStep++) {
      let low = minQuality;
      let high = maxQuality;
      let bestAtScale = null;

      for (let step = 0; step < qualitySteps; step++) {
        const quality = step === 0 ? maxQuality : (low + high) / 2;
        const blob = await encode(quality, scale);
        attempts++;
        if (!blob || !Number.isFinite(blob.size)) throw new Error("Image encoder returned an invalid result");
        const candidate = { blob, quality, scale, attempts };
        if (!smallest || blob.size < smallest.blob.size) smallest = candidate;

        if (blob.size <= targetBytes) {
          bestAtScale = candidate;
          low = quality;
        } else {
          high = quality;
        }
        if (Math.abs(high - low) < 0.005) break;
      }

      if (bestAtScale) {
        return { ...bestAtScale, withinTarget: true, targetBytes, attempts };
      }
      scale *= scaleFactor;
    }

    return { ...smallest, withinTarget: false, targetBytes, attempts };
  }

  return { findUnderTarget };
});
