"use strict";

// 1. ESP32 LED Debounce & Dual-Rate Simulator (mirrors projects/led/main.py: 30ms debounce, 2.0s <-> 0.5s)
(function initLedSimulator() {
  const lamp = document.querySelector("#led-lamp");
  const modeLabel = document.querySelector("#led-mode-label");
  const stateText = document.querySelector("#led-state-text");
  const pinBadge = document.querySelector("#led-pin-badge");
  const pressBtn = document.querySelector("#led-press-btn");
  const bounceBtn = document.querySelector("#led-bounce-btn");
  const slowRow = document.querySelector('.timing-row[data-mode="slow"]');
  const fastRow = document.querySelector('.timing-row[data-mode="fast"]');
  if (!lamp || !pressBtn) return;

  let fastMode = false;
  let ledOn = true;
  let blinkTimer = 0;
  let debounceTimer = 0;
  let isHolding = false;
  let switchedDuringHold = false;

  function updateTimingHighlight() {
    slowRow?.classList.toggle("is-active-mode", !fastMode);
    fastRow?.classList.toggle("is-active-mode", fastMode);
    modeLabel.textContent = fastMode ? "快速闪烁 · 0.5 秒周期" : "默认慢闪 · 2.0 秒周期";
  }

  function renderLamp() {
    lamp.dataset.on = String(ledOn);
    pinBadge.textContent = ledOn ? "GPIO2: HIGH" : "GPIO2: LOW";
  }

  function startBlinkLoop() {
    clearInterval(blinkTimer);
    const halfPeriodMs = fastMode ? 250 : 1000;
    blinkTimer = window.setInterval(() => {
      ledOn = !ledOn;
      renderLamp();
    }, halfPeriodMs);
  }

  function onPressStart(event) {
    if (event.type === "keydown" && event.key !== " " && event.key !== "Enter") return;
    if (event.type === "keydown") event.preventDefault();
    if (isHolding) return;
    isHolding = true;
    switchedDuringHold = false;
    pressBtn.classList.add("is-pressed");
    stateText.textContent = "状态：检测低电平，正在 30 ms 消抖确认…";

    clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      if (!isHolding || switchedDuringHold) return;
      switchedDuringHold = true;
      fastMode = !fastMode;
      ledOn = true;
      renderLamp();
      updateTimingHighlight();
      startBlinkLoop();
      stateText.textContent = "状态：稳定满 30 ms 已切档 · 长按锁定中（松开后可再切）";
    }, 30);
  }

  function onPressEnd() {
    if (!isHolding) return;
    isHolding = false;
    pressBtn.classList.remove("is-pressed");
    clearTimeout(debounceTimer);
    if (!switchedDuringHold) {
      stateText.textContent = "状态：按压不足 30 ms，已判定为抖动并忽略";
    } else {
      stateText.textContent = "状态：按键已释放 · 等待下一次按下";
    }
  }

  pressBtn.addEventListener("pointerdown", onPressStart);
  window.addEventListener("pointerup", onPressEnd);
  window.addEventListener("pointercancel", onPressEnd);
  pressBtn.addEventListener("keydown", onPressStart);
  pressBtn.addEventListener("keyup", onPressEnd);

  bounceBtn?.addEventListener("click", () => {
    clearTimeout(debounceTimer);
    stateText.textContent = "状态：收到 10 ms 瞬态脉冲（< 30 ms），消抖逻辑已拦截";
  });

  updateTimingHighlight();
  renderLamp();
  startBlinkLoop();
})();

// 2. Chongqing Weather 6-Chart Gallery Switcher
(function initWeatherGallery() {
  const tabs = Array.from(document.querySelectorAll(".chart-tab"));
  const img = document.querySelector("#weather-chart-img");
  const link = document.querySelector("#weather-chart-link");
  const caption = document.querySelector("#weather-chart-caption");
  if (!tabs.length || !img || !link || !caption) return;

  function selectTab(tab) {
    for (const item of tabs) {
      item.setAttribute("aria-selected", String(item === tab));
    }
    const src = tab.dataset.src;
    if (src) {
      img.src = src;
      link.href = src;
    }
    if (tab.dataset.alt) img.alt = tab.dataset.alt;
    if (tab.dataset.caption) caption.textContent = tab.dataset.caption;
  }

  for (const tab of tabs) {
    tab.addEventListener("click", () => selectTab(tab));
  }
})();

// 3. One-click Copy Buttons for Reproduce Commands
(function initCopyButtons() {
  const buttons = Array.from(document.querySelectorAll(".copy-btn"));
  for (const btn of buttons) {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy || "";
      if (!text) return;
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = "已复制 ✓";
      } catch {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
        btn.textContent = "已复制 ✓";
      }
      window.setTimeout(() => {
        btn.textContent = original;
      }, 1800);
    });
  }
})();

// 4. Active Nav Section Indicator
(function initScrollSpy() {
  const links = Array.from(document.querySelectorAll('header nav a[href^="#"]'));
  const sections = links
    .map(link => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!sections.length || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const id = `#${entry.target.id}`;
      for (const link of links) {
        link.classList.toggle("is-active", link.getAttribute("href") === id);
      }
    }
  }, { rootMargin: "-25% 0px -60% 0px" });

  for (const section of sections) observer.observe(section);
})();
