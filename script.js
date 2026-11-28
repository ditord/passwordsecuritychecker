// Password strength checker.
// Strength is estimated by zxcvbn (vendor/zxcvbn/zxcvbn.js), which runs entirely in the
// browser: the password is never sent anywhere. The page language comes from <html lang>.

const input = document.querySelector("input"),
      showHide = document.querySelector(".show_hide"),
      indicator = document.querySelector(".indicator"),
      iconText = document.querySelector(".icon-text"),
      text = document.querySelector(".text"),
      crackTime = document.querySelector(".crack-time"),
      feedbackList = document.querySelector(".feedback");

const lang = document.documentElement.lang === "hy" ? "hy" : "en";

// One entry per zxcvbn score (0-4).
const LEVELS = [
  { color: "#FF4433", en: "Very weak password", hy: "Գաղտնաբառը շատ թույլ է" },
  { color: "#FF6333", en: "Weak password", hy: "Գաղտնաբառը թույլ է" },
  { color: "#cc8500", en: "Medium strength password", hy: "Միջին ամրության գաղտնաբառ է" },
  { color: "#22C32A", en: "Strong password", hy: "Գաղտնաբառն ուժեղ է" },
  { color: "#138A1A", en: "Very strong password", hy: "Գաղտնաբառը շատ ուժեղ է" },
];

const NEUTRAL = "#A6A6A6";

const UI = {
  en: { crackLabel: "Estimated time to crack: " },
  hy: { crackLabel: "Կոտրելու մոտավոր ժամանակը՝ " },
};

// Armenian translations of zxcvbn's feedback strings (English is zxcvbn's own text).
const FEEDBACK_HY = {
  "A word by itself is easy to guess": "Միայնակ բառը հեշտ է գուշակել",
  "Add another word or two. Uncommon words are better.": "Ավելացրեք ևս մեկ-երկու բառ։ Հազվադեպ բառերն ավելի լավ են։",
  "All-uppercase is almost as easy to guess as all-lowercase": "Ամբողջությամբ մեծատառերով գրվածը գրեթե նույնքան հեշտ է գուշակել, որքան փոքրատառերով գրվածը",
  "Avoid dates and years that are associated with you": "Խուսափեք Ձեզ հետ կապված ամսաթվերից և տարեթվերից",
  "Avoid recent years": "Խուսափեք վերջին տարիների տարեթվերից",
  "Avoid repeated words and characters": "Խուսափեք կրկնվող բառերից և նշաններից",
  "Avoid sequences": "Խուսափեք հաջորդականություններից",
  "Avoid years that are associated with you": "Խուսափեք Ձեզ հետ կապված տարեթվերից",
  "Capitalization doesn't help very much": "Մեծատառով սկսելը շատ չի օգնում",
  "Common names and surnames are easy to guess": "Տարածված անուններն ու ազգանունները հեշտ է գուշակել",
  "Dates are often easy to guess": "Ամսաթվերը հաճախ հեշտ է գուշակել",
  "Names and surnames by themselves are easy to guess": "Միայն անունը կամ ազգանունը հեշտ է գուշակել",
  "No need for symbols, digits, or uppercase letters": "Նշանների, թվերի կամ մեծատառերի կարիք չկա",
  "Predictable substitutions like '@' instead of 'a' don't help very much": "Կանխատեսելի փոխարինումները, օրինակ՝ «@»՝ «a»-ի փոխարեն, շատ չեն օգնում",
  "Recent years are easy to guess": "Վերջին տարիների տարեթվերը հեշտ է գուշակել",
  'Repeats like "aaa" are easy to guess': "«aaa»-ի նման կրկնությունները հեշտ է գուշակել",
  'Repeats like "abcabcabc" are only slightly harder to guess than "abc"': "«abcabcabc»-ի նման կրկնությունները միայն մի փոքր ավելի դժվար է գուշակել, քան «abc»-ն",
  "Reversed words aren't much harder to guess": "Հակառակ գրված բառերը շատ ավելի դժվար չէ գուշակել",
  "Sequences like abc or 6543 are easy to guess": "abc կամ 6543 տիպի հաջորդականությունները հեշտ է գուշակել",
  "Short keyboard patterns are easy to guess": "Ստեղնաշարի կարճ նախշերը հեշտ է գուշակել",
  "Straight rows of keys are easy to guess": "Ստեղների ուղիղ շարքերը հեշտ է գուշակել",
  "This is a top-10 common password": "Սա ամենատարածված 10 գաղտնաբառերից է",
  "This is a top-100 common password": "Սա ամենատարածված 100 գաղտնաբառերից է",
  "This is a very common password": "Սա շատ տարածված գաղտնաբառ է",
  "This is similar to a commonly used password": "Սա նման է հաճախ օգտագործվող գաղտնաբառի",
  "Use a few words, avoid common phrases": "Օգտագործեք մի քանի բառ, խուսափեք տարածված արտահայտություններից",
  "Use a longer keyboard pattern with more turns": "Օգտագործեք ստեղնաշարի ավելի երկար նախշ՝ ավելի շատ շրջադարձերով",
};

// Site-specific words an attacker would try first.
const SITE_WORDS = ["cyberhub", "cyberhubam", "password", "gaghtnabar", "armenia", "hayastan", "yerevan"];

const translate = (s) => (lang === "hy" && FEEDBACK_HY[s]) || s;

// zxcvbn's own time display is English-only, so format the seconds per language.
function formatDuration(seconds) {
  const units = [
    [60, "second", "վայրկյան"],
    [60, "minute", "րոպե"],
    [24, "hour", "ժամ"],
    [30.44, "day", "օր"],
    [12, "month", "ամիս"],
    [100, "year", "տարի"],
  ];
  if (seconds < 1) return lang === "hy" ? "1 վայրկյանից պակաս" : "less than a second";
  let value = seconds;
  for (const [size, en, hy] of units) {
    if (value < size) {
      const n = Math.round(value);
      return lang === "hy" ? `${n} ${hy}` : `${n} ${en}${n === 1 ? "" : "s"}`;
    }
    value /= size;
  }
  return lang === "hy" ? "դարեր" : "centuries";
}

function setColor(color) {
  input.style.borderColor = color;
  showHide.style.color = color;
  iconText.style.color = color;
}

// Show & hide password
showHide.addEventListener("click", () => {
  if (input.type === "password") {
    input.type = "text";
    showHide.classList.replace("fa-eye-slash", "fa-eye");
  } else {
    input.type = "password";
    showHide.classList.replace("fa-eye", "fa-eye-slash");
  }
});

// "input" also fires on paste, drag-and-drop and autofill, unlike "keyup".
input.addEventListener("input", () => {
  const val = input.value;

  if (val === "") {
    indicator.classList.remove("active");
    setColor(NEUTRAL);
    return;
  }

  const result = zxcvbn(val, SITE_WORDS);
  const level = LEVELS[result.score];

  indicator.classList.add("active");
  text.textContent = level[lang];
  setColor(level.color);

  crackTime.textContent =
    UI[lang].crackLabel + formatDuration(result.crack_times_seconds.offline_slow_hashing_1e4_per_second);

  const tips = [result.feedback.warning, ...result.feedback.suggestions].filter(Boolean).map(translate);
  feedbackList.replaceChildren(
    ...tips.map((tip) => {
      const li = document.createElement("li");
      li.textContent = tip;
      return li;
    })
  );
});
