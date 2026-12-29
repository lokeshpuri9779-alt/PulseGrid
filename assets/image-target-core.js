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
      const maxBlob = await encode(maxQuality, scale);
      attempts++;
      if (!maxBlob || !Number.isFinite(maxBlob.size)) throw new Error("Image encoder returned an invalid result");
      let best = maxBlob.size <= targetBytes ? { blob: maxBlob, quality: maxQuality, scale } : null;
      if (!smallest || maxBlob.size < smallest.blob.size) smallest = { blob: maxBlob, quality: maxQuality, scale };

      if (!best) {
        const minBlob = await encode(minQuality, scale);
        attempts++;
        if (!minBlob || !Number.isFinite(minBlob.size)) throw new Error("Image encoder returned an invalid result");
        if (!smallest || minBlob.size < smallest.blob.size) smallest = { blob: minBlob, quality: minQuality, scale };
        if (minBlob.size <= targetBytes) {
          best = { blob: minBlob, quality: minQuality, scale };
          let low = minQuality;
          let high = maxQuality;
          for (let step = 0; step < qualitySteps; step++) {
            const quality = (low + high) / 2;
            const blob = await encode(quality, scale);
            attempts++;
            if (!blob || !Number.isFinite(blob.size)) throw new Error("Image encoder returned an invalid result");
            if (blob.size <= targetBytes) {
              best = { blob, quality, scale };
              low = quality;
            } else {
              high = quality;
            }
            if (Math.abs(high - low) < 0.005) break;
          }
        }
      }

      if (best) return { ...best, withinTarget: true, targetBytes, attempts };
      scale *= scaleFactor;
    }

    return { ...smallest, withinTarget: false, targetBytes, attempts };
  }

  return { findUnderTarget };
});
