/* Play-First Engineered Wood Marquetry Studio Controller (Dual-Mode: Presets + Blank Canvas, PRD v1.2) */

(() => {
  const state = {
    lang: "en", // "en" primary, 1-click "zh"
    theme: "dark", // "dark" | "light"
    mode: "presets", // "presets" | "blank"
    view: "floor", // "unit" | "floor" | "inroom"
    preset: "rosette",
    grade: "AB", // Strictly "AB" or "ABCD"
    seam: "bevel", // "bevel" | "brass"
    scale: "standard", // "compact" | "standard" | "grand"
    chevronAngle: 45, // 45 | 60
    activeSlot: "motif", // "ground" | "motif" | "accent" | "trim"
    palette: { ...FLOOR_DATA.presets[0].defaultPalette },
    showRuler: true,
    inroomScene: "mayfair",
    seed: 2026,
    unit: "m2",
    netAreaM2: 60,
    pbrUnlocked: false,

    // Blank Canvas Co-Creation State
    symmetry: "4x", // "4x" | "8x" | "1x"
    snapEdge: true,
    snapDiag: true,
    drawCurveMode: false,
    customElements: [],
    selectedElId: null,
    activeBrushMat: "oak_smoked",
    liveStroke: null
  };

  let undoStack = [];
  let sketchIdx = 0;
  let tileCache = null;
  let hitCache = null;
  let unitBoxRect = null;
  let dirty = true;
  let paletteIdx = 0;
  const swatchThumbCache = new Map();

  function getSwatchThumbUrl(mat, grade) {
    const k = `${mat.id}_${grade}`;
    if (swatchThumbCache.has(k)) return swatchThumbCache.get(k);
    const baked = ParquetRenderer.getBakedVeneer(mat, grade);
    if (!baked) return null;
    const sc = document.createElement("canvas");
    sc.width = 64;
    sc.height = 64;
    sc.getContext("2d").drawImage(baked, 160, 160, 240, 240, 0, 0, 64, 64);
    const url = sc.toDataURL("image/jpeg", 0.78);
    swatchThumbCache.set(k, url);
    return url;
  }

  // Pointer drag state for Blank Canvas
  let draggingEl = false;
  let dragOffset = { x: 0, y: 0 };
  let dragCopy = { sx: 1, sy: 1, swap: false };

  function hideToast() {
    clearTimeout(showToast._t);
    $("toast").classList.add("hidden");
  }

  function fillCanvasProportional(canvas, srcTile, targetScale) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pat = ctx.createPattern(srcTile, "repeat");
    if (!pat) return;
    ctx.save();
    ctx.scale(targetScale, targetScale);
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, canvas.width / targetScale, canvas.height / targetScale);
    ctx.restore();
  }

  const $ = (id) => document.getElementById(id);

  function pushUndo() {
    undoStack.push(JSON.stringify(state.customElements));
    if (undoStack.length > 35) undoStack.shift();
  }

  function loadFromHash() {
    if (!location.hash || location.hash.length < 3) return;
    try {
      const params = new URLSearchParams(location.hash.slice(1));
      if (params.get("m") === "blank") state.mode = "blank";
      if (params.get("p") && FLOOR_DATA.presets.some((x) => x.id === params.get("p"))) state.preset = params.get("p");
      if (params.get("g") === "AB" || params.get("g") === "ABCD") state.grade = params.get("g");
      if (params.get("s") === "bevel" || params.get("s") === "brass") state.seam = params.get("s");
      if (["compact", "standard", "grand"].includes(params.get("sc"))) state.scale = params.get("sc");
      if (params.get("a") === "60") state.chevronAngle = 60;
      if (["4x", "8x", "1x"].includes(params.get("sym"))) state.symmetry = params.get("sym");
      ["ground", "motif", "accent", "trim"].forEach((k) => {
        const v = params.get(k);
        if (v && FLOOR_DATA.materials.some((m) => m.id === v)) state.palette[k] = v;
      });
      if (params.get("ce")) {
        const parsed = JSON.parse(decodeURIComponent(params.get("ce")));
        if (Array.isArray(parsed)) state.customElements = parsed;
      }
    } catch (_) {}
  }

  function encodeShareUrl() {
    const obj = {
      m: state.mode,
      p: state.preset,
      g: state.grade,
      s: state.seam,
      sc: state.scale,
      a: String(state.chevronAngle),
      sym: state.symmetry,
      ground: state.palette.ground,
      motif: state.palette.motif,
      accent: state.palette.accent,
      trim: state.palette.trim
    };
    if (state.mode === "blank" && state.customElements.length > 0) {
      // Keep URL compact by rounding coords
      const compact = state.customElements.map((el) => ({
        ...el,
        x: +el.x.toFixed(3),
        y: +el.y.toFixed(3),
        scale: +el.scale.toFixed(2),
        ...(el.pts ? { pts: el.pts.map(([px, py]) => [+px.toFixed(3), +py.toFixed(3)]) } : {})
      }));
      obj.ce = JSON.stringify(compact);
    }
    const params = new URLSearchParams(obj);
    const url = `${location.origin}${location.pathname}#${params.toString()}`;
    history.replaceState(null, "", `#${params.toString()}`);
    return url;
  }

  function computeSku() {
    const sm = state.seam === "brass" ? "BRS" : "BVL";
    if (state.mode === "blank") {
      const mG = ParquetRenderer.getMat(state.palette.ground).code;
      return `FLR-CUSTOM-${state.symmetry.toUpperCase()}-${state.grade}-${mG}-${state.customElements.length}EL-${sm}`;
    }
    const p = ParquetRenderer.getPreset(state.preset);
    const mG = ParquetRenderer.getMat(state.palette.ground).code;
    const mM = ParquetRenderer.getMat(state.palette.motif).code;
    const mA = ParquetRenderer.getMat(state.palette.accent).code;
    const pCode = p.supportsAngle ? `${p.code}${state.chevronAngle}` : p.code;
    return `FLR-${pCode}-${state.grade}-${mG}-${mM}-${mA}-${sm}`;
  }

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => t.classList.add("hidden"), 2300);
  }

  function matLabel(mat) {
    return state.lang === "zh" ? mat.nameZh : mat.nameEn;
  }

  function presetLabel(p) {
    return state.lang === "zh" ? p.nameZh : p.nameEn;
  }

  function isValidEmail(str) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(str.trim());
  }

  function isValidContact(str) {
    const s = str.trim();
    if (!s) return false;
    if (isValidEmail(s)) return true;
    // International phone / WhatsApp (at least 7 digits)
    if (/^\+?[0-9][0-9\s\-()]{6,20}$/.test(s) && (s.match(/\d/g) || []).length >= 7) return true;
    // WeChat ID (6-20 alphanumeric/underscore/hyphen starting with letter)
    if (/^[a-zA-Z][a-zA-Z0-9_\-]{5,19}$/.test(s)) return true;
    return false;
  }

  function applyI18n() {
    const dict = FLOOR_DATA.i18n[state.lang];
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    document.title = `${BRAND.name} (${state.lang === "zh" ? "暂定名 · 内部演示" : "Working Title · Internal Demo"})`;
    $("brandWordmark").textContent = BRAND.name;
    $("langToggleBtn").textContent = state.lang === "zh" ? "EN" : "中文";
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.innerHTML = dict[key];
    });
    const destLabels = state.lang === "zh"
      ? {
          uk: "英国 (UK)",
          au: "澳大利亚 (中澳自贸 0% 税)",
          gcc: "阿联酋 / 沙特 / 中东 GCC",
          sghk: "新加坡 / 中国香港",
          eu: "欧盟 (EU · 含反倾销核查)",
          cn: "中国大陆",
          us: "美国 (需单独核算关税)"
        }
      : {
          uk: "United Kingdom (UK)",
          au: "Australia (ChAFTA 0% Duty)",
          gcc: "UAE / Saudi / GCC",
          sghk: "Singapore / Hong Kong",
          eu: "European Union (EU)",
          cn: "China Mainland",
          us: "United States (Tariff Review)"
        };
    Array.from($("destSelect").options).forEach((opt) => {
      if (destLabels[opt.value]) opt.textContent = destLabels[opt.value];
    });
  }

  function renderPresetRail() {
    const marq = $("marquetryPresets");
    const clas = $("classicPresets");
    marq.innerHTML = "";
    clas.innerHTML = "";

    FLOOR_DATA.presets.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = `preset-item ${state.mode === "presets" && state.preset === p.id ? "active" : ""}`;
      btn.innerHTML = `${p.svg}<span class="preset-name">${presetLabel(p)}</span>`;
      btn.addEventListener("click", () => {
        state.mode = "presets";
        state.preset = p.id;
        state.palette = { ...p.defaultPalette };
        state.drawCurveMode = false;
        state.selectedElId = null;
        dirty = true;
        updateAll();
      });
      (p.track === "marquetry" ? marq : clas).appendChild(btn);
    });
  }

  function renderBlankElementGrid() {
    const grid = $("elementGrid");
    grid.innerHTML = "";
    FLOOR_DATA.blankElements.forEach((item) => {
      const btn = document.createElement("button");
      btn.className = "elem-btn";
      btn.innerHTML = `${item.svg}<span>${state.lang === "zh" ? item.nameZh : item.nameEn}</span>`;
      btn.addEventListener("click", () => {
        addBlankElement(item.id);
      });
      grid.appendChild(btn);
    });
  }

  function addBlankElement(type) {
    pushUndo();
    state.drawCurveMode = false;
    // Smart placement per element type (Corner Arc & Corner Star snap right to corner!)
    let x = 0.26, y = 0.26, rot = 0, scale = 0.92;
    if (type === "qarc") { x = 0.0; y = 0.0; scale = 0.95; }
    else if (type === "wedge") { x = 0.06; y = 0.06; scale = 0.85; }
    else if (type === "ring") { x = 0.5; y = 0.5; scale = 0.85; }
    else if (type === "bar") { x = 0.25; y = 0.09; scale = 1.25; }
    else if (type === "leaf" || type === "ogee") { rot = 45; }

    const el = {
      type,
      x,
      y,
      scale,
      rot,
      grainRot: 0,
      mat: state.activeBrushMat
    };
    state.customElements.push(el);
    state.selectedElId = state.customElements.length - 1;
    if (state.view !== "unit") setView("unit");
    dirty = true;
    updateAll();
  }

  function renderSwatches() {
    const strip = $("swatchStrip");
    strip.innerHTML = "";

    // In Blank Canvas mode, show explicit Ground vs Active Inlay target tabs so users never guess!
    const slotTabs = $("slotTabs");
    const blankSlotTabs = $("blankSlotTabs");
    if (state.mode === "blank") {
      slotTabs.classList.add("hidden");
      blankSlotTabs.classList.remove("hidden");
      const hasSel = state.selectedElId !== null && state.customElements[state.selectedElId];
      const groundMat = ParquetRenderer.getMat(state.palette.ground);
      const pieceMat = ParquetRenderer.getMat(hasSel ? state.customElements[state.selectedElId].mat : state.activeBrushMat);
      $("dotBlankGround").style.background = groundMat.hex;
      $("dotBlankPiece").style.background = pieceMat.hex;
      $("blankTargetGroundBtn").classList.toggle("active", !hasSel);
      $("blankTargetPieceBtn").classList.toggle("active", Boolean(hasSel));
      $("blankTargetGroundLabel").textContent = state.lang === "zh" ? "底木" : "Ground";
      $("blankTargetPieceLabel").textContent = hasSel
        ? (state.lang === "zh" ? "选中图形" : "Selected")
        : (state.lang === "zh" ? "新嵌花色" : "Inlay");
    } else {
      slotTabs.classList.remove("hidden");
      blankSlotTabs.classList.add("hidden");
      document.querySelectorAll(".slot-tab").forEach((t) => {
        t.classList.toggle("active", t.dataset.slot === state.activeSlot);
      });
      ["ground", "motif", "accent", "trim"].forEach((slot) => {
        const mat = ParquetRenderer.getMat(state.palette[slot]);
        const dot = $(`dot${slot[0].toUpperCase() + slot.slice(1)}`);
        if (dot) dot.style.background = mat.hex;
      });
    }

    const activeMatId = state.mode === "blank"
      ? (state.selectedElId !== null && state.customElements[state.selectedElId]
          ? state.customElements[state.selectedElId].mat
          : state.palette.ground)
      : state.palette[state.activeSlot];

    FLOOR_DATA.materials.forEach((m) => {
      const btn = document.createElement("button");
      btn.className = `swatch-chip ${activeMatId === m.id ? "active" : ""}`;
      btn.title = matLabel(m);
      const thumbUrl = getSwatchThumbUrl(m, state.grade);
      if (thumbUrl) {
        btn.style.backgroundImage = `url(${thumbUrl})`;
        btn.style.backgroundSize = "cover";
        btn.style.backgroundPosition = "center";
      } else if (m.isMetal) {
        btn.style.background = `linear-gradient(135deg, ${m.dark}, ${m.light} 48%, ${m.hex})`;
      } else {
        btn.style.background = m.hex;
      }
      btn.addEventListener("click", () => {
        if (state.mode === "blank") {
          if (state.selectedElId !== null && state.customElements[state.selectedElId]) {
            state.activeBrushMat = m.id;
            pushUndo();
            state.customElements[state.selectedElId].mat = m.id;
          } else {
            state.palette.ground = m.id;
            showToast(state.lang === "zh" ? `已切换底木：${matLabel(m)}` : `Ground wood set to ${matLabel(m)}`);
          }
        } else {
          state.palette[state.activeSlot] = m.id;
        }
        dirty = true;
        updateAll();
      });
      strip.appendChild(btn);
    });
  }

  function updateSelectionBar() {
    const bar = $("selectionBar");
    const show = state.mode === "blank" && state.view === "unit" && state.selectedElId !== null && state.customElements[state.selectedElId];
    bar.classList.toggle("hidden", !show);
    if (!show) return;
    const sel = state.customElements[state.selectedElId];
    const meta = FLOOR_DATA.blankElements.find((b) => b.id === sel.type);
    $("selTypeLabel").textContent = sel.type === "curve"
      ? (state.lang === "zh" ? "自由弧线" : "Free Curve")
      : (meta ? (state.lang === "zh" ? meta.nameZh : meta.nameEn) : sel.type);
    $("selSizeVal").textContent = `${Math.round((sel.scale || 1) * 100)}%`;
  }

  function syncCanvasSize() {
    const layer = $("canvasLayer");
    const rect = layer.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.round(rect.width * dpr));
    const h = Math.max(220, Math.round(rect.height * dpr));
    const c = $("floorCanvas");
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
  }

  function ensureTile() {
    if (dirty || !tileCache) {
      tileCache = ParquetRenderer.buildSeamlessTile(state, 640, "albedo");
      hitCache = null;
      dirty = false;
    }
  }

  function setView(v) {
    state.view = v;
    document.querySelectorAll(".view-btn").forEach((b) => {
      const on = b.dataset.view === v;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderMainView();
    updateSelectionBar();
  }

  function setMode(m) {
    state.mode = m;
    document.querySelectorAll(".mode-tab").forEach((t) => {
      const on = t.dataset.mode === m;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    $("presetRailBody").classList.toggle("hidden", m !== "presets");
    $("blankRailBody").classList.toggle("hidden", m !== "blank");
    if (m === "blank") {
      // Auto switch to Unit view so user can immediately draw/place inside the modular square
      if (state.view !== "unit") setView("unit");
    } else {
      state.drawCurveMode = false;
      state.selectedElId = null;
    }
    dirty = true;
    updateAll();
  }

  function renderMainView() {
    ensureTile();
    const canvas = $("floorCanvas");
    canvas.classList.toggle("draw-mode", state.mode === "blank" && state.drawCurveMode && state.view === "unit");

    if (state.view === "inroom") {
      $("canvasLayer").classList.add("hidden");
      $("inroomLayer").classList.remove("hidden");
      $("microControls").classList.add("hidden");
      $("presetRail").classList.add("hidden");
      $("materialDock").classList.add("hidden");
      $("selectionBar").classList.add("hidden");
      $("bottomBar").style.justifyContent = "flex-end";
      renderInRoomWorkshop();
    } else {
      $("canvasLayer").classList.remove("hidden");
      $("inroomLayer").classList.add("hidden");
      $("microControls").classList.remove("hidden");
      $("presetRail").classList.remove("hidden");
      $("materialDock").classList.remove("hidden");
      $("bottomBar").style.justifyContent = "";
      syncCanvasSize();
      unitBoxRect = ParquetRenderer.renderStage(canvas, state, tileCache);
      updateSelectionBar();
    }
  }

  function getActiveMaterialsList() {
    if (state.mode === "blank") {
      const ids = new Set([state.palette.ground]);
      state.customElements.forEach((el) => ids.add(el.mat));
      return [...ids].map((id) => ParquetRenderer.getMat(id));
    }
    return [...new Set([state.palette.ground, state.palette.motif, state.palette.accent, state.palette.trim])].map((id) => ParquetRenderer.getMat(id));
  }

  function buildArchitecturalPrompt() {
    const scene = FLOOR_DATA.inroomScenes.find((s) => s.id === state.inroomScene) || FLOOR_DATA.inroomScenes[0];
    const [mw, mh] = ParquetRenderer.getPhysicalModuleMm(state);
    const matsText = getActiveMaterialsList().map((m) => m.nameEn).join(", ");
    const gradeDesc = state.grade === "AB"
      ? "clean AB grade hardwood veneer appearance with uniform grain and minimal knots"
      : "expressive ABCD character grade hardwood veneer appearance with natural tonal variation and wood knots";
    const seamDesc = state.seam === "brass"
      ? "with 2mm brushed brass inlay seams"
      : "with 0.8mm milled micro-bevel seams";

    let craftDesc;
    if (state.mode === "blank") {
      craftDesc = `custom modular square wood marquetry panels (${mw}x${mh}mm) with ${state.symmetry} symmetrical hardwood inlay`;
    } else {
      const p = ParquetRenderer.getPreset(state.preset);
      craftDesc = p.track === "marquetry"
        ? `curved wood marquetry modular square parquet panels (${mw}x${mh}mm) inspired by "${p.nameEn}" continuous botanical/architectural inlay`
        : `engineered parquet flooring (${mw}x${mh}mm) laid in a "${p.nameEn}" pattern`;
    }

    return `Conceptual architectural interior photograph of ${scene.promptScene}. The floor is inspired by the attached reference flooring pattern: ${craftDesc}, featuring ${matsText} wood tones, ${gradeDesc}, ${seamDesc}, finished in natural matte hardwax oil under angled daylight. Maintain consistent flooring geometry, module proportions, and multi-tone wood palette across the floor plane in natural perspective. Editorial architectural photography, 24mm lens, soft natural shadows. (Conceptual AI visualization — verify final scale and finish against physical samples.)`;
  }

  function renderInRoomWorkshop() {
    const tabs = $("inroomSceneTabs");
    tabs.innerHTML = "";
    FLOOR_DATA.inroomScenes.forEach((sc) => {
      const btn = document.createElement("button");
      btn.className = `scene-pill ${state.inroomScene === sc.id ? "active" : ""}`;
      btn.textContent = state.lang === "zh" ? sc.nameZh : sc.nameEn;
      btn.addEventListener("click", () => {
        state.inroomScene = sc.id;
        renderInRoomWorkshop();
      });
      tabs.appendChild(btn);
    });

    const c = $("inroomPatternPreview");
    fillCanvasProportional(c, tileCache, 0.5);

    const scene = FLOOR_DATA.inroomScenes.find((s) => s.id === state.inroomScene);
    const [mw, mh] = ParquetRenderer.getPhysicalModuleMm(state);
    const title = state.mode === "blank"
      ? (state.lang === "zh" ? "自由创作曲线嵌花" : "Custom Blank Canvas Marquetry")
      : presetLabel(ParquetRenderer.getPreset(state.preset));
    $("inroomSceneLabel").textContent = state.lang === "zh" ? scene.nameZh : scene.nameEn;
    $("inroomRecipeSummary").textContent = `${title} · Grade ${state.grade} · ${mw}×${mh}mm`;
    $("inroomPromptBox").value = buildArchitecturalPrompt();
  }

  function updateCommerceAndDrawer() {
    const isCustom = state.mode === "blank";
    const p = ParquetRenderer.getPreset(state.preset);
    const wastePct = isCustom ? 18 : p.wastePct;
    const baseRange = isCustom ? [175, 320] : p.priceRangeM2;
    const basePanel = isCustom ? 199 : p.panelPrice;
    const [mw, mh] = ParquetRenderer.getPhysicalModuleMm(state);

    const gradeMult = state.grade === "AB" ? 1.08 : 1.0;
    const brassAdd = state.seam === "brass" ? 28 : 0;
    const lowM2 = Math.round(baseRange[0] * gradeMult + brassAdd);
    const highM2 = Math.round(baseRange[1] * gradeMult + brassAdd);

    $("dockM2Est").textContent = `~$${lowM2}–$${highM2}/m²*`;
    const panelPrice = basePanel + (state.seam === "brass" ? 20 : 0);
    $("dockPanelPrice").textContent = `~$${panelPrice}*`;
    $("tier2Price").textContent = `~$${panelPrice}*`;

    $("drawerSku").textContent = computeSku();
    $("drawerPatternLabel").textContent = isCustom
      ? (state.lang === "zh" ? `自由原创细木镶嵌 (${state.symmetry} 对称)` : `Bespoke Blank Canvas (${state.symmetry} Symmetry)`)
      : `${presetLabel(p)} · ${p.track === "marquetry" ? (state.lang === "zh" ? "超精细曲线细木镶嵌" : "Curved Art Marquetry") : (state.lang === "zh" ? "经典多层复合拼花" : "Classic Engineered Parquet")}`;
    $("drawerSpecLine").textContent = state.lang === "zh"
      ? `15mm 多层复合 (4mm 表板 · 参考值) · ${state.grade} 级 · ${mw}×${mh}mm`
      : `15mm Engineered (4mm Veneer · Ref.) · Grade ${state.grade} · ${mw}×${mh}mm`;

    // Sync mobile collapsible specs summary pill
    const scaleTag = state.scale === "compact" ? "S" : state.scale === "grand" ? "L" : "M";
    const seamTag = state.seam === "brass" ? (state.lang === "zh" ? "黄铜" : "Brass") : (state.lang === "zh" ? "倒角" : "Bevel");
    $("mobileControlsSummary").textContent = `${state.grade} · ${seamTag} · ${scaleTag}`;

    ensureTile();
    fillCanvasProportional($("drawerThumb"), tileCache, 112 / tileCache.width);

    const chipWrap = $("drawerSwatchChips");
    chipWrap.innerHTML = "";
    getActiveMaterialsList().forEach((m) => {
      const tag = document.createElement("span");
      tag.className = "swatch-tag";
      tag.innerHTML = `<i style="background:${m.hex}"></i>${matLabel(m)}`;
      chipWrap.appendChild(tag);
    });

    const netM2 = Math.max(10, state.netAreaM2);
    const wasteM2 = netM2 * (wastePct / 100);
    const atticM2 = 2.2;
    const totalM2 = netM2 + wasteM2 + atticM2;
    const fmt = (v) => state.unit === "m2" ? `${v.toFixed(1)} m²` : `${Math.round(v * 10.7639)} ft²`;

    $("unitSwitchBtn").textContent = state.unit === "m2" ? "m²" : "ft²";
    $("calcWasteLabel").textContent = state.lang === "zh"
      ? `推荐铺装损耗 (+${wastePct}%)`
      : `Pattern overage (+${wastePct}%)`;
    $("calcWasteOut").textContent = `+${fmt(wasteM2)}`;
    $("calcAtticOut").textContent = `+${fmt(atticM2)}`;
    $("calcTotalOut").textContent = fmt(totalM2);
    $("calcMoneyOut").textContent = `~$${Math.round(totalM2 * lowM2).toLocaleString()} – $${Math.round(totalM2 * highM2).toLocaleString()}*`;

    updateDestNote();
  }

  function updateDestNote() {
    const dest = $("destSelect").value;
    const box = $("destNoteBox");
    const zh = state.lang === "zh";
    if (dest === "us") {
      box.classList.remove("hidden");
      box.textContent = zh
        ? "美区提示：中国产多层复合木地板出口美国适用较高 AD/CVD 与 301 关税，提交后我们将单独核查可用税率路线或转产排期。"
        : "US Notice: Engineered multi-layer wood flooring from China carries elevated US AD/CVD & Section 301 duties. Our team will review tariff-compliant routing prior to quoting.";
    } else if (dest === "eu") {
      box.classList.remove("hidden");
      box.textContent = zh
        ? "欧盟提示：2025/07 起欧盟对华多层木地板征收 21.3%–36.1% 反倾销税；报价单将按项目艺术拼花等级为您核算透明到门总价。"
        : "EU Notice: Definitive EU anti-dumping duties (21.3%–36.1%, Reg. 2025/1342) apply to Chinese multilayered wood flooring; we provide transparent landed quotes.";
    } else if (dest === "au") {
      box.classList.remove("hidden");
      box.textContent = zh
        ? "澳洲优势航线：可出具 ChAFTA 中澳自贸原产地证享受 0% 基础关税，海运门到门成熟快捷。"
        : "Australia Route: Eligible for 0% customs duty under ChAFTA Certificate of Origin with established door-to-door LCL shipping.";
    } else {
      box.classList.add("hidden");
    }
  }

  function updateAll() {
    applyI18n();
    const p = ParquetRenderer.getPreset(state.preset);
    $("chevronAnglePill").classList.toggle("hidden", state.mode === "blank" || !p.supportsAngle);
    $("gradeToggle").querySelectorAll(".m-opt").forEach((b) => b.classList.toggle("active", b.dataset.grade === state.grade));
    $("seamToggle").querySelectorAll(".m-opt").forEach((b) => b.classList.toggle("active", b.dataset.seam === state.seam));
    $("scaleToggle").querySelectorAll(".m-opt").forEach((b) => b.classList.toggle("active", b.dataset.scale === state.scale));
    $("angleToggle").querySelectorAll(".m-opt").forEach((b) => b.classList.toggle("active", Number(b.dataset.angle) === state.chevronAngle));
    $("rulerToggleBtn").classList.toggle("active", state.showRuler);
    $("drawCurveBtn").classList.toggle("active", state.drawCurveMode);
    $("snapEdgeBtn").classList.toggle("active", state.snapEdge);
    $("snapDiagBtn").classList.toggle("active", state.snapDiag);
    $("symmetryToggle").querySelectorAll(".sym-opt").forEach((b) => b.classList.toggle("active", b.dataset.sym === state.symmetry));
    renderPresetRail();
    renderBlankElementGrid();
    renderSwatches();
    renderMainView();
    updateCommerceAndDrawer();
  }

  // Convert pointer event to normalized [0..1, 0..1] inside the Unit module box
  function getNormCanvasPoint(e) {
    if (!unitBoxRect) return null;
    const c = $("floorCanvas");
    const rect = c.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (c.width / rect.width);
    const py = (e.clientY - rect.top) * (c.height / rect.height);
    const { boxX, boxY, boxW, boxH } = unitBoxRect;
    if (px < boxX - 18 || px > boxX + boxW + 18 || py < boxY - 18 || py > boxY + boxH + 18) return null;
    return {
      nx: Math.max(0, Math.min(1, (px - boxX) / boxW)),
      ny: Math.max(0, Math.min(1, (py - boxY) / boxH))
    };
  }

  function applySnapping(nx, ny) {
    let x = nx, y = ny;
    const th = 0.032;
    if (state.snapEdge) {
      if (Math.abs(x) < th) x = 0;
      else if (Math.abs(x - 0.5) < th) x = 0.5;
      else if (Math.abs(x - 1) < th) x = 1;
      if (Math.abs(y) < th) y = 0;
      else if (Math.abs(y - 0.5) < th) y = 0.5;
      else if (Math.abs(y - 1) < th) y = 1;
    }
    if (state.snapDiag) {
      if (Math.abs(x - y) < th) {
        const avg = (x + y) * 0.5;
        x = avg; y = avg;
      } else if (Math.abs(x + y - 1) < th) {
        const d = (x + y - 1) * 0.5;
        x -= d; y -= d;
      }
    }
    return { x, y };
  }

  function hitTestUnit(nx, ny) {
    if (!hitCache) hitCache = ParquetRenderer.buildSeamlessTile(state, 320, "hit");
    const hx = Math.max(0, Math.min(hitCache.width - 1, Math.floor(nx * hitCache.width)));
    const hy = Math.max(0, Math.min(hitCache.height - 1, Math.floor(ny * hitCache.height)));
    return hitCache.getContext("2d").getImageData(hx, hy, 1, 1).data[0];
  }

  function downloadCanvas(canvas, filename) {
    const a = document.createElement("a");
    a.download = filename;
    a.href = canvas.toDataURL("image/png");
    a.click();
  }

  function openExportModal() {
    hideToast();
    $("exportModal").classList.remove("hidden");
    const dPrev = ParquetRenderer.buildSeamlessTile(state, 320, "albedo");
    const bPrev = ParquetRenderer.buildSeamlessTile(state, 320, "bump");
    fillCanvasProportional($("expDiffusePrev"), dPrev, 220 / dPrev.width);
    fillCanvasProportional($("expBumpPrev"), bPrev, 220 / bPrev.width);

    const tileMmW = ParquetRenderer.getRepeatTileMm(state);
    const tileMmH = Math.round(tileMmW * (dPrev.height / dPrev.width));
    $("exportPhysNote").textContent = state.lang === "zh"
      ? `无缝重复物理尺寸：${tileMmW} × ${tileMmH} mm · 直接拖入 3D 渲染器使用。`
      : `Physical seamless repeat: ${tileMmW} × ${tileMmH} mm · Ready for instant drag-and-drop.`;
  }

  function openPrintableSpecCard() {
    const isCustom = state.mode === "blank";
    const p = ParquetRenderer.getPreset(state.preset);
    const [mw, mh] = ParquetRenderer.getPhysicalModuleMm(state);
    const sku = computeSku();
    const img = ParquetRenderer.buildSeamlessTile(state, 640, "albedo").toDataURL("image/png");
    const matsDesc = getActiveMaterialsList().map((m) => m.nameEn).join(" · ");

    const w = window.open("", "_blank");
    if (!w) {
      showToast(state.lang === "zh" ? "请允许弹窗以打开规格卡" : "Please allow popups to open Spec Card");
      return;
    }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${sku} Spec Card</title>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;max-width:820px;margin:0 auto;padding:36px;color:#1c1814;line-height:1.55}
  .top{display:flex;justify-content:space-between;border-bottom:2px solid #1c1814;padding-bottom:14px;margin-bottom:24px}
  .hero{display:grid;grid-template-columns:260px 1fr;gap:24px;margin-bottom:24px}
  .hero img{width:260px;height:260px;border:1px solid #ddd;border-radius:6px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  td{padding:7px 4px;border-bottom:1px solid #e7e1d7}
  td:first-child{color:#6f665d;width:165px}
  @media print{.np{display:none}}
</style></head><body>
  <div class="top">
    <div><strong style="font-size:20px;letter-spacing:.12em">${BRAND.name}</strong><div style="font-size:12px;color:#6f665d">Architectural Flooring Spec Sheet (Internal Demo Draft · Pending Factory Verification)</div></div>
    <div style="text-align:right"><code style="color:#8f6d37;font-size:13px">${sku}</code><br><button class="np" onclick="window.print()" style="margin-top:6px;padding:4px 10px;cursor:pointer">Print / Save PDF</button></div>
  </div>
  <div class="hero">
    <img src="${img}" alt="Pattern"/>
    <table>
      <tr><td>Pattern</td><td><strong>${isCustom ? `Bespoke Blank Canvas (${state.symmetry})` : `${p.nameEn} (${p.nameZh})`}</strong></td></tr>
      <tr><td>Construction (Ref.)</td><td>15mm Engineered Multi-layer Parquet (4mm Veneer · Reference Spec Pending Factory Lock-In)</td></tr>
      <tr><td>Wood Grade</td><td><strong>Grade ${state.grade}</strong> (${state.grade === "AB" ? "Prime Clean / Minimal Knots" : "Natural Character / Expressive Knots & Tone"})</td></tr>
      <tr><td>Module / Plank Size</td><td>${mw} × ${mh} × 15 mm (Ref.) · Seam: ${state.seam === "brass" ? "2mm Brushed Brass" : "0.8mm Micro-Bevel"}</td></tr>
      <tr><td>Illustrative Palette</td><td>${matsDesc} (Pending Factory Stock Verification)</td></tr>
      <tr><td>Recommended Overage</td><td>+${isCustom ? 18 : p.wastePct}% cutting waste + 1 unopened box same-lot Attic Stock (~2.2 m² est.)</td></tr>
      <tr><td>Site Protocol</td><td>Supply only. Acclimate 48–72h at 30–50% RH; maintain 10–15mm perimeter expansion gap.</td></tr>
    </table>
  </div>
</body></html>`);
    w.document.close();
  }

  function showReceipt(title, desc, obj) {
    hideToast();
    $("receiptTitle").textContent = title;
    $("receiptDesc").textContent = desc;
    $("receiptJson").textContent = JSON.stringify(obj, null, 2);
    $("receiptModal").classList.remove("hidden");
  }

  function bindEvents() {
    // Mode switch (Presets | Blank Canvas)
    document.querySelectorAll(".mode-tab").forEach((tab) => {
      tab.addEventListener("click", () => setMode(tab.dataset.mode));
    });

    // View switch (Unit / Full Floor / In-Room)
    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.dataset.view));
    });

    // Blank Canvas Tool Buttons
    $("drawCurveBtn").addEventListener("click", () => {
      state.drawCurveMode = !state.drawCurveMode;
      if (state.drawCurveMode && state.view !== "unit") setView("unit");
      state.selectedElId = null;
      updateAll();
      if (state.drawCurveMode) {
        showToast(state.lang === "zh" ? "在画布上按住拖动即可画出对称曲线木嵌花" : "Click & drag on the panel to draw symmetrical marquetry curves");
      }
    });

    $("autoSketchBtn").addEventListener("click", () => {
      pushUndo();
      const sk = FLOOR_DATA.autoSketches[sketchIdx % FLOOR_DATA.autoSketches.length];
      sketchIdx++;
      state.symmetry = sk.symmetry;
      state.palette.ground = sk.ground;
      state.customElements = sk.elements.map((e) => ({ ...e }));
      state.selectedElId = state.customElements.length - 1;
      state.drawCurveMode = false;
      if (state.view !== "unit") setView("unit");
      dirty = true;
      updateAll();
      showToast(state.lang === "zh" ? `已生成可编辑起稿：${sk.name}（点击任意元素可拖动/换木色）` : `Loaded editable starter: ${sk.name} — drag or recolor any piece`);
    });

    $("symmetryToggle").querySelectorAll(".sym-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.symmetry = btn.dataset.sym;
        dirty = true;
        updateAll();
      });
    });

    $("snapEdgeBtn").addEventListener("click", () => {
      state.snapEdge = !state.snapEdge;
      updateAll();
    });

    $("snapDiagBtn").addEventListener("click", () => {
      state.snapDiag = !state.snapDiag;
      updateAll();
    });

    $("undoBtn").addEventListener("click", () => {
      if (undoStack.length === 0) return;
      state.customElements = JSON.parse(undoStack.pop());
      state.selectedElId = null;
      dirty = true;
      updateAll();
    });

    $("clearCanvasBtn").addEventListener("click", () => {
      if (state.customElements.length === 0) return;
      pushUndo();
      state.customElements = [];
      state.selectedElId = null;
      dirty = true;
      updateAll();
    });

    // Selected-Element Inspector Controls
    const modifySel = (fn) => {
      if (state.selectedElId === null || !state.customElements[state.selectedElId]) return;
      pushUndo();
      fn(state.customElements[state.selectedElId]);
      dirty = true;
      updateAll();
    };

    $("selScaleDown").addEventListener("click", () => modifySel((el) => { el.scale = Math.max(0.3, +(el.scale - 0.12).toFixed(2)); }));
    $("selScaleUp").addEventListener("click", () => modifySel((el) => { el.scale = Math.min(2.4, +(el.scale + 0.12).toFixed(2)); }));
    $("selRotLeft").addEventListener("click", () => modifySel((el) => { el.rot = ((el.rot || 0) - 15 + 360) % 360; }));
    $("selRotRight").addEventListener("click", () => modifySel((el) => { el.rot = ((el.rot || 0) + 15) % 360; }));
    $("selGrainBtn").addEventListener("click", () => modifySel((el) => { el.grainRot = ((el.grainRot || 0) + 45) % 180; }));
    $("selAlignCorner").addEventListener("click", () => modifySel((el) => { el.x = 0; el.y = 0; }));
    $("selAlignDiag").addEventListener("click", () => modifySel((el) => { const m = (el.x + el.y) * 0.5; el.x = m; el.y = m; }));
    $("selAlignCenter").addEventListener("click", () => modifySel((el) => { el.x = 0.5; el.y = 0.5; }));
    $("selDupBtn").addEventListener("click", () => {
      if (state.selectedElId === null || !state.customElements[state.selectedElId]) return;
      pushUndo();
      const copy = JSON.parse(JSON.stringify(state.customElements[state.selectedElId]));
      copy.x = Math.min(0.92, copy.x + 0.06);
      copy.y = Math.min(0.92, copy.y + 0.06);
      state.customElements.push(copy);
      state.selectedElId = state.customElements.length - 1;
      dirty = true;
      updateAll();
    });
    $("selDelBtn").addEventListener("click", () => {
      if (state.selectedElId === null) return;
      pushUndo();
      state.customElements.splice(state.selectedElId, 1);
      state.selectedElId = null;
      dirty = true;
      updateAll();
    });

    // Interactive Canvas Pointer Events (Select / Drag / Freehand Draw Curve)
    const canvas = $("floorCanvas");

    canvas.addEventListener("pointerdown", (e) => {
      if (state.view !== "unit" || !unitBoxRect) return;
      const pt = getNormCanvasPoint(e);
      if (!pt) return;

      // Preset mode: click zone to select material slot
      if (state.mode === "presets") {
        const hit = hitTestUnit(pt.nx, pt.ny);
        const slotMap = { 1: "ground", 2: "motif", 3: "accent", 4: "trim" };
        const picked = slotMap[hit];
        if (picked) {
          state.activeSlot = picked;
          renderSwatches();
          showToast(state.lang === "zh" ? `已选中区域，点击下方木色替换` : `Zone selected — pick a wood swatch below`);
        }
        return;
      }

      // Blank Canvas: Draw Curve mode
      if (state.drawCurveMode) {
        canvas.setPointerCapture(e.pointerId);
        state.liveStroke = [[pt.nx, pt.ny]];
        renderMainView();
        return;
      }

      // Blank Canvas: Hit test & drag element (supports 1x, 4x, and 8x radial symmetry cleanly!)
      const hitIdx = hitTestUnit(pt.nx, pt.ny);
      if (hitIdx > 0 && state.customElements[hitIdx - 1]) {
        const idx = hitIdx - 1;
        state.selectedElId = idx;
        const el = state.customElements[idx];
        const copies = state.symmetry === "1x"
          ? [{ x: el.x, y: el.y, sx: 1, sy: 1, swap: false }]
          : state.symmetry === "4x"
            ? [
                { x: el.x, y: el.y, sx: 1, sy: 1, swap: false },
                { x: 1 - el.x, y: el.y, sx: -1, sy: 1, swap: false },
                { x: el.x, y: 1 - el.y, sx: 1, sy: -1, swap: false },
                { x: 1 - el.x, y: 1 - el.y, sx: -1, sy: -1, swap: false }
              ]
            : [
                { x: el.x, y: el.y, sx: 1, sy: 1, swap: false },
                { x: 1 - el.x, y: el.y, sx: -1, sy: 1, swap: false },
                { x: el.x, y: 1 - el.y, sx: 1, sy: -1, swap: false },
                { x: 1 - el.x, y: 1 - el.y, sx: -1, sy: -1, swap: false },
                { x: el.y, y: el.x, sx: 1, sy: 1, swap: true },
                { x: 1 - el.y, y: el.x, sx: -1, sy: 1, swap: true },
                { x: el.y, y: 1 - el.x, sx: 1, sy: -1, swap: true },
                { x: 1 - el.y, y: 1 - el.x, sx: -1, sy: -1, swap: true }
              ];
        let best = copies[0];
        let bestDist = Infinity;
        copies.forEach((cp) => {
          const d = Math.hypot(cp.x - pt.nx, cp.y - pt.ny);
          if (d < bestDist) { bestDist = d; best = cp; }
        });
        dragCopy = { sx: best.sx, sy: best.sy, swap: best.swap };
        const ux = dragCopy.sx === -1 ? 1 - pt.nx : pt.nx;
        const uy = dragCopy.sy === -1 ? 1 - pt.ny : pt.ny;
        const tx = dragCopy.swap ? uy : ux;
        const ty = dragCopy.swap ? ux : uy;
        pushUndo();
        draggingEl = true;
        dragOffset = { x: el.x - tx, y: el.y - ty };
        canvas.setPointerCapture(e.pointerId);
        renderSwatches();
        renderMainView();
      } else {
        state.selectedElId = null;
        renderSwatches();
        renderMainView();
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      if (state.mode !== "blank" || state.view !== "unit") return;
      const pt = getNormCanvasPoint(e);
      if (!pt) return;

      if (state.drawCurveMode && state.liveStroke) {
        const last = state.liveStroke[state.liveStroke.length - 1];
        if (Math.hypot(pt.nx - last[0], pt.ny - last[1]) > 0.014) {
          state.liveStroke.push([pt.nx, pt.ny]);
          renderMainView();
        }
        return;
      }

      if (draggingEl && state.selectedElId !== null && state.customElements[state.selectedElId]) {
        const el = state.customElements[state.selectedElId];
        const ux = dragCopy.sx === -1 ? 1 - pt.nx : pt.nx;
        const uy = dragCopy.sy === -1 ? 1 - pt.ny : pt.ny;
        const tx = dragCopy.swap ? uy : ux;
        const ty = dragCopy.swap ? ux : uy;
        const snapped = applySnapping(
          Math.max(0, Math.min(1, tx + dragOffset.x)),
          Math.max(0, Math.min(1, ty + dragOffset.y))
        );
        el.x = snapped.x;
        el.y = snapped.y;
        dirty = true;
        renderMainView();
      }
    });

    const finishPointer = () => {
      if (state.drawCurveMode && state.liveStroke) {
        if (state.liveStroke.length >= 3) {
          pushUndo();
          // Compute centroid so the curve can be moved/scaled/rotated cleanly afterwards!
          let cx = 0, cy = 0;
          state.liveStroke.forEach(([x, y]) => { cx += x; cy += y; });
          cx /= state.liveStroke.length;
          cy /= state.liveStroke.length;
          const first = state.liveStroke[0];
          const last = state.liveStroke[state.liveStroke.length - 1];
          const closed = Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.075 && state.liveStroke.length > 6;
          const relPts = state.liveStroke.map(([x, y]) => [x - cx, y - cy]);
          state.customElements.push({
            type: "curve",
            x: cx,
            y: cy,
            scale: 1.0,
            rot: 0,
            grainRot: 0,
            closed,
            pts: relPts,
            mat: state.activeBrushMat
          });
          state.selectedElId = state.customElements.length - 1;
          dirty = true;
        }
        state.liveStroke = null;
        updateAll();
      }
      if (draggingEl) {
        draggingEl = false;
        dirty = true;
        updateAll();
      }
    };

    canvas.addEventListener("pointerup", finishPointer);
    canvas.addEventListener("pointercancel", finishPointer);

    // Keyboard shortcuts (Escape closes modals/drawer; Undo & Delete in Blank Canvas)
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        $("receiptModal").classList.add("hidden");
        $("exportModal").classList.add("hidden");
        $("drawerBackdrop").classList.add("hidden");
        return;
      }
      if (state.mode !== "blank" || document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        $("undoBtn").click();
      } else if ((e.key === "Backspace" || e.key === "Delete") && state.selectedElId !== null) {
        e.preventDefault();
        $("selDelBtn").click();
      }
    });

    // Blank Canvas Ground vs Selected Piece target tabs
    $("blankTargetGroundBtn").addEventListener("click", () => {
      state.selectedElId = null;
      renderSwatches();
      renderMainView();
    });
    $("blankTargetPieceBtn").addEventListener("click", () => {
      if (state.selectedElId === null && state.customElements.length > 0) {
        state.selectedElId = state.customElements.length - 1;
        renderSwatches();
        renderMainView();
      }
    });

    // Live hashchange support so pasted share links re-hydrate immediately without reload
    window.addEventListener("hashchange", () => {
      loadFromHash();
      dirty = true;
      if (state.mode === "blank") setMode("blank");
      else {
        $("presetRailBody").classList.remove("hidden");
        $("blankRailBody").classList.add("hidden");
        document.querySelectorAll(".mode-tab").forEach((t) => {
          const on = t.dataset.mode === "presets";
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
        updateAll();
      }
    });

    // Mobile collapsible micro-controls toggle (P0-1)
    $("mobileControlsToggle").addEventListener("click", () => {
      const panel = $("microControls");
      const open = panel.classList.toggle("mobile-open");
      $("mobileControlsToggle").setAttribute("aria-expanded", open ? "true" : "false");
    });

    // Rail collapse
    $("railCollapseBtn").addEventListener("click", () => {
      const rail = $("presetRail");
      rail.classList.toggle("collapsed");
      $("railCollapseBtn").textContent = rail.classList.contains("collapsed") ? "›" : "‹";
    });

    // 3 Essential Controls
    $("gradeToggle").querySelectorAll(".m-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.grade = btn.dataset.grade;
        $("gradeToggle").querySelectorAll(".m-opt").forEach((b) => b.classList.toggle("active", b === btn));
        dirty = true;
        updateAll();
      });
    });

    $("seamToggle").querySelectorAll(".m-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.seam = btn.dataset.seam;
        $("seamToggle").querySelectorAll(".m-opt").forEach((b) => b.classList.toggle("active", b === btn));
        dirty = true;
        updateAll();
      });
    });

    $("scaleToggle").querySelectorAll(".m-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.scale = btn.dataset.scale;
        $("scaleToggle").querySelectorAll(".m-opt").forEach((b) => b.classList.toggle("active", b === btn));
        updateAll();
      });
    });

    $("angleToggle").querySelectorAll(".m-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.chevronAngle = Number(btn.dataset.angle);
        $("angleToggle").querySelectorAll(".m-opt").forEach((b) => b.classList.toggle("active", b === btn));
        dirty = true;
        updateAll();
      });
    });

    $("rulerToggleBtn").addEventListener("click", () => {
      state.showRuler = !state.showRuler;
      $("rulerToggleBtn").classList.toggle("active", state.showRuler);
      renderMainView();
    });

    $("shufflePaletteBtn").addEventListener("click", () => {
      if (state.mode === "blank") {
        $("autoSketchBtn").click();
        return;
      }
      paletteIdx = (paletteIdx + 1) % FLOOR_DATA.curatedPalettes.length;
      state.palette = { ...FLOOR_DATA.curatedPalettes[paletteIdx] };
      state.seed = Math.floor(Math.random() * 80000) + 1000;
      dirty = true;
      updateAll();
      showToast(state.lang === "zh" ? "已切换精选高级木色组合" : "Applied curated wood palette");
    });

    document.querySelectorAll(".slot-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.activeSlot = tab.dataset.slot;
        renderSwatches();
      });
    });

    $("themeToggleBtn").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", state.theme);
      renderMainView();
    });

    $("langToggleBtn").addEventListener("click", () => {
      state.lang = state.lang === "en" ? "zh" : "en";
      updateAll();
    });

    $("shareBtn").addEventListener("click", () => {
      const url = encodeShareUrl();
      navigator.clipboard?.writeText(url).catch(() => {});
      showToast(state.lang === "zh" ? "已复制可复原方案的分享链接" : "Shareable design link copied");
    });

    $("inroomDownloadBtn").addEventListener("click", () => {
      const hi = ParquetRenderer.buildSeamlessTile(state, 1600, "albedo");
      downloadCanvas(hi, `${computeSku()}_pattern_1600px.png`);
      showToast(state.lang === "zh" ? "已导出 1600px 纯净拼花图" : "Downloaded 1600px seamless pattern PNG");
    });

    $("inroomCopyPromptBtn").addEventListener("click", () => {
      navigator.clipboard?.writeText($("inroomPromptBox").value).catch(() => {});
      showToast(state.lang === "zh" ? "已复制建筑摄影 Prompt，可直接粘贴到 Flow / Midjourney" : "Architectural prompt copied for Flow / Midjourney");
    });

    $("makeItRealBtn").addEventListener("click", () => {
      hideToast();
      updateCommerceAndDrawer();
      $("drawerBackdrop").classList.remove("hidden");
    });
    $("closeDrawerBtn").addEventListener("click", () => $("drawerBackdrop").classList.add("hidden"));
    $("drawerBackdrop").addEventListener("click", (e) => {
      if (e.target === $("drawerBackdrop")) $("drawerBackdrop").classList.add("hidden");
    });

    $("drawerCopySku").addEventListener("click", () => {
      const sku = computeSku();
      navigator.clipboard?.writeText(sku).catch(() => {});
      showToast(`${state.lang === "zh" ? "已复制编号" : "Copied SKU"}: ${sku}`);
    });

    $("netAreaInput").addEventListener("input", (e) => {
      const v = Math.max(5, Number(e.target.value) || 0);
      state.netAreaM2 = state.unit === "m2" ? v : v / 10.7639;
      updateCommerceAndDrawer();
    });

    $("unitSwitchBtn").addEventListener("click", () => {
      state.unit = state.unit === "m2" ? "ft2" : "m2";
      $("netAreaInput").value = state.unit === "m2"
        ? Math.round(state.netAreaM2)
        : Math.round(state.netAreaM2 * 10.7639);
      updateCommerceAndDrawer();
    });

    $("destSelect").addEventListener("change", updateDestNote);

    $("buySwatchBtn").addEventListener("click", () => {
      showReceipt(
        state.lang === "zh" ? "色卡申请草稿（本地演示 · 未扣款）" : "Swatch Box Demo Payload (Not Submitted)",
        state.lang === "zh" ? "内部演示模式：未接入真实支付与后端提交。以下 JSON 仅供流程评审与工厂核价：" : "Internal demo mode: no order placed and no payment collected. Local JSON payload for review:",
        {
          status: "LOCAL_DEMO_NOT_SUBMITTED",
          tier: "MATERIAL_SWATCH_BOX_DRAFT",
          priceEstimateUSD_Unverified: 85,
          sku: computeSku(),
          shareUrl: encodeShareUrl(),
          gradeReferenceCard: "AB vs ABCD",
          illustrativePalette: getActiveMaterialsList().map((m) => m.nameEn)
        }
      );
    });

    $("buyPanelBtn").addEventListener("click", () => {
      const isCustom = state.mode === "blank";
      const p = ParquetRenderer.getPreset(state.preset);
      const [mw, mh] = ParquetRenderer.getPhysicalModuleMm(state);
      showReceipt(
        state.lang === "zh" ? "1:1 样板申请草稿（本地演示 · 未扣款）" : "1:1 Panel Demo Payload (Not Submitted)",
        state.lang === "zh" ? "内部演示模式：未接入真实支付与后端提交，样板尺寸与打样费待常州工厂实盘确认：" : "Internal demo mode: no order placed and no payment collected. Sample dimensions & cost pending factory verification:",
        {
          status: "LOCAL_DEMO_NOT_SUBMITTED",
          tier: "PATTERN_SAMPLE_PANEL_DRAFT",
          priceEstimateUSD_Unverified: (isCustom ? 199 : p.panelPrice) + (state.seam === "brass" ? 20 : 0),
          sku: computeSku(),
          mode: state.mode,
          moduleMmRef: `${mw}x${mh}`,
          grade: state.grade,
          seam: state.seam,
          shareUrl: encodeShareUrl()
        }
      );
    });

    $("projectQuoteForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const contactVal = $("contactInput").value.trim();
      const errEl = $("contactError");
      if (!isValidContact(contactVal)) {
        errEl.textContent = state.lang === "zh"
          ? "请输入有效的邮箱、含区号手机号/WhatsApp（至少7位数字）或微信号（6–20位字母开头）。"
          : "Please enter a valid email, phone/WhatsApp (7+ digits), or WeChat ID (6–20 chars starting with a letter).";
        errEl.classList.remove("hidden");
        $("contactInput").focus();
        return;
      }
      errEl.classList.add("hidden");

      const isCustom = state.mode === "blank";
      const wastePct = isCustom ? 18 : ParquetRenderer.getPreset(state.preset).wastePct;
      const [mw, mh] = ParquetRenderer.getPhysicalModuleMm(state);
      const totalM2 = +(state.netAreaM2 * (1 + wastePct / 100) + 2.2).toFixed(1);
      showReceipt(
        state.lang === "zh" ? "项目询价配置草稿（本地演示 · 未提交）" : "Project Quote Demo Payload (Not Submitted)",
        state.lang === "zh" ? "仅本地演示输出：未上传联系方式，未生成真实报价单。可复制以下 JSON 供常州工厂核算实盘：" : "Local demo output only — contact was not sent to any server and no live quote was submitted. Copy JSON for factory review:",
        {
          status: "LOCAL_DEMO_NOT_SUBMITTED",
          tier: "PROJECT_QUOTE_SPEC_DRAFT",
          sku: computeSku(),
          shareUrl: encodeShareUrl(),
          mode: state.mode,
          moduleMmRef: `${mw}x${mh}`,
          symmetry: state.mode === "blank" ? state.symmetry : undefined,
          grade: state.grade,
          seam: state.seam,
          destination: $("destSelect").value.toUpperCase(),
          role: $("roleSelect").value,
          contact: contactVal,
          bespokeArtworkRequest: $("bespokeArtCheck").checked || isCustom,
          netAreaM2: +state.netAreaM2.toFixed(1),
          wastePct,
          atticStockM2_Est: 2.2,
          recommendedTotalM2: totalM2
        }
      );
    });

    $("contactInput").addEventListener("input", () => {
      $("contactError").classList.add("hidden");
    });

    $("exportBtn").addEventListener("click", openExportModal);
    $("closeExportBtn").addEventListener("click", () => $("exportModal").classList.add("hidden"));
    $("exportModal").addEventListener("click", (e) => {
      if (e.target === $("exportModal")) $("exportModal").classList.add("hidden");
    });

    $("dlFreeDiffuseBtn").addEventListener("click", () => {
      downloadCanvas(ParquetRenderer.buildSeamlessTile(state, 1024, "albedo"), `${computeSku()}_diffuse_1024.png`);
      showToast(state.lang === "zh" ? "已下载 1024px 无缝 Diffuse 贴图" : "Downloaded 1024px seamless Diffuse PNG");
    });

    $("pbrGateForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = $("pbrEmailInput").value.trim();
      const err = $("pbrEmailError");
      if (!isValidEmail(email)) {
        err.textContent = state.lang === "zh"
          ? "请输入有效的邮箱格式（如 studio@example.com）以预览本地解锁。"
          : "Please enter a valid email format (e.g. studio@example.com) to preview local unlock.";
        err.classList.remove("hidden");
        $("pbrEmailInput").focus();
        return;
      }
      err.classList.add("hidden");
      state.pbrUnlocked = true;
      $("pbrUnlockedRow").classList.remove("hidden");
      showToast(state.lang === "zh" ? "本地演示解锁成功（未收集或上传邮箱）" : "Local demo unlock active (no email stored or sent)");
    });

    $("pbrEmailInput").addEventListener("input", () => {
      $("pbrEmailError").classList.add("hidden");
    });

    $("dl2kDiffuseBtn").addEventListener("click", () => {
      downloadCanvas(ParquetRenderer.buildSeamlessTile(state, 2048, "albedo"), `${computeSku()}_diffuse_2048.png`);
    });
    $("dl2kBumpBtn").addEventListener("click", () => {
      downloadCanvas(ParquetRenderer.buildSeamlessTile(state, 2048, "bump"), `${computeSku()}_bump_2048.png`);
    });
    $("openSpecCardBtn").addEventListener("click", openPrintableSpecCard);

    const closeRec = () => $("receiptModal").classList.add("hidden");
    $("closeReceiptBtn").addEventListener("click", closeRec);
    $("doneReceiptBtn").addEventListener("click", closeRec);
    $("receiptModal").addEventListener("click", (e) => {
      if (e.target === $("receiptModal")) closeRec();
    });
    $("copyReceiptBtn").addEventListener("click", () => {
      navigator.clipboard?.writeText($("receiptJson").textContent).catch(() => {});
      showToast(state.lang === "zh" ? "已复制 JSON 配置" : "Copied JSON payload");
    });

    window.addEventListener("resize", () => {
      if (state.view !== "inroom") renderMainView();
    });
  }

  // Init & Preload Real Photographic Wood Veneer & Brass Scans
  loadFromHash();
  bindEvents();
  ParquetRenderer.loadTextures(() => {
    dirty = true;
    updateAll();
  });
  if (state.mode === "blank") setMode("blank");
  else updateAll();
})();
