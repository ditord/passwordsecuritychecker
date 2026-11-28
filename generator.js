// Random password generator.
// Uses crypto.getRandomValues (not Math.random) with rejection sampling, so every
// character is uniformly random. Nothing leaves the browser. Language from <html lang>.

const lang = document.documentElement.lang === "hy" ? "hy" : "en";

const MSG = {
  en: {
    badLength: "Enter a length between 8 and 128.",
    noTypes: "Select at least one character type.",
    copied: "Copied",
    copy: "Copy",
    strength: ["Very weak", "Weak", "Medium", "Strong", "Very strong"],
    strengthLabel: "Strength: ",
  },
  hy: {
    badLength: "Մուտքագրեք 8-ից 128 երկարություն։",
    noTypes: "Ընտրեք նշանների առնվազն մեկ տիպ։",
    copied: "Պատճենված է",
    copy: "Պատճենել",
    strength: ["Շատ թույլ", "Թույլ", "Միջին", "Ուժեղ", "Շատ ուժեղ"],
    strengthLabel: "Ամրությունը՝ ",
  },
}[lang];

const SETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
};

// Uniform random integer in [0, max) without modulo bias.
function randomInt(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

function generate(length, sets) {
  const pool = sets.join("");
  // One character from each selected set, so every chosen type is present...
  const chars = sets.map((s) => s[randomInt(s.length)]);
  // ...the rest from the whole pool...
  while (chars.length < length) chars.push(pool[randomInt(pool.length)]);
  // ...then a Fisher-Yates shuffle so the guaranteed ones aren't always first.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

const form = document.getElementById("password-form"),
      lengthInput = document.getElementById("password-length"),
      lengthValue = document.getElementById("length-value"),
      display = document.getElementById("password-display"),
      meter = document.querySelector(".meter"),
      strength = document.getElementById("password-strength"),
      error = document.getElementById("form-error"),
      copyButton = document.getElementById("copy-password");

// Label colours match the checker page (darker shades of the meter colours).
const STRENGTH_COLORS = ["#ce2c31", "#cc4e00", "#946800", "#218358", "#18794e"];

let copyTimer;

function refresh() {
  error.textContent = "";
  lengthValue.textContent = lengthInput.value;
  clearTimeout(copyTimer);
  copyButton.textContent = MSG.copy;

  const length = parseInt(lengthInput.value, 10);
  if (isNaN(length) || length < 8 || length > 128) {
    error.textContent = MSG.badLength;
    return;
  }

  const sets = [
    ["include-uppercase", SETS.upper],
    ["include-lowercase", SETS.lower],
    ["include-digits", SETS.digits],
    ["include-symbols", SETS.symbols],
  ]
    .filter(([id]) => document.getElementById(id).checked)
    .map(([, set]) => set);

  if (sets.length === 0) {
    error.textContent = MSG.noTypes;
    display.textContent = "";
    meter.removeAttribute("data-score");
    strength.textContent = "";
    copyButton.disabled = true;
    return;
  }

  const password = generate(length, sets);
  display.textContent = password;
  copyButton.disabled = false;

  // Same estimator as the checker page.
  const score = zxcvbn(password).score;
  meter.dataset.score = score;
  strength.textContent = MSG.strengthLabel + MSG.strength[score];
  strength.style.color = STRENGTH_COLORS[score];
}

// A new password appears on load and whenever an option changes,
// so there is nothing to click before the first result.
form.addEventListener("submit", (event) => {
  event.preventDefault();
  refresh();
});
lengthInput.addEventListener("input", refresh);
form.querySelectorAll('input[type="checkbox"]').forEach((box) => box.addEventListener("change", refresh));
refresh();

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(display.textContent);
    copyButton.textContent = MSG.copied;
    copyTimer = setTimeout(() => (copyButton.textContent = MSG.copy), 1500);
  } catch {
    // Clipboard API unavailable (e.g. plain http): select the text for manual copy.
    const range = document.createRange();
    range.selectNodeContents(display);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
});
