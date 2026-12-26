// Run with: node --test tests/calculators.test.cjs
// Uses only Node's built-in test and VM modules; no dependencies or CI required.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

function runCalculator(relativePath, selectors, fixedToday) {
  let clickHandler;
  const elements = Object.fromEntries(
    Object.entries(selectors).map(([selector, value]) => [
      selector,
      typeof value === 'string' ? { value, textContent: '' } : value,
    ]),
  );
  const document = {
    querySelector(selector) {
      if (!elements[selector]) throw new Error(`Unexpected selector: ${selector}`);
      return elements[selector];
    },
  };
  const action = {
    addEventListener(event, handler) {
      assert.equal(event, 'click');
      clickHandler = handler;
    },
  };
  elements['[data-pg-action="pg-0"]'] = action;

  const NativeDate = Date;
  class FixedDate extends NativeDate {
    constructor(...args) {
      super(...(args.length ? args : [fixedToday]));
    }
  }

  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  vm.runInNewContext(source, { document, Date: FixedDate, Number, Math });
  return { elements, click: clickHandler };
}

test('BMI calculator reports a valid result and screening disclaimer', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-bmi-1.js', {
    '#w': '70',
    '#h': '175',
    '#result': { textContent: '' },
  });
  assert.match(elements['#result'].textContent, /BMI: 22\.9/);
  assert.match(elements['#result'].textContent, /Healthy range/);
  assert.match(elements['#result'].textContent, /not a diagnosis/);
});

test('BMI category boundaries are inclusive at 18.5, 25, and 30', () => {
  for (const [weight, expected] of [
    ['18.5', 'Healthy range'],
    ['25', 'Overweight'],
    ['30', 'Obesity range'],
  ]) {
    const { elements } = runCalculator('assets/page-scripts/tools-bmi-1.js', {
      '#w': weight,
      '#h': '100',
      '#result': { textContent: '' },
    });
    assert.match(elements['#result'].textContent, new RegExp(expected));
  }
});

test('BMI calculator rejects out-of-range values', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-bmi-1.js', {
    '#w': '0',
    '#h': '175',
    '#result': { textContent: '' },
  });
  assert.match(elements['#result'].textContent, /Enter a weight/);
});

test('age calculator clamps a leap-day birthday in a non-leap year', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '2000-02-29',
    '#result': { textContent: '' },
  }, '2025-03-01T12:00:00');
  assert.equal(elements['#result'].textContent, '25 years, 0 months, 1 day');
});

test('age calculator rejects a future birth date', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '2025-03-02',
    '#result': { textContent: '' },
  }, '2025-03-01T12:00:00');
  assert.match(elements['#result'].textContent, /between 1900 and today/);
});

test('BMI calculator recalculates when its page action is clicked', () => {
  const { elements, click } = runCalculator('assets/page-scripts/tools-bmi-1.js', {
    '#w': '70',
    '#h': '175',
    '#result': { textContent: '' },
  });
  assert.equal(typeof click, 'function');
  elements['#w'].value = '90';
  click();
  assert.match(elements['#result'].textContent, /BMI: 29\.4/);
  assert.match(elements['#result'].textContent, /Overweight/);
});


test('age calculator rejects impossible calendar dates', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '2025-02-30',
    '#result': { textContent: '' },
  }, '2025-03-01T12:00:00');
  assert.match(elements['#result'].textContent, /between 1900 and today/);
});

test('age calculator formats singular year and month units', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '2024-11-27',
    '#result': { textContent: '' },
  }, '2025-12-27T12:00:00');
  assert.equal(elements['#result'].textContent, '1 year, 1 month, 0 days');
});


test('BMI calculator rejects non-numeric and implausible height values', () => {
  for (const height of ['abc', '0', '301']) {
    const { elements } = runCalculator('assets/page-scripts/tools-bmi-1.js', {
      '#w': '70',
      '#h': height,
      '#result': { textContent: '' },
    });
    assert.match(elements['#result'].textContent, /Enter a weight/);
  }
});

test('BMI calculator rejects weight above its supported input range', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-bmi-1.js', {
    '#w': '501',
    '#h': '175',
    '#result': { textContent: '' },
  });
  assert.match(elements['#result'].textContent, /Enter a weight/);
});


test('age calculator returns zero on the date of birth', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '2025-03-01',
    '#result': { textContent: '' },
  }, '2025-03-01T12:00:00');
  assert.equal(elements['#result'].textContent, '0 years, 0 months, 0 days');
});

test('age calculator clamps a month-end birthday consistently', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '2000-01-31',
    '#result': { textContent: '' },
  }, '2025-02-28T12:00:00');
  assert.equal(elements['#result'].textContent, '25 years, 1 month, 0 days');
});

test('age calculator rejects malformed date input', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '01/03/2025',
    '#result': { textContent: '' },
  }, '2025-03-01T12:00:00');
  assert.equal(elements['#result'].textContent, 'Enter a valid date of birth.');
});

test('BMI calculator accepts supported minimum and maximum dimensions', () => {
  for (const [weight, height] of [['1', '30'], ['500', '300']]) {
    const { elements } = runCalculator('assets/page-scripts/tools-bmi-1.js', {
      '#w': weight,
      '#h': height,
      '#result': { textContent: '' },
    });
    assert.match(elements['#result'].textContent, /BMI:/);
  }
});


test('age calculator counts calendar days correctly across a daylight-saving transition', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '2025-03-08',
    '#result': { textContent: '' },
  }, '2025-03-10T12:00:00');
  assert.equal(elements['#result'].textContent, '0 years, 0 months, 2 days');
});

test('age calculator recalculates when its page action is clicked', () => {
  const { elements, click } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '2024-03-01',
    '#result': { textContent: '' },
  }, '2025-03-01T12:00:00');
  assert.equal(elements['#result'].textContent, '1 year, 0 months, 0 days');
  elements['#dob'].value = '2023-03-01';
  click();
  assert.equal(elements['#result'].textContent, '2 years, 0 months, 0 days');
});

test('BMI calculator rejects empty form fields', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-bmi-1.js', {
    '#w': '',
    '#h': '',
    '#result': { textContent: '' },
  });
  assert.match(elements['#result'].textContent, /Enter a weight/);
});


test('age calculator rejects dates before its documented minimum year', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '1899-12-31',
    '#result': { textContent: '' },
  }, '2025-03-01T12:00:00');
  assert.match(elements['#result'].textContent, /between 1900 and today/);
});

test('BMI calculator rejects non-finite numeric strings', () => {
  for (const weight of ['NaN', 'Infinity', '-Infinity']) {
    const { elements } = runCalculator('assets/page-scripts/tools-bmi-1.js', {
      '#w': weight,
      '#h': '175',
      '#result': { textContent: '' },
    });
    assert.match(elements['#result'].textContent, /Enter a weight/);
  }
});

test('age calculator handles a full calendar year with no residual days', () => {
  const { elements } = runCalculator('assets/page-scripts/tools-age-1.js', {
    '#dob': '2024-06-15',
    '#result': { textContent: '' },
  }, '2025-06-15T12:00:00');
  assert.equal(elements['#result'].textContent, '1 year, 0 months, 0 days');
});
