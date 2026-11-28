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
      display = document.getElementById("password-display"),
      strength = document.getElementById("password-strength"),
      error = document.getElementById("form-error"),
      copyButton = document.getElementById("copy-password");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  error.textContent = "";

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
    return;
  }

  const password = generate(length, sets);
  display.textContent = password;
  copyButton.textContent = MSG.copy;
  copyButton.style.display = "inline-block";

  // Same estimator as the checker page.
  strength.textContent = MSG.strengthLabel + MSG.strength[zxcvbn(password).score];
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(display.textContent);
    copyButton.textContent = MSG.copied;
  } catch {
    // Clipboard API unavailable (e.g. plain http): select the text for manual copy.
    const range = document.createRange();
    range.selectNodeContents(display);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
});
