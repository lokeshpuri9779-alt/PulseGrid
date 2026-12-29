(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PulseGridGold = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function amount(value, label, allowZero = true) {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || (!allowZero && n === 0)) {
      throw new RangeError(label + (allowZero ? " must be non-negative" : " must be greater than zero"));
    }
    return n;
  }

  function calculateJewelleryPrice(input = {}) {
    const ratePerGram = amount(input.ratePerGram, "Gold rate per gram", false);
    const weightGrams = amount(input.weightGrams, "Gold weight", false);
    const makingRate = amount(input.makingRate ?? 0, "Making charge");
    const wastagePercent = amount(input.wastagePercent ?? 0, "Wastage percentage");
    const otherCharges = amount(input.otherCharges ?? 0, "Other charges");
    const discountPercent = amount(input.discountPercent ?? 0, "Discount percentage");
    const gstPercent = amount(input.gstPercent ?? 3, "GST percentage");
    const makingMode = input.makingMode ?? "percent";

    if (!["percent", "perGram"].includes(makingMode)) throw new RangeError("Choose percentage or per-gram making charges");
    if (wastagePercent > 100 || discountPercent > 100 || gstPercent > 100) {
      throw new RangeError("Wastage, discount and GST percentages must be 0–100");
    }

    const goldValue = ratePerGram * weightGrams;
    const wastageValue = goldValue * wastagePercent / 100;
    const makingCharges = makingMode === "percent" ? goldValue * makingRate / 100 : weightGrams * makingRate;
    const beforeDiscount = goldValue + wastageValue + makingCharges + otherCharges;
    const discount = beforeDiscount * discountPercent / 100;
    const taxableValue = beforeDiscount - discount;
    const gst = taxableValue * gstPercent / 100;
    const total = taxableValue + gst;

    return {
      ratePerGram, weightGrams, goldValue, wastagePercent, wastageValue,
      makingMode, makingRate, makingCharges, otherCharges, beforeDiscount,
      discountPercent, discount, taxableValue, gstPercent, gst, total
    };
  }

  return { calculateJewelleryPrice };
});
