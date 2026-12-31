const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");

function loadCalculator(file, initial = {}) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1])
    .filter(script => script.trim() && !script.includes("application/ld+json"));
  const source = scripts.at(-1);
  assert.ok(source, `No inline calculator script found in ${file}`);

  const elements = new Map();
  const makeElement = id => ({
    id, value: initial[id] ?? "", textContent: "", innerHTML: "", children: [], firstChild: { textContent: "" },
    listeners: {},
    addEventListener(type, callback) { this.listeners[type] = callback; },
    append(child) { this.children.push(child); this.textContent += child.textContent ?? ""; },
    click() { this.listeners.click?.(); }
  });
  const document = {
    querySelector(selector) {
      const id = selector.startsWith("#") ? selector.slice(1) : selector;
      if (!elements.has(id)) elements.set(id, makeElement(id));
      return elements.get(id);
    },
    querySelectorAll(selector) {
      if (selector.includes("input") || selector.includes("select")) {
        return [...elements.values()].filter(el =>
          ["p","rate","months","amount","supply","mode","principal","years","monthly",
           "attended","held","target","start-date","end-date","price","discount","bill","tip","tax","people","break-minutes"].includes(el.id));
      }
      return [];
    },
    createElement(tag) { return makeElement(tag); }
  };
  vm.runInNewContext(source, { document, Number, Math, Date, Intl, console });
  return {
    get: id => document.querySelector("#" + id),
    calculate: () => document.querySelector("#calculate").click()
  };
}

test("EMI: standard reducing-balance loan matches the published example", () => {
  const app = loadCalculator("emi-calculator.html", { p: "500000", rate: "10", months: "60" });
  app.calculate();
  assert.match(app.get("result").textContent, /Monthly EMI: ₹10,623\.52\/);
  assert.match(app.get("result").textContent, /Total interest:/);
});

test("EMI: zero interest divides principal evenly", () => {
  const app = loadCalculator("emi-calculator.html", { p: "120000", rate: "0", months: "12" });
  app.calculate();
  assert.match(app.get("result").textContent, /Monthly EMI: ₹10,000\.00/);
  assert.match(app.get("result").textContent, /Total interest: ₹0\.00/);
});

test("EMI: rejects fractional months and negative rates", () => {
  const fractional = loadCalculator("emi-calculator.html", { p: "10000", rate: "9", months: "2.5" });
  fractional.calculate();
  assert.match(fractional.get("result").textContent, /whole-number months/);
  const negative = loadCalculator("emi-calculator.html", { p: "10000", rate: "-1", months: "12" });
  negative.calculate();
  assert.match(negative.get("result").textContent, /non-negative rate/);
});

test("GST: adds tax and splits intra-state GST equally", () => {
  const app = loadCalculator("gst-calculator.html", { amount: "1000", rate: "18", supply: "intra", mode: "add" });
  app.calculate();
  assert.match(app.get("result").textContent, /CGST: ₹90\.00/);
  assert.match(app.get("result").textContent, /SGST: ₹90\.00/);
  assert.match(app.get("result").textContent, /Invoice total: ₹1,180\.00/);
});

test("GST: removes tax from inclusive total and calculates IGST", () => {
  const app = loadCalculator("gst-calculator.html", { amount: "1180", rate: "18", supply: "inter", mode: "remove" });
  app.calculate();
  assert.match(app.get("result").textContent, /Taxable value: ₹1,000\.00/);
  assert.match(app.get("result").textContent, /IGST: ₹180\.00/);
});

test("GST: accepts zero rate and rejects rates above 100 percent", () => {
  const zero = loadCalculator("gst-calculator.html", { amount: "250", rate: "0", supply: "inter", mode: "add" });
  zero.calculate();
  assert.match(zero.get("result").textContent, /IGST: ₹0\.00/);
  const invalid = loadCalculator("gst-calculator.html", { amount: "250", rate: "100.01", supply: "inter", mode: "add" });
  invalid.calculate();
  assert.match(invalid.get("result").textContent, /rate from 0% to 100%/);
});

test("compound interest: monthly contributions compound at month-end", () => {
  const app = loadCalculator("compound-interest-calculator.html", { principal: "10000", rate: "12", years: "1", monthly: "1000" });
  app.calculate();
  assert.match(app.get("result").textContent, /Estimated future value: ₹23,950\.75/);
  assert.match(app.get("result").textContent, /Contributions: ₹22,000\.00/);
});

test("compound interest: zero rate returns contributions without growth", () => {
  const app = loadCalculator("compound-interest-calculator.html", { principal: "10000", rate: "0", years: "1", monthly: "500" });
  app.calculate();
  assert.match(app.get("result").textContent, /Estimated future value: ₹16,000\.00/);
  assert.match(app.get("result").textContent, /Illustrative growth: ₹0\.00/);
});

