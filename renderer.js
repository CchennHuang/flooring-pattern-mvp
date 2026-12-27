/* Ultra-Fine Curved Wood Marquetry & Architectural Parquet Renderer (PRD v1.1) */

const ParquetRenderer = (() => {
  // Real Photographic Wood Veneer & Brushed Brass Texture Bank (9 Distinct Species & Metal Scans)
  const TEXTURE_URLS = {
    oak: "textures/oak_ab.jpg",
    oak_abcd: "textures/oak_abcd.jpg",
    nordic: "textures/nordic_oak.jpg",
    ash_rift: "textures/ash_rift.jpg",
    smoked: "textures/smoked_oak.jpg",
    teak: "textures/teak.jpg",
    walnut: "textures/walnut.jpg",
    wenge: "textures/wenge.jpg",
    brass: "textures/brass.jpg"
  };

  const rawTextures = {};
  const bakedVeneerCache = new Map();
  const bakedPatternCache = new WeakMap(); // ctx -> Map(key -> CanvasPattern)
  const bakedBumpCache = new Map();
  let texturesReady = false;
  let onReadyCallback = null;

  function loadTextures(cb) {
    onReadyCallback = cb;
    const keys = Object.keys(TEXTURE_URLS);
    let loaded = 0;
    keys.forEach((k) => {
      const img = new Image();
      img.onload = () => {
        rawTextures[k] = img;
        loaded++;
        if (loaded === keys.length) {
          texturesReady = true;
          bakedVeneerCache.clear();
          bakedBumpCache.clear();
          if (onReadyCallback) onReadyCallback();
        }
      };
      img.onerror = () => {
        loaded++;
        if (loaded === keys.length && onReadyCallback) onReadyCallback();
      };
      img.src = TEXTURE_URLS[k];
    });
  }

  // Convert a raw texture crop into a 100% seamlessly tileable 768x768 veneer slab (zero repeat seams!)
  function makeSeamlessTile(srcCanvas) {
    const S = srcCanvas.width;
    const half = S >> 1;
    const out = document.createElement("canvas");
    out.width = S;
    out.height = S;
    const octx = out.getContext("2d");

    // Step 1: Offset by (half, half) so original hard edges move to the center
    octx.drawImage(srcCanvas, half, half, half, half, 0, 0, half, half);
    octx.drawImage(srcCanvas, 0, half, half, half, half, 0, half, half);
    octx.drawImage(srcCanvas, half, 0, half, half, 0, half, half, half);
    octx.drawImage(srcCanvas, 0, 0, half, half, half, half, half, half);

    // Step 2: Feather-blend the original continuous center over the shifted seams using a smooth diamond/radial mask
    const patch = document.createElement("canvas");
    patch.width = S;
    patch.height = S;
    const pctx = patch.getContext("2d");
    pctx.drawImage(srcCanvas, 0, 0, S, S);

    // Soft alpha feather mask (1 in center, 0 at borders)
    pctx.globalCompositeOperation = "destination-in";
    const rad = pctx.createRadialGradient(half, half, S * 0.16, half, half, S * 0.5);
    rad.addColorStop(0, "rgba(0,0,0,1)");
    rad.addColorStop(0.62, "rgba(0,0,0,0.88)");
    rad.addColorStop(1, "rgba(0,0,0,0)");
    pctx.fillStyle = rad;
    pctx.fillRect(0, 0, S, S);

    octx.drawImage(patch, 0, 0);
    return out;
  }

  // Pre-bake a crisp, seamlessly-tiling, species-differentiated wood veneer or brushed metal slab (768x768)
  function getBakedVeneer(material, grade) {
    const key = `${material.id}_${grade}`;
    if (bakedVeneerCache.has(key)) return bakedVeneerCache.get(key);

    const baseKey = material.texBase || "oak";
    const useDirectAbcd = grade === "ABCD" && !material.isMetal && baseKey === "oak";
    const img = useDirectAbcd ? (rawTextures.oak_abcd || rawTextures.oak) : rawTextures[baseKey];
    if (!img) return null;

    const S = 768;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const ctx = c.getContext("2d");

    // Species-specific crop & scale so different species NEVER share identical cathedral grain!
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const crop = material.crop || [0, 0, 1, 1]; // [sxFrac, syFrac, swFrac, shFrac]
    const sx = Math.round(crop[0] * iw);
    const sy = Math.round(crop[1] * ih);
    const sw = Math.max(64, Math.round(crop[2] * iw));
    const sh = Math.max(64, Math.round(crop[3] * ih));

    const bright = material.bright ?? 1.0;
    const sat = material.sat ?? 1.0;
    const contrast = material.contrast ?? (grade === "ABCD" && !material.isMetal ? 1.12 : 1.06);
    ctx.filter = `brightness(${bright}) saturate(${sat}) contrast(${contrast})`;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, S, S);
    ctx.filter = "none";

    // For non-oak woods in ABCD grade, transfer authentic swirling knot/character micro-contrast from oak_abcd.jpg
    if (grade === "ABCD" && !material.isMetal && !useDirectAbcd && rawTextures.oak_abcd) {
      ctx.save();
      ctx.globalCompositeOperation = "soft-light";
      ctx.globalAlpha = baseKey === "nordic" || baseKey === "ash_rift" ? 0.48 : 0.6;
      ctx.drawImage(rawTextures.oak_abcd, 0, 0, S, S);
      ctx.restore();
    }

    // Clean, non-muddy stain tinting (preserves crisp dark pores & wood highlights)
    if ((material.tintAlpha || 0) > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "color";
      ctx.globalAlpha = Math.min(0.76, material.tintAlpha);
      ctx.fillStyle = material.hex;
      ctx.fillRect(0, 0, S, S);
      ctx.restore();
    }

    // Make 100% seamlessly tileable for infinite CanvasPattern rendering!
    const seamless = makeSeamlessTile(c);
    bakedVeneerCache.set(key, seamless);
    return seamless;
  }

  function getVeneerPattern(ctx, material, grade) {
    const tex = getBakedVeneer(material, grade);
    if (!tex) return null;
    let map = bakedPatternCache.get(ctx);
    if (!map) {
      map = new Map();
      bakedPatternCache.set(ctx, map);
    }
    const key = `${material.id}_${grade}`;
    if (!map.has(key)) {
      map.set(key, ctx.createPattern(tex, "repeat"));
    }
    return map.get(key);
  }

  // Pre-bake real photographic wood pore grayscale height/bump map (seamlessly tileable)
  function getBakedBump(material, grade) {
    const key = `${material.texBase || "oak"}_${grade}`;
    if (bakedBumpCache.has(key)) return bakedBumpCache.get(key);
    const useDirectAbcd = grade === "ABCD" && !material.isMetal && (material.texBase === "oak" || !material.texBase);
    const img = useDirectAbcd ? (rawTextures.oak_abcd || rawTextures.oak) : rawTextures[material.texBase || "oak"];
    if (!img) return null;

    const S = 512;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const ctx = c.getContext("2d");
    ctx.filter = "grayscale(1) contrast(1.45) brightness(1.18)";
    ctx.drawImage(img, 0, 0, S, S);
    ctx.filter = "none";
    const seamless = makeSeamlessTile(c);
    bakedBumpCache.set(key, seamless);
    return seamless;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash(seed, a, b = 0, c = 0) {
    let h = seed * 374761393 + a * 668265263 + b * 2147483647 + c * 1274126177;
    h = (h ^ (h >>> 13)) * 1274126177;
    return (h ^ (h >>> 16)) >>> 0;
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgb(r, g, b, a = 1) {
    const cr = Math.max(0, Math.min(255, Math.round(r)));
    const cg = Math.max(0, Math.min(255, Math.round(g)));
    const cb = Math.max(0, Math.min(255, Math.round(b)));
    return a === 1 ? `rgb(${cr},${cg},${cb})` : `rgba(${cr},${cg},${cb},${a})`;
  }

  function shiftRgb(c, lum, warm = 0) {
    return {
      r: Math.max(0, Math.min(255, c.r + lum + warm * 0.6)),
      g: Math.max(0, Math.min(255, c.g + lum + warm * 0.2)),
      b: Math.max(0, Math.min(255, c.b + lum - warm * 0.5))
    };
  }

  function getMat(id) {
    return FLOOR_DATA.materials.find((m) => m.id === id) || FLOOR_DATA.materials[2];
  }

  function getPreset(id) {
    return FLOOR_DATA.presets.find((p) => p.id === id) || FLOOR_DATA.presets[0];
  }

  // Paint an arbitrary Canvas2D path (straight or organic curved marquetry piece) with true directional wood grain / brushed brass
  function paintShape(ctx, tracePathFn, opts) {
    const {
      material,
      cx,
      cy,
      span,
      grainAngle = 0,
      pieceSeed = 1,
      grade = "AB", // strictly "AB" or "ABCD"
      mode = "albedo", // "albedo" | "bump" | "hit"
      hitColor = "#010000",
      kerfWidth = 1.0,
      kerfColor = "rgba(32, 22, 15, 0.78)",
      shadeBias = 0
    } = opts;

    // Hit-test map mode (for click-on-canvas zone selection)
    if (mode === "hit") {
      ctx.save();
      ctx.beginPath();
      tracePathFn(ctx);
      ctx.fillStyle = hitColor;
      ctx.fill();
      ctx.restore();
      return;
    }

    const rng = mulberry32(pieceSeed);
    const isABCD = grade === "ABCD";
    const fillBound = Math.max(ctx.canvas.width, ctx.canvas.height) * 2.5 + 1200;

    ctx.save();
    ctx.beginPath();
    tracePathFn(ctx);
    ctx.clip();

    if (mode === "bump") {
      const bumpTex = getBakedBump(material, grade);
      ctx.fillStyle = material.isMetal ? "#d0d0d0" : "#e4e4e4";
      ctx.fillRect(-fillBound, -fillBound, fillBound * 2, fillBound * 2);
      if (bumpTex) {
        const bPat = ctx.createPattern(bumpTex, "repeat");
        ctx.translate(cx, cy);
        ctx.rotate(grainAngle);
        const bScale = (ctx.canvas.width / 640) * 0.68;
        ctx.scale(bScale, bScale);
        ctx.translate(rng() * 512, rng() * 512);
        ctx.fillStyle = bPat;
        ctx.fillRect(-fillBound, -fillBound, fillBound * 2, fillBound * 2);
      }
      ctx.restore();

      if (kerfWidth > 0) {
        ctx.save();
        ctx.beginPath();
        tracePathFn(ctx);
        ctx.strokeStyle = "rgba(32,32,32,0.92)";
        ctx.lineWidth = Math.max(1.0, kerfWidth * 1.25);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    // 1. Safety solid base fill FIRST — mathematically eliminates ANY missing corner ("缺角")!
    ctx.fillStyle = material.hex;
    ctx.fillRect(-fillBound, -fillBound, fillBound * 2, fillBound * 2);

    // 2. Infinite Seamless Photographic Wood Veneer / Brushed Metal Pattern Fill
    const veneerPat = getVeneerPattern(ctx, material, grade);
    if (veneerPat) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(grainAngle);

      // Consistent physical wood grain scale across EVERY piece (never stretched blurry!)
      const flipX = rng() > 0.5 ? -1 : 1;
      const flipY = rng() > 0.5 ? -1 : 1;
      const physScale = (ctx.canvas.width / 640) * (material.texScale ?? 0.62) * (0.94 + rng() * 0.12);
      ctx.scale(physScale * flipX, physScale * flipY);

      // Random UV phase offset inside 0..768 so NO two adjacent boards/petals repeat!
      const offX = rng() * 768;
      const offY = rng() * 768;
      ctx.translate(offX, offY);
      ctx.fillStyle = veneerPat;
      ctx.fillRect(-fillBound, -fillBound, fillBound * 2, fillBound * 2);
      ctx.restore();

      // 3. True Machined Anisotropic Metallic Specular Gleam for Brushed Brass / Aged Bronze
      // Strictly period-0.5 along (0,0)->(tileSpan,tileSpan) so cross-tile corner medallions have ZERO seam jump!
      if (material.isMetal) {
        ctx.save();
        const tileSpan = ctx.canvas.width || 640;
        const spec = ctx.createLinearGradient(0, 0, tileSpan, tileSpan);
        if (material.id === "bronze_aged") {
          spec.addColorStop(0.0, "rgba(42, 24, 12, 0.32)");
          spec.addColorStop(0.14, "rgba(255, 224, 176, 0.48)");
          spec.addColorStop(0.28, "rgba(62, 38, 18, 0.24)");
          spec.addColorStop(0.5, "rgba(42, 24, 12, 0.32)");
          spec.addColorStop(0.64, "rgba(255, 224, 176, 0.48)");
          spec.addColorStop(0.78, "rgba(62, 38, 18, 0.24)");
          spec.addColorStop(1.0, "rgba(42, 24, 12, 0.32)");
        } else {
          spec.addColorStop(0.0, "rgba(104, 74, 24, 0.24)");
          spec.addColorStop(0.16, "rgba(255, 252, 232, 0.68)");
          spec.addColorStop(0.32, "rgba(128, 90, 30, 0.22)");
          spec.addColorStop(0.5, "rgba(104, 74, 24, 0.24)");
          spec.addColorStop(0.66, "rgba(255, 252, 232, 0.68)");
          spec.addColorStop(0.82, "rgba(128, 90, 30, 0.22)");
          spec.addColorStop(1.0, "rgba(104, 74, 24, 0.24)");
        }
        ctx.globalCompositeOperation = "overlay";
        ctx.fillStyle = spec;
        ctx.fillRect(-fillBound, -fillBound, fillBound * 2, fillBound * 2);

        // Crisp bright satin specular ribbon pass (also strictly period-0.5 for seamless tiling!)
        const glint = ctx.createLinearGradient(0, 0, tileSpan, tileSpan);
        const peak = material.id === "bronze_aged" ? "rgba(255,224,180,0.22)" : "rgba(255,252,232,0.32)";
        glint.addColorStop(0.0, "rgba(255,250,232,0)");
        glint.addColorStop(0.18, peak);
        glint.addColorStop(0.36, "rgba(255,250,232,0)");
        glint.addColorStop(0.5, "rgba(255,250,232,0)");
        glint.addColorStop(0.68, peak);
        glint.addColorStop(0.86, "rgba(255,250,232,0)");
        glint.addColorStop(1.0, "rgba(255,250,232,0)");
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = glint;
        ctx.fillRect(-fillBound, -fillBound, fillBound * 2, fillBound * 2);
        ctx.restore();
      } else {
        // 4. Natural Piece-to-Piece Hardwood Tonal Variation (AB: subtle ±4%; ABCD: rich warm/blonde ±12%)
        const toneRange = isABCD ? 0.13 : 0.042;
        const delta = (rng() - 0.5) * 2 * toneRange + shadeBias * 0.0045;
        if (delta > 0.008) {
          ctx.fillStyle = `rgba(255, 242, 218, ${Math.min(0.22, delta)})`;
          ctx.fillRect(-fillBound, -fillBound, fillBound * 2, fillBound * 2);
        } else if (delta < -0.008) {
          ctx.fillStyle = `rgba(42, 26, 14, ${Math.min(0.26, -delta)})`;
          ctx.fillRect(-fillBound, -fillBound, fillBound * 2, fillBound * 2);
        }
      }
    }

    ctx.restore();

    // Hairline precision laser/CNC marquetry joint line
    if (kerfWidth > 0) {
      ctx.save();
      ctx.beginPath();
      tracePathFn(ctx);
      ctx.strokeStyle = kerfColor;
      ctx.lineWidth = kerfWidth;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.restore();
    }
  }

  function polyPath(pts) {
    return (ctx) => {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    };
  }

  // Helper: Draw a double-layered scalloped botanical rosette (inspired directly by Changzhou benchmark photo!)
  function drawBotanicalRosette(ctx, cx, cy, R, mats, state, mode, seedBase) {
    const kerf = Math.max(0.85, R * 0.009);
    const petalCount = 8;

    // 1. Outer scalloped petals (contrasting trim rim + nested inner petal!)
    for (let i = 0; i < petalCount; i++) {
      const ang = (i / petalCount) * Math.PI * 2 + Math.PI / 8;
      const drawPetal = (scaleR, scaleW) => (c) => {
        const len = R * scaleR;
        const halfW = R * scaleW;
        c.save();
        c.translate(cx, cy);
        c.rotate(ang);
        c.moveTo(0, 0);
        c.bezierCurveTo(len * 0.25, -halfW * 0.88, len * 0.78, -halfW * 1.18, len * 0.94, -halfW * 0.42);
        c.quadraticCurveTo(len * 1.06, 0, len * 0.94, halfW * 0.42);
        c.bezierCurveTo(len * 0.78, halfW * 1.18, len * 0.25, halfW * 0.88, 0, 0);
        c.closePath();
        c.restore();
      };

      // Outer rim band (Trim slot)
      paintShape(ctx, drawPetal(1.0, 0.37), {
        material: mats.trim,
        cx: cx + Math.cos(ang) * R * 0.55,
        cy: cy + Math.sin(ang) * R * 0.55,
        span: R * 0.7,
        grainAngle: ang,
        pieceSeed: hash(seedBase, i, 1),
        grade: state.grade,
        mode,
        hitColor: "#040000", // trim
        kerfWidth: kerf,
        shadeBias: i % 2 === 0 ? 5 : -4
      });

      // Nested inner sculpted petal (Motif / Accent alternating for lush botanical depth)
      const innerMat = i % 2 === 0 ? mats.motif : mats.accent;
      paintShape(ctx, drawPetal(0.85, 0.27), {
        material: innerMat,
        cx: cx + Math.cos(ang) * R * 0.48,
        cy: cy + Math.sin(ang) * R * 0.48,
        span: R * 0.58,
        grainAngle: ang + 0.12,
        pieceSeed: hash(seedBase, i, 2),
        grade: state.grade,
        mode,
        hitColor: i % 2 === 0 ? "#020000" : "#030000",
        kerfWidth: kerf,
        shadeBias: i % 2 === 0 ? 2 : -10
      });
    }

    // 2. Mid-layer overlapping ruffled petals
    const midR = R * 0.58;
    for (let i = 0; i < petalCount; i++) {
      const ang = (i / petalCount) * Math.PI * 2;
      const drawMidPetal = (c) => {
        c.save();
        c.translate(cx, cy);
        c.rotate(ang);
        c.moveTo(0, 0);
        c.bezierCurveTo(midR * 0.3, -midR * 0.46, midR * 0.82, -midR * 0.52, midR, 0);
        c.bezierCurveTo(midR * 0.82, midR * 0.52, midR * 0.3, midR * 0.46, 0, 0);
        c.closePath();
        c.restore();
      };
      paintShape(ctx, drawMidPetal, {
        material: i % 2 === 0 ? mats.trim : mats.motif,
        cx: cx + Math.cos(ang) * midR * 0.5,
        cy: cy + Math.sin(ang) * midR * 0.5,
        span: midR * 0.72,
        grainAngle: ang,
        pieceSeed: hash(seedBase, i, 3),
        grade: state.grade,
        mode,
        hitColor: "#020000",
        kerfWidth: kerf,
        shadeBias: i % 2 === 0 ? 8 : -6
      });
    }

    // 3. Radial sunburst flower core (8 triangular marquetry wedges)
    const coreR = R * 0.27;
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2;
      const a1 = ((i + 1) / 8) * Math.PI * 2;
      const am = (a0 + a1) * 0.5;
      const drawWedge = (c) => {
        c.moveTo(cx, cy);
        c.arc(cx, cy, coreR, a0, a1);
        c.closePath();
      };
      paintShape(ctx, drawWedge, {
        material: i % 2 === 0 ? mats.accent : mats.trim,
        cx: cx + Math.cos(am) * coreR * 0.5,
        cy: cy + Math.sin(am) * coreR * 0.5,
        span: coreR * 1.15,
        grainAngle: am,
        pieceSeed: hash(seedBase, i, 4),
        grade: state.grade,
        mode,
        hitColor: "#030000",
        kerfWidth: kerf * 0.85,
        shadeBias: i % 2 === 0 ? -12 : 12
      });
    }
  }

  // Helper: Sweeping curved botanical leaf with directional grain along axis
  function drawSweepingLeaf(ctx, x0, y0, x1, y1, bulge, mat, state, mode, seedVal, kerf) {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
    const nx = -dy / len, ny = dx / len;
    const w = len * bulge;

    const trace = (c) => {
      c.moveTo(x0, y0);
      c.bezierCurveTo(
        x0 + dx * 0.28 + nx * w, y0 + dy * 0.28 + ny * w,
        x0 + dx * 0.72 + nx * w * 0.9, y0 + dy * 0.72 + ny * w * 0.9,
        x1, y1
      );
      c.bezierCurveTo(
        x0 + dx * 0.72 - nx * w * 0.9, y0 + dy * 0.72 - ny * w * 0.9,
        x0 + dx * 0.28 - nx * w, y0 + dy * 0.28 - ny * w,
        x0, y0
      );
      c.closePath();
    };

    paintShape(ctx, trace, {
      material: mat,
      cx: mx,
      cy: my,
      span: len * 0.65,
      grainAngle: ang,
      pieceSeed: seedVal,
      grade: state.grade,
      mode,
      hitColor: "#030000", // accent
      kerfWidth: kerf
    });
  }

  // Draw the square modular panel outer seam (micro-bevel or 2mm brass)
  function drawModuleBevelFrame(ctx, x, y, size, state, mode) {
    if (mode === "hit") return;
    const isBrass = state.seam === "brass";
    ctx.save();
    if (mode === "bump") {
      ctx.strokeStyle = "rgba(22,22,22,0.95)";
      ctx.lineWidth = Math.max(2.2, size * 0.007);
      ctx.strokeRect(x, y, size, size);
      ctx.restore();
      return;
    }

    if (isBrass) {
      const brass = getMat("brass_brushed");
      ctx.strokeStyle = brass.hex;
      ctx.lineWidth = Math.max(2.4, size * 0.0075);
      ctx.strokeRect(x, y, size, size);
      ctx.strokeStyle = brass.light;
      ctx.lineWidth = Math.max(0.8, size * 0.0025);
      ctx.strokeRect(x, y, size, size);
    } else {
      // Subtle milled V-bevel micro-shadow groove between square engineered modules
      const bevelAlpha = state.mode === "blank" ? 0.24 : 0.42;
      ctx.strokeStyle = `rgba(24, 17, 12, ${bevelAlpha})`;
      ctx.lineWidth = Math.max(1.0, size * 0.0024);
      ctx.strokeRect(x, y, size, size);
      ctx.strokeStyle = "rgba(255, 245, 228, 0.11)";
      ctx.lineWidth = 0.7;
      ctx.strokeRect(x + 1.0, y + 1.0, size - 2.0, size - 2.0);
    }
    ctx.restore();
  }

  // Symmetry transforms for Blank Canvas Co-Creation
  function getSymmetryCopies(el, symMode) {
    const base = [{ x: el.x, y: el.y, sx: 1, sy: 1, swap: false }];
    if (symMode === "1x") return base;

    const four = [
      { x: el.x, y: el.y, sx: 1, sy: 1, swap: false },
      { x: 1 - el.x, y: el.y, sx: -1, sy: 1, swap: false },
      { x: el.x, y: 1 - el.y, sx: 1, sy: -1, swap: false },
      { x: 1 - el.x, y: 1 - el.y, sx: -1, sy: -1, swap: false }
    ];
    if (symMode === "4x") return four;

    // 8x Radial (4x + diagonal transpose)
    return [
      ...four,
      { x: el.y, y: el.x, sx: 1, sy: 1, swap: true },
      { x: 1 - el.y, y: el.x, sx: -1, sy: 1, swap: true },
      { x: el.y, y: 1 - el.x, sx: 1, sy: -1, swap: true },
      { x: 1 - el.y, y: 1 - el.x, sx: -1, sy: -1, swap: true }
    ];
  }

  // Trace local path of a refined architectural Blank Canvas marquetry shape
  function traceBlankShapeLocal(ctx, el, S) {
    const r = S * 0.145 * el.scale;
    if (el.type === "petal") {
      // Refined French lotus / marquise petal with delicate tapered tips
      ctx.moveTo(0, -r * 1.25);
      ctx.bezierCurveTo(r * 0.56, -r * 0.62, r * 0.54, r * 0.56, 0, r * 1.25);
      ctx.bezierCurveTo(-r * 0.54, r * 0.56, -r * 0.56, -r * 0.62, 0, -r * 1.25);
      ctx.closePath();
    } else if (el.type === "leaf") {
      // Graceful slender botanical leaf with subtle S-taper
      ctx.moveTo(-r * 1.42, 0);
      ctx.bezierCurveTo(-r * 0.62, -r * 0.54, r * 0.58, -r * 0.46, r * 1.42, 0);
      ctx.bezierCurveTo(r * 0.58, r * 0.46, -r * 0.62, r * 0.54, -r * 1.42, 0);
      ctx.closePath();
    } else if (el.type === "qarc") {
      // Precision corner quarter-circle arch (locks into full circle across 4 tiles!)
      const qr = r * 1.55;
      ctx.moveTo(0, 0);
      ctx.lineTo(qr, 0);
      ctx.arc(0, 0, qr, 0, Math.PI * 0.5, false);
      ctx.closePath();
    } else if (el.type === "wedge") {
      // Crisp Art Deco architectural corner dart / spandrel
      const wr = r * 1.38;
      ctx.moveTo(0, 0);
      ctx.lineTo(wr, wr * 0.14);
      ctx.lineTo(wr * 0.48, wr * 0.48);
      ctx.lineTo(wr * 0.14, wr);
      ctx.closePath();
    } else if (el.type === "diamond") {
      // Elongated architectural lozenge (1 : 2.1 proportion)
      ctx.moveTo(0, -r * 1.25);
      ctx.lineTo(r * 0.56, 0);
      ctx.lineTo(0, r * 1.25);
      ctx.lineTo(-r * 0.56, 0);
      ctx.closePath();
    } else if (el.type === "ogee") {
      // Slender Italian scrollwork tapered ogee ribbon
      ctx.moveTo(-r * 1.45, r * 0.36);
      ctx.bezierCurveTo(-r * 0.55, -r * 0.72, r * 0.38, r * 0.58, r * 1.45, -r * 0.36);
      ctx.bezierCurveTo(r * 0.52, r * 0.08, -r * 0.32, -r * 0.22, -r * 1.45, r * 0.36);
      ctx.closePath();
    } else if (el.type === "bar") {
      // Crisp slender architectural inlay rail / fillet
      ctx.rect(-r * 1.55, -r * 0.14, r * 3.1, r * 0.28);
    } else if (el.type === "ring") {
      // Sleek architectural hollow inlay ring (refined thin band proportion)
      const outer = r * 1.02;
      const inner = r * 0.84;
      ctx.arc(0, 0, outer, 0, Math.PI * 2, false);
      ctx.moveTo(inner, 0);
      ctx.arc(0, 0, inner, 0, Math.PI * 2, true);
      ctx.closePath();
    } else if (el.type === "curve" && el.pts && el.pts.length >= 2) {
      // Smooth tapered architectural blade ribbon (or closed organic loop)
      const pts = el.pts.map(([px, py]) => [px * S * el.scale, py * S * el.scale]);
      if (el.closed) {
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
          const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
          ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
        }
        ctx.closePath();
      } else {
        const left = [];
        const right = [];
        const maxHalfW = Math.max(2.6, S * 0.018 * el.scale);
        for (let i = 0; i < pts.length; i++) {
          const t = i / (pts.length - 1);
          const taper = el.flatEnds ? 1.0 : Math.sin(t * Math.PI);
          const hw = el.flatEnds ? maxHalfW : Math.max(1.0, maxHalfW * (0.15 + 0.85 * taper));
          const prev = pts[Math.max(0, i - 1)];
          const next = pts[Math.min(pts.length - 1, i + 1)];
          const dx = next[0] - prev[0];
          const dy = next[1] - prev[1];
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          left.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
          right.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
        }
        ctx.moveTo(left[0][0], left[0][1]);
        for (let i = 1; i < left.length; i++) ctx.lineTo(left[i][0], left[i][1]);
        for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
        ctx.closePath();
      }
    }
  }

  function buildCustomBlankTile(state, tileSize = 640, mode = "albedo") {
    const canvas = document.createElement("canvas");
    canvas.width = tileSize;
    canvas.height = tileSize;
    const ctx = canvas.getContext("2d");
    const groundMat = getMat(state.palette.ground);
    const kerf = Math.max(0.75, tileSize * 0.0016);
    const kerfColor = "rgba(28, 19, 13, 0.62)";

    // 1. Continuous seamless natural wood veneer ground (NO artificial 4-quadrant checkerboard seam!)
    paintShape(ctx, polyPath([[0, 0], [tileSize, 0], [tileSize, tileSize], [0, tileSize]]), {
      material: groundMat,
      cx: tileSize * 0.5,
      cy: tileSize * 0.5,
      span: tileSize * 0.85,
      grainAngle: 0,
      pieceSeed: hash(state.seed, 1, 900),
      grade: state.grade,
      mode,
      hitColor: "#000000", // 0 = ground
      kerfWidth: 0
    });

    // 2. Render each custom element across symmetry copies + exact bounding-box seamless edge wrap
    const elements = state.customElements || [];
    elements.forEach((el, elIdx) => {
      const mat = getMat(el.mat);
      const copies = getSymmetryCopies(el, state.symmetry || "4x");
      const rotRad = ((el.rot || 0) * Math.PI) / 180;
      const grainRad = (((el.rot || 0) + (el.grainRot || 0)) * Math.PI) / 180;
      const span = tileSize * 0.34 * (el.scale || 1) + 48;
      const hitCol = `rgb(${Math.min(254, elIdx + 1)},0,0)`;

      copies.forEach((cp, cpIdx) => {
        const cx = cp.x * tileSize;
        const cy = cp.y * tileSize;

        const wrapsX = [0];
        const wrapsY = [0];
        if (cx - span < 0) wrapsX.push(tileSize);
        if (cx + span > tileSize) wrapsX.push(-tileSize);
        if (cy - span < 0) wrapsY.push(tileSize);
        if (cy + span > tileSize) wrapsY.push(-tileSize);

        wrapsX.forEach((ox) => {
          wrapsY.forEach((oy) => {
            const drawPath = (c) => {
              c.save();
              c.translate(cx + ox, cy + oy);
              if (cp.swap) {
                c.rotate(Math.PI * 0.5);
                c.scale(-1, 1);
              }
              c.scale(cp.sx, cp.sy);
              c.rotate(rotRad);
              traceBlankShapeLocal(c, el, tileSize);
              c.restore();
            };

            const effGrain = cp.swap ? Math.PI * 0.5 - grainRad : grainRad * cp.sx * cp.sy;
            paintShape(ctx, drawPath, {
              material: mat,
              cx: cx + ox,
              cy: cy + oy,
              span,
              grainAngle: effGrain,
              pieceSeed: hash(state.seed, elIdx, cpIdx, 950),
              grade: state.grade,
              mode,
              hitColor: hitCol,
              kerfWidth: kerf,
              kerfColor
            });
          });
        });
      });
    });

    drawModuleBevelFrame(ctx, 0, 0, tileSize, state, mode);
    return canvas;
  }

  // Build an exact SEAMLESSLY TILEABLE offscreen canvas for any preset OR Blank Canvas
  function buildSeamlessTile(state, tileSize = 640, mode = "albedo") {
    if (state.mode === "blank") {
      return buildCustomBlankTile(state, tileSize, mode);
    }
    const mats = {
      ground: getMat(state.palette.ground),
      motif: getMat(state.palette.motif),
      accent: getMat(state.palette.accent),
      trim: getMat(state.palette.trim)
    };
    const isBrass = state.seam === "brass";
    const brassMat = getMat("brass_brushed");
    const seed = state.seed;
    const kerf = Math.max(0.9, tileSize * 0.0022);
    const seamStroke = isBrass ? brassMat.hex : "rgba(26, 19, 13, 0.85)";
    const seamW = isBrass ? Math.max(2.2, tileSize * 0.0052) : Math.max(1.2, tileSize * 0.0028);

    const canvas = document.createElement("canvas");
    canvas.width = tileSize;
    canvas.height = tileSize;
    const ctx = canvas.getContext("2d");

    // 1. BOTANICAL ROSETTE (Cross-Tile Continuous Curved Marquetry — Changzhou Benchmark!)
    if (state.preset === "rosette") {
      // Continuous seamless natural wood veneer ground (zero artificial cross-seam!)
      const h = tileSize * 0.5;
      paintShape(ctx, polyPath([[0, 0], [tileSize, 0], [tileSize, tileSize], [0, tileSize]]), {
        material: mats.ground,
        cx: h, cy: h, span: tileSize * 0.85,
        grainAngle: Math.PI * 0.5, pieceSeed: hash(seed, 1, 10),
        grade: state.grade, mode, hitColor: "#010000", kerfWidth: 0
      });

      // Sweeping diagonal broad botanical leaves connecting center & corners seamlessly
      const leafSpecs = [
        [tileSize * 0.06, tileSize * 0.36, tileSize * 0.44, tileSize * 0.05, 0.24],
        [tileSize * 0.08, tileSize * 0.56, tileSize * 0.62, tileSize * 0.88, 0.22],
        [tileSize * 0.94, tileSize * 0.64, tileSize * 0.56, tileSize * 0.95, 0.24],
        [tileSize * 0.92, tileSize * 0.44, tileSize * 0.38, tileSize * 0.12, 0.22]
      ];
      leafSpecs.forEach((lf, i) => {
        drawSweepingLeaf(ctx, lf[0], lf[1], lf[2], lf[3], lf[4], mats.accent, state, mode, hash(seed, i, 20), kerf);
      });

      // Smaller accent leaves flanking edge midpoints (wrap cleanly across tile edges!)
      const edgeFoliage = [
        [0, h, tileSize * 0.18, h - tileSize * 0.11],
        [0, h, tileSize * 0.2, h],
        [0, h, tileSize * 0.18, h + tileSize * 0.11],
        [tileSize, h, tileSize * 0.82, h - tileSize * 0.11],
        [tileSize, h, tileSize * 0.8, h],
        [tileSize, h, tileSize * 0.82, h + tileSize * 0.11],
        [h, 0, h - tileSize * 0.11, tileSize * 0.18],
        [h, 0, h, tileSize * 0.2],
        [h, 0, h + tileSize * 0.11, tileSize * 0.18],
        [h, tileSize, h - tileSize * 0.11, tileSize * 0.82],
        [h, tileSize, h, tileSize * 0.8],
        [h, tileSize, h + tileSize * 0.11, tileSize * 0.82]
      ];
      edgeFoliage.forEach((ef, i) => {
        drawSweepingLeaf(ctx, ef[0], ef[1], ef[2], ef[3], 0.26, i % 3 === 1 ? mats.trim : mats.motif, state, mode, hash(seed, i, 25), kerf);
      });

      // Center hero blooming Botanical Rosette
      drawBotanicalRosette(ctx, tileSize * 0.58, tileSize * 0.46, tileSize * 0.29, mats, state, mode, hash(seed, 1, 30));

      // 4 Corner quarter-rosettes (complete into full blooming rosettes across 4 adjacent tiles!)
      const cornerR = tileSize * 0.26;
      [
        [0, 0],
        [tileSize, 0],
        [0, tileSize],
        [tileSize, tileSize]
      ].forEach(([cx, cy], idx) => {
        drawBotanicalRosette(ctx, cx, cy, cornerR, mats, state, mode, hash(seed, 99, 31));
      });

      drawModuleBevelFrame(ctx, 0, 0, tileSize, state, mode);
      return canvas;
    }

    // 2. CURVED ARABESQUE (Flowing Cross-Tile Ogee Ribbons & Floral Medallion)
    if (state.preset === "arabesque") {
      const s = tileSize;
      const h = s * 0.5;
      // Ground base
      paintShape(ctx, polyPath([[0, 0], [s, 0], [s, s], [0, s]]), {
        material: mats.ground,
        cx: h, cy: h, span: s * 0.85,
        grainAngle: 0, pieceSeed: hash(seed, 1, 100),
        grade: state.grade, mode, hitColor: "#010000", kerfWidth: 0
      });

      // Corner nested ogee panels (join into full medallions at tile corners!)
      const drawOgee = (cx, cy, r) => (c) => {
        c.moveTo(cx, cy - r);
        c.bezierCurveTo(cx + r * 0.35, cy - r * 0.45, cx + r * 0.45, cy - r * 0.35, cx + r, cy);
        c.bezierCurveTo(cx + r * 0.45, cy + r * 0.35, cx + r * 0.35, cy + r * 0.45, cx, cy + r);
        c.bezierCurveTo(cx - r * 0.35, cy + r * 0.45, cx - r * 0.45, cy + r * 0.35, cx - r, cy);
        c.bezierCurveTo(cx - r * 0.45, cy - r * 0.35, cx - r * 0.35, cy - r * 0.45, cx, cy - r);
        c.closePath();
      };

      const centers = [
        [h, h, 1],
        [0, 0, 2],
        [s, 0, 2],
        [0, s, 2],
        [s, s, 2]
      ];
      centers.forEach(([cx, cy, id]) => {
        // Outer trim ribbon
        paintShape(ctx, drawOgee(cx, cy, h * 0.96), {
          material: mats.trim,
          cx, cy, span: h, grainAngle: Math.PI / 4,
          pieceSeed: hash(seed, id, 101), grade: state.grade, mode, hitColor: "#040000", kerfWidth: kerf
        });
        // Inner curved motif body
        paintShape(ctx, drawOgee(cx, cy, h * 0.84), {
          material: id === 1 ? mats.motif : mats.accent,
          cx, cy, span: h * 0.9, grainAngle: id === 1 ? 0 : Math.PI / 2,
          pieceSeed: hash(seed, id, 102), grade: state.grade, mode, hitColor: id === 1 ? "#020000" : "#030000", kerfWidth: kerf
        });
        // Inner delicate filigree rosette
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2;
          drawSweepingLeaf(ctx, cx, cy, cx + Math.cos(ang) * h * 0.46, cy + Math.sin(ang) * h * 0.46, 0.25, mats.ground, state, mode, hash(seed, i, 103 + id), kerf);
        }
        paintShape(ctx, (c) => c.arc(cx, cy, h * 0.13, 0, Math.PI * 2), {
          material: mats.trim,
          cx, cy, span: h * 0.2, grainAngle: 0,
          pieceSeed: hash(seed, id, 109), grade: state.grade, mode, hitColor: "#040000", kerfWidth: kerf
        });
      });

      drawModuleBevelFrame(ctx, 0, 0, s, state, mode);
      return canvas;
    }

    // 3. ART DECO FAN (True Interlocking Scalloped Radial Marquetry Fans — Zero Gaps, Zero Square Grid Slice!)
    if (state.preset === "artdeco") {
      const s = tileSize;
      const cols = 2;
      const rows = 8; // Exact interlocking condition: 2 * fh = R => zero dead horizontal spandrel gaps!
      const fw = s / cols;
      const fh = s / rows;
      const R = fw * 0.5;
      const fanKerf = isBrass ? Math.max(1.6, s * 0.0036) : kerf;
      const fanKerfColor = isBrass ? brassMat.hex : "rgba(28, 20, 14, 0.78)";

      paintShape(ctx, polyPath([[0, 0], [s, 0], [s, s], [0, s]]), {
        material: mats.ground,
        cx: s * 0.5, cy: s * 0.5, span: s * 0.8,
        grainAngle: 0, pieceSeed: hash(seed, 1, 200),
        grade: state.grade, mode, hitColor: "#010000", kerfWidth: 0
      });

      const drawFan = (cx, cy, rowIdx, colIdx) => {
        const rays = 7;
        const wCol = ((colIdx % cols) + cols) % cols;
        const wRow = ((rowIdx % rows) + rows) % rows;
        // Outer curved trim / brass arch band
        paintShape(ctx, (c) => {
          c.moveTo(cx, cy);
          c.arc(cx, cy, R, Math.PI, 0, false);
          c.closePath();
        }, {
          material: isBrass ? brassMat : mats.trim,
          cx, cy: cy - R * 0.5, span: R * 1.1, grainAngle: 0,
          pieceSeed: hash(seed, wCol, wRow, 201), grade: state.grade, mode, hitColor: "#040000",
          kerfWidth: fanKerf, kerfColor: fanKerfColor
        });

        // 7 radiating directional-grain wedges inside each fan
        const innerR = isBrass ? R * 0.89 : R * 0.91;
        for (let r = 0; r < rays; r++) {
          const a0 = Math.PI + (r / rays) * Math.PI;
          const a1 = Math.PI + ((r + 1) / rays) * Math.PI;
          const am = (a0 + a1) * 0.5;
          const useAlt = r % 2 === 1;
          paintShape(ctx, (c) => {
            c.moveTo(cx, cy);
            c.arc(cx, cy, innerR, a0, a1, false);
            c.closePath();
          }, {
            material: useAlt ? mats.accent : mats.motif,
            cx: cx + Math.cos(am) * innerR * 0.5,
            cy: cy + Math.sin(am) * innerR * 0.5,
            span: innerR * 1.05,
            grainAngle: am,
            pieceSeed: hash(seed, wCol, wRow, 210 + r),
            grade: state.grade,
            mode,
            hitColor: useAlt ? "#030000" : "#020000",
            kerfWidth: kerf,
            shadeBias: useAlt ? -8 : 6
          });
        }

        // Inner dark ground arch heart
        paintShape(ctx, (c) => {
          c.moveTo(cx, cy);
          c.arc(cx, cy, R * 0.34, Math.PI, 0, false);
          c.closePath();
        }, {
          material: mats.ground,
          cx, cy: cy - R * 0.15, span: R * 0.5, grainAngle: 0,
          pieceSeed: hash(seed, wCol, wRow, 230), grade: state.grade, mode, hitColor: "#010000",
          kerfWidth: fanKerf * 0.85, kerfColor: fanKerfColor
        });
      };

      // Draw rows top-to-bottom so lower fans seamlessly overlap upper fans across all edges
      for (let row = 0; row <= rows + 2; row++) {
        const cy = row * fh;
        const shift = (row % 2 === 1) ? fw * 0.5 : 0;
        for (let col = -1; col <= cols + 1; col++) {
          drawFan(col * fw + shift, cy, row, col);
        }
      }

      return canvas;
    }

    // 4. PETAL MEDALLION (Architectural Framed Floral Compass Panel)
    if (state.preset === "medallion") {
      const s = tileSize;
      const h = s * 0.5;
      const b = s * 0.11;

      // Mitered outer frame rails
      const rails = [
        { pts: [[0, 0], [s, 0], [s - b, b], [b, b]], ang: 0 },
        { pts: [[s, 0], [s, s], [s - b, s - b], [s - b, b]], ang: Math.PI / 2 },
        { pts: [[s, s], [0, s], [b, s - b], [s - b, s - b]], ang: 0 },
        { pts: [[0, s], [0, 0], [b, b], [b, s - b]], ang: Math.PI / 2 }
      ];
      rails.forEach((r, idx) => {
        paintShape(ctx, polyPath(r.pts), {
          material: mats.accent,
          cx: h, cy: h, span: s * 0.7, grainAngle: r.ang,
          pieceSeed: hash(seed, idx, 300), grade: state.grade, mode, hitColor: "#030000", kerfWidth: kerf
        });
      });

      // Inner trim inlay frame
      const tb = b + s * 0.022;
      paintShape(ctx, polyPath([[b, b], [s - b, b], [s - b, s - b], [b, s - b]]), {
        material: mats.trim,
        cx: h, cy: h, span: s * 0.65, grainAngle: Math.PI / 4,
        pieceSeed: hash(seed, 5, 301), grade: state.grade, mode, hitColor: "#040000", kerfWidth: kerf
      });

      // Inner ground field
      paintShape(ctx, polyPath([[tb, tb], [s - tb, tb], [s - tb, s - tb], [tb, s - tb]]), {
        material: mats.ground,
        cx: h, cy: h, span: s * 0.6, grainAngle: 0,
        pieceSeed: hash(seed, 6, 302), grade: state.grade, mode, hitColor: "#010000", kerfWidth: kerf
      });

      // Curved corner leaf spandrels
      const spandrels = [
        [tb, tb, h * 0.62, h * 0.62],
        [s - tb, tb, s - h * 0.62, h * 0.62],
        [tb, s - tb, h * 0.62, s - h * 0.62],
        [s - tb, s - tb, s - h * 0.62, s - h * 0.62]
      ];
      spandrels.forEach((sp, i) => {
        drawSweepingLeaf(ctx, sp[0], sp[1], sp[2], sp[3], 0.3, mats.accent, state, mode, hash(seed, i, 305), kerf);
      });

      // Circular ring & blooming 8-petal medallion
      const ringR = s * 0.34;
      paintShape(ctx, (c) => c.arc(h, h, ringR, 0, Math.PI * 2), {
        material: mats.trim,
        cx: h, cy: h, span: ringR * 1.2, grainAngle: 0,
        pieceSeed: hash(seed, 7, 308), grade: state.grade, mode, hitColor: "#040000", kerfWidth: kerf
      });
      paintShape(ctx, (c) => c.arc(h, h, ringR * 0.92, 0, Math.PI * 2), {
        material: mats.ground,
        cx: h, cy: h, span: ringR * 1.1, grainAngle: Math.PI / 2,
        pieceSeed: hash(seed, 8, 309), grade: state.grade, mode, hitColor: "#010000", kerfWidth: kerf
      });

      drawBotanicalRosette(ctx, h, h, ringR * 0.88, mats, state, mode, hash(seed, 9, 310));
      drawModuleBevelFrame(ctx, 0, 0, s, state, mode);
      return canvas;
    }

    // 5. FRENCH CHEVRON (45° / 60° Seamless)
    if (state.preset === "chevron") {
      const cols = 4;
      const colW = tileSize / cols;
      const angRad = (state.chevronAngle * Math.PI) / 180;
      const rise = colW / Math.tan(angRad);
      const rows = 8;
      const rowH = tileSize / rows;
      const extra = Math.ceil(rise / rowH) + 2;

      for (let c = 0; c < cols; c++) {
        const x0 = c * colW, x1 = x0 + colW;
        const dir = c % 2 === 0 ? 1 : -1;
        const gAng = dir === 1 ? Math.atan2(rise, colW) : Math.atan2(-rise, colW);
        for (let r = -extra; r < rows + extra; r++) {
          const wr = ((r % rows) + rows) % rows;
          const y0 = r * rowH;
          const pts = dir === 1
            ? [[x0, y0], [x1, y0 + rise], [x1, y0 + rise + rowH], [x0, y0 + rowH]]
            : [[x0, y0 + rise], [x1, y0], [x1, y0 + rowH], [x0, y0 + rise + rowH]];
          const slotIdx = wr % 4 === 0 ? 1 : wr % 4 === 2 ? 2 : 0;
          const m = slotIdx === 1 ? mats.motif : slotIdx === 2 ? mats.accent : mats.ground;
          paintShape(ctx, polyPath(pts), {
            material: m,
            cx: (x0 + x1) * 0.5,
            cy: y0 + (rise + rowH) * 0.5,
            span: Math.hypot(colW, rise) * 0.75,
            grainAngle: gAng,
            pieceSeed: hash(seed, c, wr, 400),
            grade: state.grade,
            mode,
            hitColor: slotIdx === 1 ? "#020000" : slotIdx === 2 ? "#030000" : "#010000",
            kerfWidth: seamW,
            kerfColor: seamStroke
          });
        }
      }
      return canvas;
    }

    // 6. ITALIAN HERRINGBONE (Exact Mathematical Seamless Lattice)
    if (state.preset === "herringbone") {
      const m = 4;
      const units = 2 * m;
      const u = tileSize / units;
      const L = m * u;

      for (let s = -2; s <= 2; s++) {
        for (let k = -units; k < units * 2; k++) {
          const wk = ((k % units) + units) % units;
          const hx = k * u + s * tileSize, hy = k * u;
          if (hx + L >= -2 && hx <= tileSize + 2 && hy + u >= -2 && hy <= tileSize + 2) {
            paintShape(ctx, polyPath([[hx, hy], [hx + L, hy], [hx + L, hy + u], [hx, hy + u]]), {
              material: mats.ground,
              cx: hx + L * 0.5, cy: hy + u * 0.5, span: L * 0.62,
              grainAngle: 0, pieceSeed: hash(seed, wk, 1, 500),
              grade: state.grade, mode, hitColor: "#010000", kerfWidth: seamW, kerfColor: seamStroke
            });
          }
          const vx = k * u + s * tileSize, vy = (k + 1) * u;
          if (vx + u >= -2 && vx <= tileSize + 2 && vy + L >= -2 && vy <= tileSize + 2) {
            paintShape(ctx, polyPath([[vx, vy], [vx + u, vy], [vx + u, vy + L], [vx, vy + L]]), {
              material: wk % 2 === 0 ? mats.motif : mats.accent,
              cx: vx + u * 0.5, cy: vy + L * 0.5, span: L * 0.62,
              grainAngle: Math.PI / 2, pieceSeed: hash(seed, wk, 2, 501),
              grade: state.grade, mode, hitColor: wk % 2 === 0 ? "#020000" : "#030000", kerfWidth: seamW, kerfColor: seamStroke
            });
          }
        }
      }
      return canvas;
    }

    // 7. VERSAILLES PANEL (Modular Woven Square)
    if (state.preset === "versailles") {
      const ps = tileSize;
      const b = ps * 0.13;
      const ix0 = b, iy0 = b, ix1 = ps - b, iy1 = ps - b;
      const inner = ps - b * 2;
      const mid = ps * 0.5;

      const rails = [
        { pts: [[0, 0], [ps, 0], [ix1, iy0], [ix0, iy0]], ang: 0 },
        { pts: [[ps, 0], [ps, ps], [ix1, iy1], [ix1, iy0]], ang: Math.PI / 2 },
        { pts: [[ps, ps], [0, ps], [ix0, iy1], [ix1, iy1]], ang: 0 },
        { pts: [[0, ps], [0, 0], [ix0, iy0], [ix0, iy1]], ang: Math.PI / 2 }
      ];
      rails.forEach((r, idx) => {
        paintShape(ctx, polyPath(r.pts), {
          material: mats.motif,
          cx: mid, cy: mid, span: ps * 0.68, grainAngle: r.ang,
          pieceSeed: hash(seed, idx, 600), grade: state.grade, mode, hitColor: "#020000", kerfWidth: kerf
        });
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(ix0, iy0, inner, inner);
      ctx.clip();

      const corners = [
        { pts: [[ix0, iy0], [mid, iy0], [ix0, mid]], ang: Math.PI / 4 },
        { pts: [[mid, iy0], [ix1, iy0], [ix1, mid]], ang: -Math.PI / 4 },
        { pts: [[ix1, mid], [ix1, iy1], [mid, iy1]], ang: Math.PI / 4 },
        { pts: [[mid, iy1], [ix0, iy1], [ix0, mid]], ang: -Math.PI / 4 }
      ];
      corners.forEach((c, idx) => {
        paintShape(ctx, polyPath(c.pts), {
          material: mats.ground,
          cx: mid, cy: mid, span: inner * 0.65, grainAngle: c.ang,
          pieceSeed: hash(seed, idx, 601), grade: state.grade, mode, hitColor: "#010000", kerfWidth: kerf
        });
      });

      const quads = [
        { pts: [[mid, iy0], [mid + inner * 0.25, iy0 + inner * 0.25], [mid, mid], [mid - inner * 0.25, iy0 + inner * 0.25]], ang: Math.PI / 4 },
        { pts: [[ix1, mid], [mid + inner * 0.25, mid + inner * 0.25], [mid, mid], [mid + inner * 0.25, mid - inner * 0.25]], ang: -Math.PI / 4 },
        { pts: [[mid, iy1], [mid - inner * 0.25, iy1 - inner * 0.25], [mid, mid], [mid + inner * 0.25, iy1 - inner * 0.25]], ang: Math.PI / 4 },
        { pts: [[ix0, mid], [mid - inner * 0.25, mid - inner * 0.25], [mid, mid], [mid - inner * 0.25, mid + inner * 0.25]], ang: -Math.PI / 4 }
      ];
      quads.forEach((q, idx) => {
        paintShape(ctx, polyPath(q.pts), {
          material: idx % 2 === 0 ? mats.ground : mats.accent,
          cx: mid, cy: mid, span: inner * 0.55, grainAngle: q.ang,
          pieceSeed: hash(seed, idx, 602), grade: state.grade, mode, hitColor: idx % 2 === 0 ? "#010000" : "#030000", kerfWidth: kerf
        });
      });

      // Diagonal woven straps
      const sw = inner * 0.14;
      const dl = inner * 1.45;
      [Math.PI / 4, -Math.PI / 4].forEach((ang, sIdx) => {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const hl = dl * 0.5, hw = sw * 0.5;
        const pts = [
          [mid - hl * ca + hw * sa, mid - hl * sa - hw * ca],
          [mid + hl * ca + hw * sa, mid + hl * sa - hw * ca],
          [mid + hl * ca - hw * sa, mid + hl * sa + hw * ca],
          [mid - hl * ca - hw * sa, mid - hl * sa + hw * ca]
        ];
        paintShape(ctx, polyPath(pts), {
          material: mats.ground,
          cx: mid, cy: mid, span: dl * 0.55, grainAngle: ang,
          pieceSeed: hash(seed, sIdx, 605), grade: state.grade, mode, hitColor: "#010000", kerfWidth: kerf
        });
      });

      // Center diamond inlay
      const cs = sw * 0.72;
      paintShape(ctx, polyPath([[mid, mid - cs], [mid + cs, mid], [mid, mid + cs], [mid - cs, mid]]), {
        material: mats.trim,
        cx: mid, cy: mid, span: cs * 1.5, grainAngle: Math.PI / 4,
        pieceSeed: hash(seed, 9, 608), grade: state.grade, mode, hitColor: "#040000", kerfWidth: kerf
      });

      ctx.restore();

      // Inner trim outline
      if (mode === "albedo") {
        ctx.save();
        ctx.strokeStyle = isBrass ? brassMat.hex : mats.trim.hex;
        ctx.lineWidth = Math.max(1.8, ps * 0.0045);
        ctx.strokeRect(ix0, iy0, inner, inner);
        ctx.restore();
      }
      drawModuleBevelFrame(ctx, 0, 0, ps, state, mode);
      return canvas;
    }

    // 8. TUMBLING CUBE (3D Diamond Parquet — Seamless Rectangular Period)
    {
      const cols = 4;
      const dx = tileSize / (cols * 2);
      const R = dx / (Math.sqrt(3) / 2);
      const tileH = Math.round(R * 6);
      canvas.height = tileH;

      for (let row = -1; row <= 5; row++) {
        const cy = row * R * 1.5;
        const xs = row % 2 !== 0 ? dx : 0;
        for (let col = -1; col <= cols + 1; col++) {
          const cx = col * dx * 2 + xs;
          const wc = ((col % cols) + cols) % cols;
          const wr = ((row % 4) + 4) % 4;

          paintShape(ctx, polyPath([[cx, cy - R], [cx + dx, cy - R * 0.5], [cx, cy], [cx - dx, cy - R * 0.5]]), {
            material: mats.ground, cx, cy: cy - R * 0.5, span: R * 1.2,
            grainAngle: 0, pieceSeed: hash(seed, wc, wr, 701), grade: state.grade, mode, hitColor: "#010000", kerfWidth: seamW, kerfColor: seamStroke, shadeBias: 14
          });
          paintShape(ctx, polyPath([[cx - dx, cy - R * 0.5], [cx, cy], [cx, cy + R], [cx - dx, cy + R * 0.5]]), {
            material: mats.motif, cx: cx - dx * 0.5, cy: cy + R * 0.25, span: R * 1.2,
            grainAngle: Math.PI / 6, pieceSeed: hash(seed, wc, wr, 702), grade: state.grade, mode, hitColor: "#020000", kerfWidth: seamW, kerfColor: seamStroke, shadeBias: 0
          });
          paintShape(ctx, polyPath([[cx, cy], [cx + dx, cy - R * 0.5], [cx + dx, cy + R * 0.5], [cx, cy + R]]), {
            material: mats.accent, cx: cx + dx * 0.5, cy: cy + R * 0.25, span: R * 1.2,
            grainAngle: -Math.PI / 6, pieceSeed: hash(seed, wc, wr, 703), grade: state.grade, mode, hitColor: "#030000", kerfWidth: seamW, kerfColor: seamStroke, shadeBias: -18
          });
        }
      }
      return canvas;
    }
  }

  function getScaleMultiplier(scaleKey) {
    return scaleKey === "compact" ? 0.8 : scaleKey === "grand" ? 1.28 : 1.0;
  }

  // P0-2: Blank Canvas ALWAYS uses independent 600x600mm modular square (scaled S/M/L),
  // NEVER inheriting previous preset dimensions (e.g. Chevron 90x600 or Herringbone 90x540).
  function getPhysicalModuleMm(state) {
    const mult = getScaleMultiplier(state.scale);
    if (state.mode === "blank") {
      const mm = Math.round(600 * mult);
      return [mm, mm];
    }
    const p = getPreset(state.preset);
    return [Math.round(p.baseMm[0] * mult), Math.round(p.baseMm[1] * mult)];
  }

  function getRepeatTileMm(state) {
    const [wMm] = getPhysicalModuleMm(state);
    if (state.mode === "blank") return wMm;
    if (state.preset === "chevron" || state.preset === "herringbone") return Math.round(wMm * 14);
    if (state.preset === "diamond") return Math.round(wMm * 4.5);
    return wMm;
  }

  // Render Main Canvas Stage ("unit" single panel spotlight OR "floor" seamless tiled view)
  function renderStage(canvas, state, tileCanvas) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const dpr = Math.max(1, w / Math.max(1, canvas.clientWidth || window.innerWidth));
    const isDark = state.theme === "dark";
    const isNarrow = window.innerWidth <= 960;

    ctx.clearRect(0, 0, w, h);

    if (state.view === "unit") {
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 20 * dpr, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      if (isDark) {
        bgGrad.addColorStop(0, "#231f1b");
        bgGrad.addColorStop(1, "#110f0d");
      } else {
        bgGrad.addColorStop(0, "#f5f2eb");
        bgGrad.addColorStop(1, "#dfd9ce");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const safeX = (isNarrow ? 36 : 320) * dpr;
      const safeY = (isNarrow ? 82 : 210) * dpr;
      const maxDim = Math.min(w - safeX, h - safeY, 640 * dpr);
      const boxW = Math.max(160 * dpr, maxDim);
      const boxH = boxW * (tileCanvas.height / tileCanvas.width);
      const bx = (w - boxW) * 0.5;
      const by = (h - boxH) * 0.5 - (isNarrow ? 8 : 10) * dpr;

      // Soft architectural plinth shadow
      ctx.save();
      ctx.shadowColor = isDark ? "rgba(0,0,0,0.68)" : "rgba(28,22,16,0.22)";
      ctx.shadowBlur = 46 * dpr;
      ctx.shadowOffsetY = 18 * dpr;
      ctx.fillStyle = "#1a1612";
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.restore();

      ctx.drawImage(tileCanvas, bx, by, boxW, boxH);

      // Blank Canvas Interactive Guides, Selection Halo & Live Curve Drawing Overlay
      if (state.mode === "blank") {
        ctx.save();
        ctx.beginPath();
        ctx.rect(bx, by, boxW, boxH);
        ctx.clip();

        // Dual-contrast dashed guide helper (always readable on both pale Nordic/Ash & dark Walnut!)
        const drawDualGuide = (traceFn, dash, alphaScale = 1) => {
          ctx.setLineDash(dash.map((v) => v * dpr));
          ctx.strokeStyle = `rgba(26, 20, 14, ${0.42 * alphaScale})`;
          ctx.lineWidth = 2.0 * dpr;
          ctx.beginPath();
          traceFn();
          ctx.stroke();
          ctx.strokeStyle = `rgba(255, 244, 218, ${0.78 * alphaScale})`;
          ctx.lineWidth = 1.05 * dpr;
          ctx.beginPath();
          traceFn();
          ctx.stroke();
        };

        // Quadrant symmetry axis guides
        if (state.symmetry !== "1x") {
          drawDualGuide(() => {
            ctx.moveTo(bx + boxW * 0.5, by);
            ctx.lineTo(bx + boxW * 0.5, by + boxH);
            ctx.moveTo(bx, by + boxH * 0.5);
            ctx.lineTo(bx + boxW, by + boxH * 0.5);
          }, [6, 5], 1.0);
        }

        // Optional 45° Diagonal Guides
        if (state.snapDiag) {
          drawDualGuide(() => {
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + boxW, by + boxH);
            ctx.moveTo(bx + boxW, by);
            ctx.lineTo(bx, by + boxH);
          }, [4, 6], 0.72);
        }
        ctx.setLineDash([]);

        // Empty canvas onboarding prompt
        if (!state.customElements || state.customElements.length === 0) {
          const pillH = 48 * dpr;
          const pillY = by + boxH * 0.5 - pillH * 0.5;
          ctx.fillStyle = "rgba(18, 15, 13, 0.72)";
          ctx.beginPath();
          ctx.roundRect(bx + boxW * 0.08, pillY, boxW * 0.84, pillH, 12 * dpr);
          ctx.fill();
          ctx.fillStyle = "#f4efe6";
          ctx.font = `500 ${Math.round(12.5 * dpr)}px "Inter", sans-serif`;
          ctx.textAlign = "center";
          const hint = state.lang === "zh"
            ? "点击左侧嵌花组件、〰 自由画弧线，或 ✦ 灵感起稿开始创作"
            : "Click inlay shapes on left, 〰 Draw Curve, or ✦ Auto Sketch";
          ctx.fillText(hint, bx + boxW * 0.5, pillY + pillH * 0.61);
        }

        // Live freehand curve drawing stroke preview (mirrored live!)
        if (state.liveStroke && state.liveStroke.length > 1) {
          const strokeCopies = (pt) => {
            if (state.symmetry === "1x") return [pt];
            const f = [
              pt,
              [1 - pt[0], pt[1]],
              [pt[0], 1 - pt[1]],
              [1 - pt[0], 1 - pt[1]]
            ];
            if (state.symmetry === "4x") return f;
            return [...f, [pt[1], pt[0]], [1 - pt[1], pt[0]], [pt[1], 1 - pt[0]], [1 - pt[1], 1 - pt[0]]];
          };
          const numCopies = state.symmetry === "8x" ? 8 : state.symmetry === "4x" ? 4 : 1;
          ctx.strokeStyle = "#e7ce98";
          ctx.lineWidth = 2.8 * dpr;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          for (let c = 0; c < numCopies; c++) {
            ctx.beginPath();
            state.liveStroke.forEach((p, idx) => {
              const cp = strokeCopies(p)[c];
              const x = bx + cp[0] * boxW;
              const y = by + cp[1] * boxH;
              if (idx === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            });
            ctx.stroke();
          }
        }

        ctx.restore();

        // Draw selected element brass anchor indicator outside clip so corners never clip
        if (state.selectedElId !== null && state.customElements[state.selectedElId]) {
          const sel = state.customElements[state.selectedElId];
          const sx = bx + sel.x * boxW;
          const sy = by + sel.y * boxH;
          ctx.save();
          ctx.strokeStyle = "#e7ce98";
          ctx.lineWidth = 2 * dpr;
          ctx.beginPath();
          ctx.arc(sx, sy, 12 * dpr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#c5a065";
          ctx.beginPath();
          ctx.arc(sx, sy, 4 * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Crisp DPR-scaled architectural dimension callout beneath module
      const [mw, mh] = getPhysicalModuleMm(state);
      ctx.save();
      ctx.strokeStyle = isDark ? "rgba(244,239,230,0.34)" : "rgba(28,24,20,0.34)";
      ctx.lineWidth = 1.1 * dpr;
      const ly = by + boxH + 16 * dpr;
      ctx.beginPath();
      ctx.moveTo(bx, ly - 5 * dpr);
      ctx.lineTo(bx, ly);
      ctx.lineTo(bx + boxW, ly);
      ctx.lineTo(bx + boxW, ly - 5 * dpr);
      ctx.stroke();

      ctx.fillStyle = isDark ? "rgba(244,239,230,0.82)" : "rgba(28,24,20,0.82)";
      ctx.font = `500 ${Math.round(11.5 * dpr)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      const isLinearPlank = state.mode !== "blank" && (state.preset === "chevron" || state.preset === "herringbone");
      const label = state.lang === "zh"
        ? (isLinearPlank
            ? `单板 ${mw} × ${mh} × 15 mm (参考)  ·  ${state.grade} 级`
            : `模块 ${mw} × ${mh} × 15 mm (参考)  ·  ${state.grade} 级`)
        : (isLinearPlank
            ? `Plank ${mw} × ${mh} × 15 mm (Ref.)  ·  Grade ${state.grade}`
            : `Module ${mw} × ${mh} × 15 mm (Ref.)  ·  Grade ${state.grade}`);
      ctx.fillText(label, w * 0.5, ly + 17 * dpr);
      ctx.restore();

      return { boxX: bx, boxY: by, boxW, boxH };
    }

    // FULL FLOOR SEAMLESS VIEW (P0-2: Blank Canvas never inherits Herringbone -45° rotation or plank scale!)
    const mult = getScaleMultiplier(state.scale);
    const isLinearPlank = state.mode !== "blank" && (state.preset === "chevron" || state.preset === "herringbone");
    const baseScale = isLinearPlank ? 0.72 : 0.44;
    const renderScale = baseScale * mult * (Math.min(w, h) / 760);

    const pat = ctx.createPattern(tileCanvas, "repeat");
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    if (state.mode !== "blank" && state.preset === "herringbone") ctx.rotate(-Math.PI / 4);
    ctx.scale(renderScale, renderScale);
    const diag = Math.hypot(w, h) / renderScale;
    ctx.fillStyle = pat;
    ctx.fillRect(-diag, -diag, diag * 2, diag * 2);
    ctx.restore();

    // Subtle directional natural daylight gradient across the room floor
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, "rgba(255, 248, 236, 0.08)");
    sheen.addColorStop(0.55, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(1, "rgba(12, 9, 7, 0.16)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Crisp DPR-scaled physical 1000mm scale bar (parked cleanly left-of-center away from top-right pills!)
    if (state.showRuler) {
      const tilePx = tileCanvas.width * renderScale;
      const tileMm = getRepeatTileMm(state);
      const pxPerMm = tilePx / tileMm;
      let barMm = 1000;
      let barPx = barMm * pxPerMm;
      if (barPx > w * 0.28) {
        barMm = 500;
        barPx = barMm * pxPerMm;
      } else if (barPx < 85 * dpr) {
        barMm = 2000;
        barPx = barMm * pxPerMm;
      }

      const padX = 14 * dpr;
      const pillH = 30 * dpr;
      const bx = (isNarrow ? 14 : 246) * dpr + padX;
      const pillTop = (isNarrow ? 12 : 16) * dpr;
      const lineY = pillTop + pillH - 7 * dpr;

      ctx.save();
      ctx.fillStyle = "rgba(18, 15, 13, 0.82)";
      ctx.strokeStyle = "rgba(255, 248, 236, 0.18)";
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.roundRect(bx - padX, pillTop, barPx + padX * 2, pillH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#f4efe6";
      ctx.lineWidth = 1.4 * dpr;
      ctx.beginPath();
      ctx.moveTo(bx, lineY - 4 * dpr);
      ctx.lineTo(bx, lineY);
      ctx.lineTo(bx + barPx, lineY);
      ctx.lineTo(bx + barPx, lineY - 4 * dpr);
      ctx.stroke();

      ctx.fillStyle = "#f4efe6";
      ctx.font = `500 ${Math.round(10.5 * dpr)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.fillText(`${barMm} mm (${(barMm / 1000).toFixed(1)} m)`, bx + barPx * 0.5, pillTop + 13.5 * dpr);
      ctx.restore();
    }

    return null;
  }

  return {
    loadTextures,
    getBakedVeneer,
    buildSeamlessTile,
    renderStage,
    getMat,
    getPreset,
    getPhysicalModuleMm,
    getRepeatTileMm
  };
})();
