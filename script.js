// Rechenweg für die kWh-Anzeige (VW e-Up!, lineare Anzeige in 6,25-%-Schritten)
//
// Nutzbare Kapazität heute = 32,3 kWh (netto, laut VW) × 88 % SoH ≈ 28,4 kWh
// Akku-kWh bis zum Ziel    = nutzbare Kapazität × (80 % − Anzeige)
// Wallbox-kWh              = Akku-kWh ÷ 0,89 (ca. 11 % Ladeverlust)
// Ergebnis auf ganze kWh gerundet. Liegt die Anzeige schon über dem Ziel, gilt 0 kWh.
const NET_CAPACITY_KWH = 32.3;
const STATE_OF_HEALTH = 0.88;
const CHARGE_EFFICIENCY = 0.89;
const TARGET_PERCENT = 80;

const usableKwh = NET_CAPACITY_KWH * STATE_OF_HEALTH;

const chargeLevels = [
  100.0, 93.75, 87.5, 81.25, 75.0, 68.75, 62.5, 56.25,
  50.0, 43.75, 37.5, 31.25, 25.0, 18.75, 12.5, 6.25,
].map((display) => {
  const batteryKwh = Math.max(0, (usableKwh * (TARGET_PERCENT - display)) / 100);

  return { display, kwh: Math.round(batteryKwh / CHARGE_EFFICIENCY) };
});

const wheel = document.getElementById("wheel");
const kwhValue = document.getElementById("kwhValue");
const selectedDisplay = document.getElementById("selectedDisplay");
const jumpButtons = document.querySelectorAll("[data-jump]");
const rowHeight = 58;

let activeIndex = 0;
let scrollTimeout;

function formatNumber(value) {
  return value.toLocaleString("de-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatWholeNumber(value) {
  return value.toLocaleString("de-DE", {
    maximumFractionDigits: 0,
  });
}

function updateResult(index) {
  activeIndex = index;

  document.querySelectorAll(".wheel-option").forEach((option, optionIndex) => {
    option.classList.toggle("active", optionIndex === index);
    option.setAttribute("aria-selected", optionIndex === index ? "true" : "false");
  });

  const selection = chargeLevels[index];
  kwhValue.textContent = formatWholeNumber(selection.kwh);
  selectedDisplay.textContent = `${formatNumber(selection.display)}%`;
}

function scrollToIndex(index, behavior = "smooth") {
  const target = index * rowHeight;
  wheel.scrollTo({ top: target, behavior });
  updateResult(index);
}

function nearestIndex() {
  return Math.max(
    0,
    Math.min(chargeLevels.length - 1, Math.round(wheel.scrollTop / rowHeight))
  );
}

chargeLevels.forEach((item, index) => {
  const option = document.createElement("button");
  option.type = "button";
  option.className = "wheel-option";
  option.textContent = `${formatNumber(item.display)}%`;
  option.setAttribute("role", "option");
  option.addEventListener("click", () => scrollToIndex(index));
  wheel.appendChild(option);
});

wheel.setAttribute("role", "listbox");
wheel.addEventListener("scroll", () => {
  updateResult(nearestIndex());

  window.clearTimeout(scrollTimeout);
  scrollTimeout = window.setTimeout(() => {
    scrollToIndex(nearestIndex());
  }, 90);
});

jumpButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const targetValue = Number(button.dataset.jump);
    const index = chargeLevels.findIndex((item) => item.display === targetValue);

    if (index >= 0) {
      scrollToIndex(index);
    }
  });
});

scrollToIndex(0, "auto");