test("compound interest: rejects a duration over 100 years", () => {
  const app = loadCalculator("compound-interest-calculator.html", { principal: "1000", rate: "5", years: "101", monthly: "0" });
  app.calculate();
  assert.match(app.get("result").textContent, /up to 100 years/);
});

test("attendance: calculates classes needed to reach target", () => {
  const app = loadCalculator("attendance-calculator.html", { attended: "60", held: "100", target: "75" });
  app.calculate();
  assert.match(app.get("result").textContent, /Current attendance: 60\.00%/);
  assert.match(app.get("result").textContent, /Attend 60 classes consecutively/);
});

test("attendance: calculates maximum consecutive absences while at target", () => {
  const app = loadCalculator("attendance-calculator.html", { attended: "80", held: "100", target: "75" });
  app.calculate();
  assert.match(app.get("result").textContent, /miss up to 6 classes in a row/);
});

test("attendance: rejects impossible 100 percent recovery after a missed class", () => {
  const app = loadCalculator("attendance-calculator.html", { attended: "9", held: "10", target: "100" });
  app.calculate();
  assert.match(app.get("result").textContent, /100% target cannot be reached/);
});

test("date difference: leap-day interval and weekday count are correct", () => {
  const app = loadCalculator("date-difference-calculator.html", { "start-date": "2024-02-28", "end-date": "2024-03-01" });
  app.calculate();
  assert.match(app.get("result").textContent, /2 days/);
  assert.match(app.get("stats").innerHTML, /Total days/);
  assert.match(app.get("stats").innerHTML, /Business days/);
  assert.match(app.get("stats").innerHTML, /<strong>2<\/strong>/);
});

test("date difference: rejects an end date before the start date", () => {
  const app = loadCalculator("date-difference-calculator.html", { "start-date": "2025-04-10", "end-date": "2025-04-09" });
  app.calculate();
  assert.equal(app.get("result").textContent, "End date must be on or after the start date.");
});

test("date difference: rejects impossible calendar dates", () => {
  const app = loadCalculator("date-difference-calculator.html", { "start-date": "2025-02-29", "end-date": "2025-03-01" });
  app.calculate();
  assert.equal(app.get("result").textContent, "Enter two valid calendar dates.");
});


test("discount: calculates savings and sale price", () => {
  const app = loadCalculator("discount-calculator.html", { mode: "sale", price: "2500", discount: "20" });
  app.calculate();
  assert.match(app.get("result").textContent, /You save: ₹500\.00/);
  assert.match(app.get("result").textContent, /Sale price: ₹2,000\.00/);
});

test("discount: rejects reversing a 100 percent discount", () => {
  const app = loadCalculator("discount-calculator.html", { mode: "reverse", price: "0", discount: "100" });
  app.calculate();
  assert.match(app.get("result").textContent, /cannot be reversed/);
});

test("tip splitter: calculates tax, tip and equal shares after tax", () => {
  const app = loadCalculator("tip-splitter.html", { bill: "1000", tip: "10", tax: "5", people: "2", "tip-basis": "after-tax" });
  app.calculate();
  assert.match(app.get("result").textContent, /Tax: ₹50\.00/);
  assert.match(app.get("result").textContent, /Tip: ₹105\.00/);
  assert.match(app.get("result").textContent, /Each person: ₹577\.50/);
});

test("average: computes mean, median, mode and range", () => {
  const app = loadCalculator("average-calculator.html", { values: "1, 2, 2, 5" });
  app.calculate();
  assert.match(app.get("result").textContent, /Mean: 2\.5/);
  assert.match(app.get("stats").innerHTML, /Median/);
  assert.match(app.get("stats").innerHTML, /Mode/);
  assert.match(app.get("stats").innerHTML, /Range/);
});

test("average: rejects non-numeric tokens", () => {
  const app = loadCalculator("average-calculator.html", { values: "2, three, 4" });
  app.calculate();
  assert.match(app.get("result").textContent, /Use valid finite numbers/);
});

test("time duration: handles overnight shifts and deducts breaks", () => {
  const app = loadCalculator("time-duration-calculator.html", { "start-time": "22:00", "end-time": "06:30", "break-minutes": "30" });
  app.calculate();
  assert.match(app.get("result").textContent, /Elapsed: 8h 30m/);
  assert.match(app.get("result").textContent, /Net duration: 8h 00m/);
  assert.match(app.get("result").textContent, /Decimal hours: 8\.00/);
});

test("time duration: rejects a break longer than elapsed time", () => {
  const app = loadCalculator("time-duration-calculator.html", { "start-time": "09:00", "end-time": "10:00", "break-minutes": "61" });
  app.calculate();
  assert.match(app.get("result").textContent, /Break time cannot exceed/);
});
