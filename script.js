// Rechenweg für die kWh-Anzeige (VW e-Up!, lineare Anzeige in 6,25-%-Schritten)
//
// batteryKwhTo92: kWh, die dem Akku von der jeweiligen Anzeige bis 92 % fehlen.
// Das ist die bisherige Kalibrierung (alte Netz-kWh × 0,89). Im Mittel sind das
// 0,248 kWh je Prozentpunkt der Anzeige (≈ 24,8 kWh pro 100 %).
//
// Ziel 80 % statt 92 %: 12 Prozentpunkte × 0,248 kWh = 2,98 kWh weniger in den Akku.
// Netz-kWh (an der Wallbox einzustellen) = Akku-kWh ÷ 0,89 Ladewirkungsgrad,
// auf ganze kWh gerundet. Liegt die Anzeige schon über dem Ziel, gilt 0 kWh.
const CALIBRATION_TARGET_PERCENT = 92;
const TARGET_PERCENT = 80;
const KWH_PER_PERCENT = 0.248;
const CHARGE_EFFICIENCY = 0.89;

const chargeLevels = [
  { display: 100.0, batteryKwhTo92: 0 },
  { display: 93.75, batteryKwhTo92: 0 },
  { display: 87.5, batteryKwhTo92: 1 },
  { display: 81.25, batteryKwhTo92: 2 },
  { display: 75.0, batteryKwhTo92: 4 },
  { display: 68.75, batteryKwhTo92: 6 },
  { display: 62.5, batteryKwhTo92: 7 },
  { display: 56.25, batteryKwhTo92: 9 },
  { display: 50.0, batteryKwhTo92: 11 },
  { display: 43.75, batteryKwhTo92: 12 },
  { display: 37.5, batteryKwhTo92: 14 },
  { display: 31.25, batteryKwhTo92: 15 },
  { display: 25.0, batteryKwhTo92: 16 },
  { display: 18.75, batteryKwhTo92: 18 },
  { display: 12.5, batteryKwhTo92: 20 },
  { display: 6.25, batteryKwhTo92: 21 },
].map(({ display, batteryKwhTo92 }) => {
  const lessToTarget = (CALIBRATION_TARGET_PERCENT - TARGET_PERCENT) * KWH_PER_PERCENT;
  const batteryKwh = Math.max(0, batteryKwhTo92 - lessToTarget);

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
