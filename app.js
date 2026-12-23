(() => {
  const { resolveObjectVisual, INITIAL_OBJECTS, QUICK_SUGGESTIONS } = window.ShapeShifterObjects;

  const brandHomeBtn = document.getElementById("brandHomeBtn");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const navLandingBtn = document.getElementById("navLandingBtn");
  const navAppBtn = document.getElementById("navAppBtn");
  const heroLaunchBtn = document.getElementById("heroLaunchBtn");

  const landingView = document.getElementById("landingView");
  const mainView = document.getElementById("mainView");

  const statePills = document.querySelectorAll(".state-pill");
  const stage = document.getElementById("stage");
  const objectsLayer = document.getElementById("objectsLayer");
  const torchAssembly = document.getElementById("torchAssembly");
  const torchLens = document.getElementById("torchLens");
  const torchBeamPoly = document.getElementById("torchBeamPoly");

  const statusDot = document.getElementById("statusDot");
  const statusText = document.getElementById("statusText");
  const mainTorchBtn = document.getElementById("mainTorchBtn");
  const clearStageBtn = document.getElementById("clearStageBtn");
  const resetStageBtn = document.getElementById("resetStageBtn");

  const stateOverlay = document.getElementById("stateOverlay");
  const stateOverlayCard = document.getElementById("stateOverlayCard");

  const promptIdle = document.getElementById("promptIdle");
  const promptActive = document.getElementById("promptActive");
  const selectedObjectName = document.getElementById("selectedObjectName");
  const morphForm = document.getElementById("morphForm");
  const targetInput = document.getElementById("targetInput");
  const morphSubmitBtn = document.getElementById("morphSubmitBtn");
  const cancelSelectBtn = document.getElementById("cancelSelectBtn");
  const suggestionsRow = document.getElementById("suggestionsRow");

  const morphLog = document.getElementById("morphLog");
  const clearLogBtn = document.getElementById("clearLogBtn");

  const fxCanvas = document.getElementById("fxCanvas");
  const fxCtx = fxCanvas.getContext("2d");

  const state = {
    view: "landing",
    screenState: "live",
    torchOn: false,
    soundOn: true,
    aimAngleDeg: -22,
    pointerX: 360,
    pointerY: 180,
    objects: [],
    hoveredId: null,
    selectedId: null,
    dwellTimer: null,
    morphTimer: null,
    morphCleanupTimer: null,
    lastResult: { from: "Dorayaki", to: "Rocket" },
    errorMessage: "Target shape was empty or unstable. Enter a valid object name to try again.",
    particles: [],
    audioCtx: null
  };

  function ensureAudioContext() {
    if (!state.soundOn) return null;
    try {
      if (!state.audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) {
          state.audioCtx = new Ctx();
        }
      }
      if (state.audioCtx && state.audioCtx.state === "suspended") {
        state.audioCtx.resume().catch(() => {});
      }
      return state.audioCtx;
    } catch {
      return null;
    }
  }

  function playTone(type) {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === "power-on") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === "power-off") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(540, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === "lock") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.setValueAtTime(920, now + 0.06);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === "morph") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(1120, now + 0.25);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.5);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.55);
      }
    } catch {
      // Ignore audio errors when playback is blocked or unsupported
    }
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function switchView(nextView) {
    state.view = nextView;
    const isLanding = nextView === "landing";
    landingView.classList.toggle("hidden", !isLanding);
    mainView.classList.toggle("hidden", isLanding);

    navLandingBtn.classList.toggle("is-active", isLanding);
    navAppBtn.classList.toggle("is-active", !isLanding);

    if (!isLanding) {
      requestAnimationFrame(() => {
        resizeFxCanvas();
        updateTorchTransform();
      });
    }
  }

  function resizeFxCanvas() {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    fxCanvas.width = Math.round(rect.width);
    fxCanvas.height = Math.round(rect.height);
  }

  function getTorchPivot() {
    const rect = stage.getBoundingClientRect();
    const compact = rect.width <= 540;
    return {
      x: compact ? 24 : 46,
      y: rect.height - (compact ? 30 : 46)
    };
  }

  function getTorchTip() {
    const rect = stage.getBoundingClientRect();
    const compact = rect.width <= 540;
    const pivot = getTorchPivot();
    const rad = (state.aimAngleDeg * Math.PI) / 180;
    const dist = compact ? 52 : 76;
    return {
      x: pivot.x + Math.cos(rad) * dist,
      y: pivot.y + Math.sin(rad) * dist
    };
  }

  function updateTorchTransform() {
    torchAssembly.style.transform = `rotate(${state.aimAngleDeg.toFixed(2)}deg)`;
    updateBeamGeometry();
  }

  function aimAtPoint(stageX, stageY) {
    state.pointerX = stageX;
    state.pointerY = stageY;
    const pivot = getTorchPivot();
    let deg = (Math.atan2(stageY - pivot.y, stageX - pivot.x) * 180) / Math.PI;
    deg = Math.max(-72, Math.min(14, deg));
    state.aimAngleDeg = deg;
    updateTorchTransform();
  }

  function aimAtObject(obj) {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    aimAtPoint((obj.xPct / 100) * rect.width, (obj.yPct / 100) * rect.height);
  }

  function updateBeamGeometry() {
    if (!state.torchOn || state.screenState !== "live" || !state.objects.length) {
      torchBeamPoly.classList.add("hidden");
      return;
    }

    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const tip = getTorchTip();
    const rad = (state.aimAngleDeg * Math.PI) / 180;
    const spread = (13 * Math.PI) / 180;
    const len = Math.max(rect.width, rect.height) * 1.15;

    const p1x = tip.x + Math.cos(rad - spread) * len;
    const p1y = tip.y + Math.sin(rad - spread) * len;
    const p2x = tip.x + Math.cos(rad + spread) * len;
    const p2y = tip.y + Math.sin(rad + spread) * len;

    const sx = 1000 / rect.width;
    const sy = 520 / rect.height;

    const pts = [
      `${(tip.x * sx).toFixed(1)},${(tip.y * sy).toFixed(1)}`,
      `${(p1x * sx).toFixed(1)},${(p1y * sy).toFixed(1)}`,
      `${(p2x * sx).toFixed(1)},${(p2y * sy).toFixed(1)}`
    ].join(" ");

    torchBeamPoly.setAttribute("points", pts);
    torchBeamPoly.classList.remove("hidden");
  }

  function isPointInBeam(px, py) {
    if (!state.torchOn) return false;
    const tip = getTorchTip();
    const dx = px - tip.x;
    const dy = py - tip.y;
    if (Math.hypot(dx, dy) < 20) return false;

    const objAngle = Math.atan2(dy, dx);
    const beamAngle = (state.aimAngleDeg * Math.PI) / 180;
    let diff = Math.abs(objAngle - beamAngle);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    return diff <= (15 * Math.PI) / 180;
  }

  function findObjectInBeam() {
    if (!state.torchOn || state.screenState !== "live") return null;
    const rect = stage.getBoundingClientRect();
    let best = null;
    let bestScore = Infinity;

    for (const obj of state.objects) {
      const ox = (obj.xPct / 100) * rect.width;
      const oy = (obj.yPct / 100) * rect.height;
      if (Math.hypot(state.pointerX - ox, state.pointerY - oy) <= 46) {
        return obj;
      }
      if (isPointInBeam(ox, oy)) {
        const tip = getTorchTip();
        const beamAngle = (state.aimAngleDeg * Math.PI) / 180;
        const diff = Math.abs(Math.atan2(oy - tip.y, ox - tip.x) - beamAngle);
        if (diff < bestScore) {
          bestScore = diff;
          best = obj;
        }
      }
    }
    return best;
  }

  function clearHoverTarget() {
    clearTimeout(state.dwellTimer);
    state.dwellTimer = null;
    state.hoveredId = null;
    for (const el of objectsLayer.querySelectorAll(".stage-object")) {
      el.classList.remove("targeted");
    }
  }

  function cancelPendingMorph() {
    if (state.morphTimer) {
      clearTimeout(state.morphTimer);
      state.morphTimer = null;
    }
    if (state.morphCleanupTimer) {
      clearTimeout(state.morphCleanupTimer);
      state.morphCleanupTimer = null;
    }
    for (const el of objectsLayer.querySelectorAll(".stage-object")) {
      el.classList.remove("morphing-out", "morphing-in");
    }
  }

  function setScreenState(nextState, customMessage) {
    if (nextState !== "loading") {
      cancelPendingMorph();
    }
    if (nextState !== "live") {
      clearHoverTarget();
    }
    state.screenState = nextState;
    if (customMessage) {
      state.errorMessage = customMessage;
    }

    for (const pill of statePills) {
      pill.classList.toggle("is-active", pill.dataset.state === nextState);
    }

    renderStateOverlay();
    updateUIStatus();
  }

  function renderStateOverlay() {
    if (state.screenState === "live") {
      stateOverlay.classList.add("hidden");
      stateOverlayCard.className = "state-card";
      stateOverlayCard.innerHTML = "";
      return;
    }

    stateOverlay.classList.remove("hidden");
    stateOverlayCard.className = "state-card";

    if (state.screenState === "empty") {
      stateOverlayCard.innerHTML = `
        <div class="state-icon">○</div>
        <h3 class="state-title">No objects on stage</h3>
        <p class="state-desc">Add sample objects to start pointing the Shape Shifter torch.</p>
        <div class="state-actions">
          <button id="overlayAddObjectsBtn" class="btn btn-primary" type="button">Add Sample Objects</button>
        </div>
      `;
      document.getElementById("overlayAddObjectsBtn").addEventListener("click", () => {
        resetStage();
      });
    } else if (state.screenState === "loading") {
      stateOverlayCard.innerHTML = `
        <div class="state-icon loading" aria-hidden="true"></div>
        <h3 class="state-title">Shape-shifting...</h3>
        <p class="state-desc">Rebuilding object structure with the torch beam.</p>
      `;
    } else if (state.screenState === "finished") {
      stateOverlayCard.classList.add("is-finished");
      stateOverlayCard.innerHTML = `
        <div class="state-icon finished">✓</div>
        <h3 class="state-title">Shape shift complete</h3>
        <p class="state-desc"><strong>${escapeHtml(state.lastResult.from)}</strong> became <strong>${escapeHtml(state.lastResult.to)}</strong>.</p>
        <div class="state-actions">
          <button id="overlayContinueBtn" class="btn btn-primary" type="button">Shift Another</button>
          <button id="overlayResetBtn" class="btn btn-secondary" type="button">Reset Stage</button>
        </div>
      `;
      document.getElementById("overlayContinueBtn").addEventListener("click", () => {
        setScreenState("live");
      });
      document.getElementById("overlayResetBtn").addEventListener("click", () => {
        resetStage();
      });
    } else if (state.screenState === "error") {
      stateOverlayCard.classList.add("is-error");
      stateOverlayCard.innerHTML = `
        <div class="state-icon error">!</div>
        <h3 class="state-title">Shape shift failed</h3>
        <p class="state-desc">${escapeHtml(state.errorMessage)}</p>
        <div class="state-actions">
          <button id="overlayRetryBtn" class="btn btn-primary" type="button">Try Again</button>
        </div>
      `;
      document.getElementById("overlayRetryBtn").addEventListener("click", () => {
        if (state.objects.length === 0) {
          setScreenState("empty");
          return;
        }
        if (!targetInput.value.trim()) {
          targetInput.value = "";
        }
        setScreenState("live");
        if (state.selectedId) {
          targetInput.focus({ preventScroll: true });
        }
      });
    }
  }

  function updateUIStatus() {
    const selected = state.objects.find((o) => o.id === state.selectedId);

    mainTorchBtn.setAttribute("aria-pressed", String(state.torchOn));
    mainTorchBtn.textContent = state.torchOn ? "Turn Torch OFF" : "Turn Torch ON";
    torchLens.classList.toggle("on", state.torchOn);

    statusDot.className = "dot";
    if (!state.torchOn) {
      statusDot.classList.add("off");
      statusText.textContent = "Torch is off";
    } else if (selected) {
      statusDot.classList.add("locked");
      statusText.textContent = `Selected: ${selected.label}`;
    } else {
      statusDot.classList.add("on");
      statusText.textContent = "Torch is on — point at an object";
    }

    const showPrompt = Boolean(selected && state.torchOn && state.screenState === "live");
    promptIdle.classList.toggle("hidden", showPrompt);
    promptActive.classList.toggle("hidden", !showPrompt);

    morphSubmitBtn.disabled = state.screenState === "loading";
    updateBeamGeometry();
  }

  function setTorchPower(nextOn) {
    const changed = state.torchOn !== nextOn;
    state.torchOn = nextOn;
    if (changed) {
      playTone(nextOn ? "power-on" : "power-off");
    }
    if (!nextOn) {
      clearHoverTarget();
      deselectObject();
    } else if (state.screenState === "live") {
      const hit = findObjectInBeam();
      if (hit) selectObject(hit.id, true);
    }
    updateUIStatus();
  }

  function selectObject(id, focusInput = true) {
    if (!state.torchOn || state.screenState !== "live") return;
    const obj = state.objects.find((o) => o.id === id);
    if (!obj) return;

    const changed = state.selectedId !== id;
    state.selectedId = id;
    aimAtObject(obj);
    selectedObjectName.textContent = obj.label;

    for (const el of objectsLayer.querySelectorAll(".stage-object")) {
      el.classList.toggle("selected", el.dataset.id === id);
    }

    if (changed) {
      playTone("lock");
    }

    updateUIStatus();

    if (focusInput) {
      setTimeout(() => {
        if (state.selectedId === id && state.torchOn && state.screenState === "live") {
          targetInput.focus({ preventScroll: true });
        }
      }, 20);
    }
  }

  function deselectObject() {
    state.selectedId = null;
    targetInput.value = "";
    for (const el of objectsLayer.querySelectorAll(".stage-object")) {
      el.classList.remove("selected");
    }
    updateUIStatus();
  }

  function spawnParticles(x, y) {
    for (let i = 0; i < 20; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3.5;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 2.5 + Math.random() * 3,
        life: 1
      });
    }
  }

  function tickParticles() {
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.03;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.globalAlpha = p.life;
      fxCtx.fillStyle = "#0066ff";
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }
    requestAnimationFrame(tickParticles);
  }

  function addLogEntry(fromLabel, toLabel) {
    const empty = morphLog.querySelector(".history-empty");
    if (empty) empty.remove();
    const li = document.createElement("li");
    li.innerHTML = `<strong>${escapeHtml(fromLabel)}</strong> → <strong>${escapeHtml(toLabel)}</strong>`;
    morphLog.prepend(li);
  }

  function triggerShapeShift(rawValue) {
    if (state.screenState !== "live") return;
    const trimmed = (rawValue || "").trim();
    const obj = state.objects.find((o) => o.id === state.selectedId);
    if (!obj) return;

    const lower = trimmed.toLowerCase();
    if (!trimmed) {
      setScreenState("error", "Please enter an object name before starting the shape shift.");
      return;
    }
    if (lower === "error" || lower === "fail" || trimmed.length > 32) {
      setScreenState("error", `"${trimmed}" caused a beam overload. Try a simpler target object.`);
      return;
    }

    const el = objectsLayer.querySelector(`.stage-object[data-id="${obj.id}"]`);
    if (!el) return;

    const oldLabel = obj.label;
    const resolved = resolveObjectVisual(trimmed);

    cancelPendingMorph();
    playTone("morph");
    setScreenState("loading");
    el.classList.add("morphing-out");

    state.morphTimer = setTimeout(() => {
      state.morphTimer = null;
      obj.type = resolved.key;
      obj.label = resolved.label;
      obj.svg = resolved.svg;

      el.querySelector(".object-visual").innerHTML = obj.svg;
      el.querySelector(".object-label").textContent = obj.label;
      el.classList.remove("morphing-out");
      el.classList.add("morphing-in");

      const rect = stage.getBoundingClientRect();
      spawnParticles((obj.xPct / 100) * rect.width, (obj.yPct / 100) * rect.height);

      state.lastResult = { from: oldLabel, to: obj.label };
      addLogEntry(oldLabel, obj.label);
      deselectObject();
      setScreenState("finished");

      state.morphCleanupTimer = setTimeout(() => {
        state.morphCleanupTimer = null;
        el.classList.remove("morphing-in");
      }, 450);
    }, 650);
  }

  function renderStageObjects() {
    objectsLayer.innerHTML = "";
    for (const obj of state.objects) {
      const item = document.createElement("div");
      item.className = "stage-object";
      item.dataset.id = obj.id;
      item.style.left = `${obj.xPct}%`;
      item.style.top = `${obj.yPct}%`;
      item.innerHTML = `
        <div class="object-visual">${obj.svg}</div>
        <div class="object-label">${escapeHtml(obj.label)}</div>
      `;

      item.addEventListener("click", (e) => {
        e.stopPropagation();
        aimAtObject(obj);
        if (!state.torchOn) {
          setTorchPower(true);
        }
        if (state.selectedId !== obj.id) {
          selectObject(obj.id, true);
        }
      });

      objectsLayer.appendChild(item);
    }
  }

  function renderSuggestions() {
    suggestionsRow.innerHTML = "";
    for (const word of QUICK_SUGGESTIONS.slice(0, 6)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.textContent = word;
      btn.addEventListener("click", () => {
        targetInput.value = word;
        triggerShapeShift(word);
      });
      suggestionsRow.appendChild(btn);
    }
  }

  function clearStage() {
    cancelPendingMorph();
    clearHoverTarget();
    state.objects = [];
    objectsLayer.innerHTML = "";
    deselectObject();
    setScreenState("empty");
  }

  function resetStage() {
    cancelPendingMorph();
    clearHoverTarget();
    state.objects = INITIAL_OBJECTS.map((item) => {
      const art = resolveObjectVisual(item.type);
      return {
        id: item.id,
        type: item.type,
        label: art.label,
        svg: art.svg,
        xPct: item.xPct,
        yPct: item.yPct
      };
    });
    deselectObject();
    renderStageObjects();
    setScreenState("live");
  }

  function handlePointerMove(clientX, clientY) {
    if (state.screenState !== "live") return;
    const rect = stage.getBoundingClientRect();
    aimAtPoint(clientX - rect.left, clientY - rect.top);

    if (!state.torchOn) return;
    const hit = findObjectInBeam();
    const hitId = hit ? hit.id : null;

    for (const el of objectsLayer.querySelectorAll(".stage-object")) {
      el.classList.toggle("targeted", el.dataset.id === hitId);
    }

    if (hitId && hitId !== state.hoveredId) {
      state.hoveredId = hitId;
      clearTimeout(state.dwellTimer);
      if (document.activeElement !== targetInput) {
        state.dwellTimer = setTimeout(() => {
          if (state.torchOn && state.hoveredId === hitId && state.screenState === "live") {
            selectObject(hitId, false);
          }
        }, 160);
      }
    } else if (!hitId) {
      state.hoveredId = null;
      clearTimeout(state.dwellTimer);
    }
  }

  brandHomeBtn.addEventListener("click", () => switchView("landing"));
  soundToggleBtn.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    soundToggleBtn.textContent = state.soundOn ? "Sound: ON" : "Sound: OFF";
    soundToggleBtn.setAttribute("aria-pressed", String(state.soundOn));
    if (state.soundOn) {
      playTone("power-on");
    }
  });
  navLandingBtn.addEventListener("click", () => switchView("landing"));
  navAppBtn.addEventListener("click", () => switchView("main"));
  heroLaunchBtn.addEventListener("click", () => switchView("main"));

  for (const pill of statePills) {
    pill.addEventListener("click", () => {
      const next = pill.dataset.state;
      if (next === "live" && state.objects.length === 0) {
        resetStage();
        return;
      }
      setScreenState(next);
    });
  }

  mainTorchBtn.addEventListener("click", () => {
    if (state.screenState !== "live") {
      if (state.objects.length === 0) {
        resetStage();
      } else {
        setScreenState("live");
      }
    }
    setTorchPower(!state.torchOn);
  });

  clearStageBtn.addEventListener("click", clearStage);
  resetStageBtn.addEventListener("click", resetStage);
  cancelSelectBtn.addEventListener("click", deselectObject);

  clearLogBtn.addEventListener("click", () => {
    morphLog.innerHTML = '<li class="history-empty">No transformations yet.</li>';
  });

  morphForm.addEventListener("submit", (e) => {
    e.preventDefault();
    triggerShapeShift(targetInput.value);
  });

  stage.addEventListener("mousemove", (e) => {
    handlePointerMove(e.clientX, e.clientY);
  });

  stage.addEventListener("mouseleave", clearHoverTarget);

  stage.addEventListener("touchmove", (e) => {
    if (e.touches.length) {
      handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener("keydown", (e) => {
    if (state.view !== "main" || state.screenState !== "live") return;
    const tag = document.activeElement && document.activeElement.tagName;
    const isInteractive = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || tag === "A";
    if (e.code === "Space" && !isInteractive) {
      e.preventDefault();
      setTorchPower(!state.torchOn);
    } else if (e.code === "Escape" && state.selectedId) {
      deselectObject();
    }
  });

  window.addEventListener("resize", () => {
    resizeFxCanvas();
    updateTorchTransform();
  });

  // Boot
  renderSuggestions();
  resetStage();
  switchView("landing");
  tickParticles();
})();
