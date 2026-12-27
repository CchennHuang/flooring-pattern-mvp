/* Play-First Engineered Wood Marquetry & Parquet Data (PRD v1.1) */

// Working placeholder brand constant — formal brand naming will follow brand_naming SOP separately
const BRAND = {
  name: "PARQUETA",
  subtitleEn: "Engineered Marquetry & Parquet Concept Tool (Internal Demo)",
  subtitleZh: "多层复合艺术拼花概念工具（内部演示版）"
};

const FLOOR_DATA = {
  // 8 Dual-Track Presets (4 Curved Cross-Tile Art Marquetry + 4 Classic Architectural Parquet)
  presets: [
    // Track A: Ultra-Fine Curved Art Marquetry (Changzhou Craft Benchmark)
    {
      id: "rosette",
      track: "marquetry",
      code: "ROSE",
      nameEn: "Botanical Rosette",
      nameZh: "花卉细木镶嵌",
      wastePct: 18,
      baseMm: [600, 600],
      priceRangeM2: [165, 290],
      panelPrice: 189,
      defaultPalette: { ground: "oak_natural", motif: "oak_honey", accent: "oak_smoked", trim: "oak_nordic" },
      svg: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.2">
        <rect x="2" y="2" width="32" height="32" opacity="0.35"/>
        <circle cx="18" cy="18" r="5"/>
        <path d="M18 6C21 10 21 13 18 13C15 13 15 10 18 6Z M18 30C21 26 21 23 18 23C15 23 15 26 18 30Z M6 18C10 15 13 15 13 18C13 21 10 21 6 18Z M30 18C26 15 23 15 23 18C23 21 26 21 30 18Z"/>
        <path d="M2 12C7 10 10 7 12 2M34 12C29 10 26 7 24 2M2 24C7 26 10 29 12 34M34 24C29 26 26 29 24 34" opacity="0.75"/>
      </svg>`
    },
    {
      id: "arabesque",
      track: "marquetry",
      code: "ARAB",
      nameEn: "Curved Arabesque",
      nameZh: "曲线卷草纹",
      wastePct: 18,
      baseMm: [600, 600],
      priceRangeM2: [160, 275],
      panelPrice: 189,
      defaultPalette: { ground: "oak_nordic", motif: "oak_smoked", accent: "walnut_black", trim: "brass_brushed" },
      svg: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.2">
        <rect x="2" y="2" width="32" height="32" opacity="0.35"/>
        <path d="M18 2C24 8 28 12 34 18C28 24 24 28 18 34C12 28 8 24 2 18C8 12 12 8 18 2Z"/>
        <path d="M10 10C15 15 21 15 26 10M10 26C15 21 21 21 26 26" opacity="0.7"/>
        <circle cx="18" cy="18" r="3.5"/>
      </svg>`
    },
    {
      id: "artdeco",
      track: "marquetry",
      code: "DECO",
      nameEn: "Art Deco Fan",
      nameZh: "装饰艺术弧扇",
      wastePct: 18,
      baseMm: [600, 600],
      priceRangeM2: [155, 260],
      panelPrice: 179,
      defaultPalette: { ground: "walnut_black", motif: "oak_honey", accent: "oak_natural", trim: "brass_brushed" },
      svg: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.2">
        <path d="M2 20A16 16 0 0 1 34 20M6 20A12 12 0 0 1 30 20M11 20A7 7 0 0 1 25 20"/>
        <path d="M18 20L18 4M18 20L8 8M18 20L28 8M2 34A16 16 0 0 1 18 18M34 34A16 16 0 0 0 18 18"/>
      </svg>`
    },
    {
      id: "medallion",
      track: "marquetry",
      code: "MEDL",
      nameEn: "Petal Medallion",
      nameZh: "花瓣圆心方格",
      wastePct: 18,
      baseMm: [800, 800],
      priceRangeM2: [175, 310],
      panelPrice: 199,
      defaultPalette: { ground: "oak_natural", motif: "walnut_black", accent: "oak_chestnut", trim: "oak_nordic" },
      svg: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.2">
        <rect x="2" y="2" width="32" height="32"/>
        <rect x="6" y="6" width="24" height="24" opacity="0.5"/>
        <circle cx="18" cy="18" r="10"/>
        <path d="M18 8L20.5 15.5L28 18L20.5 20.5L18 28L15.5 20.5L8 18L15.5 15.5Z"/>
      </svg>`
    },

    // Track B: Classic Architectural Parquet (Cash-Flow Core)
    {
      id: "chevron",
      track: "classic",
      code: "CHV",
      nameEn: "French Chevron",
      nameZh: "法式鱼骨",
      wastePct: 22,
      baseMm: [90, 600],
      supportsAngle: true,
      priceRangeM2: [110, 175],
      panelPrice: 149,
      defaultPalette: { ground: "oak_natural", motif: "oak_smoked", accent: "oak_honey", trim: "wenge_line" },
      svg: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.25">
        <path d="M3 11L18 4L33 11M3 20L18 13L33 20M3 29L18 22L33 29M18 4V33"/>
      </svg>`
    },
    {
      id: "herringbone",
      track: "classic",
      code: "HRB",
      nameEn: "Herringbone",
      nameZh: "意式人字",
      wastePct: 18,
      baseMm: [90, 540],
      priceRangeM2: [105, 165],
      panelPrice: 149,
      defaultPalette: { ground: "oak_honey", motif: "oak_natural", accent: "oak_smoked", trim: "wenge_line" },
      svg: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.2">
        <path d="M6 14L14 6L20 12L12 20Z M15 16L23 8L29 14L21 22Z M12 20L20 28L14 34L6 26Z M21 22L29 30L23 36L15 28Z"/>
      </svg>`
    },
    {
      id: "versailles",
      track: "classic",
      code: "VRS",
      nameEn: "Versailles",
      nameZh: "凡尔赛方格",
      wastePct: 18,
      baseMm: [600, 600],
      priceRangeM2: [135, 220],
      panelPrice: 159,
      defaultPalette: { ground: "oak_natural", motif: "oak_smoked", accent: "oak_honey", trim: "brass_brushed" },
      svg: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.2">
        <rect x="3" y="3" width="30" height="30"/><rect x="8" y="8" width="20" height="20"/>
        <path d="M8 18L18 8L28 18L18 28Z M13 13L23 23 M23 13L13 23"/>
      </svg>`
    },
    {
      id: "diamond",
      track: "classic",
      code: "CUBE",
      nameEn: "Tumbling Cube",
      nameZh: "立体菱形",
      wastePct: 20,
      baseMm: [240, 240],
      priceRangeM2: [130, 210],
      panelPrice: 159,
      defaultPalette: { ground: "oak_nordic", motif: "oak_honey", accent: "walnut_black", trim: "wenge_line" },
      svg: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.2">
        <path d="M18 4L31 11V25L18 32L5 25V11L18 4Z M18 18V32 M18 18L5 11 M18 18L31 11"/>
      </svg>`
    }
  ],

  // 14 Illustrative Engineered Wood & Trim Tones mapped across 9 distinct real photographic species & metal scans
  // (Pending factory stocked catalog verification & physical slab scan replacement)
  materials: [
    { id: "oak_nordic", code: "NRD", nameEn: "Bleached Nordic Oak", nameZh: "北欧漂白橡", hex: "#E1D6C3", dark: "#C3B49B", light: "#F2EBDE", type: "wood", texBase: "nordic", crop: [0, 0, 1, 1], texScale: 0.62, tintAlpha: 0.03, bright: 1.03, sat: 0.94, contrast: 1.06 },
    { id: "ash_chalk", code: "CHK", nameEn: "Rift-Cut Pale Ash", nameZh: "直纹粉白蜡木", hex: "#D8CEBC", dark: "#B5AA97", light: "#ECE5D9", type: "wood", texBase: "ash_rift", crop: [0, 0, 1, 1], texScale: 0.56, tintAlpha: 0.03, bright: 1.02, sat: 0.92, contrast: 1.08 },
    { id: "oak_natural", code: "OAK", nameEn: "Natural European Oak", nameZh: "本色欧洲白橡", hex: "#C6A679", dark: "#9D7D52", light: "#DFC59F", type: "wood", texBase: "oak", crop: [0, 0, 1, 1], texScale: 0.64, tintAlpha: 0.02, bright: 1.02, sat: 1.04, contrast: 1.08 },
    { id: "oak_honey", code: "HNY", nameEn: "Warm Honey Oak", nameZh: "琥珀暖橡", hex: "#BA884B", dark: "#8C5F2C", light: "#D5A76C", type: "wood", texBase: "oak", crop: [0.06, 0.14, 0.88, 0.78], texScale: 0.6, tintAlpha: 0.28, bright: 0.98, sat: 1.28, contrast: 1.1 },
    { id: "teak_gold", code: "TEK", nameEn: "Golden Burmese Teak", nameZh: "金丝缅甸柚木", hex: "#A87444", dark: "#7B4B20", light: "#C79260", type: "wood", texBase: "teak", crop: [0, 0, 1, 1], texScale: 0.6, tintAlpha: 0.03, bright: 1.02, sat: 1.06, contrast: 1.08 },
    { id: "oak_drift", code: "DRF", nameEn: "Driftwood Taupe Ash", nameZh: "浮木烟灰直纹", hex: "#9E9283", dark: "#7B6F61", light: "#B9AEA0", type: "wood", texBase: "ash_rift", crop: [0.05, 0.1, 0.9, 0.8], texScale: 0.58, tintAlpha: 0.34, bright: 0.76, sat: 0.52, contrast: 1.14 },
    { id: "oak_chestnut", code: "CHS", nameEn: "Roasted Chestnut", nameZh: "烘烤栗棕木", hex: "#8B5E3E", dark: "#623D24", light: "#AA7B59", type: "wood", texBase: "teak", crop: [0.08, 0.12, 0.85, 0.8], texScale: 0.62, tintAlpha: 0.3, bright: 0.82, sat: 1.12, contrast: 1.12 },
    { id: "oak_smoked", code: "SMK", nameEn: "Reactive Smoked Oak", nameZh: "反应烟熏橡", hex: "#765F4B", dark: "#513E2E", light: "#957C66", type: "wood", texBase: "smoked", crop: [0, 0, 1, 1], texScale: 0.64, tintAlpha: 0.03, bright: 1.02, sat: 1.06, contrast: 1.1 },
    { id: "walnut_black", code: "WLN", nameEn: "American Black Walnut", nameZh: "北美黑胡桃", hex: "#5A3E2E", dark: "#3A251A", light: "#7C5A46", type: "wood", texBase: "walnut", crop: [0, 0, 1, 1], texScale: 0.66, tintAlpha: 0.03, bright: 1.04, sat: 1.08, contrast: 1.12 },
    { id: "oak_espresso", code: "ESP", nameEn: "Thermo Espresso Oak", nameZh: "炭烤深咖橡", hex: "#433126", dark: "#281C15", light: "#5F493C", type: "wood", texBase: "smoked", crop: [0.08, 0.12, 0.84, 0.76], texScale: 0.58, tintAlpha: 0.32, bright: 0.64, sat: 1.04, contrast: 1.16 },
    { id: "oak_charred", code: "CHR", nameEn: "Charred Bog Oak", nameZh: "深碳化乌木橡", hex: "#2A2420", dark: "#181412", light: "#433A35", type: "wood", texBase: "wenge", crop: [0.05, 0.15, 0.9, 0.7], texScale: 0.56, tintAlpha: 0.45, bright: 0.74, sat: 0.35, contrast: 1.18 },
    { id: "wenge_line", code: "WNG", nameEn: "African Wenge", nameZh: "非洲鸡翅乌木", hex: "#33251D", dark: "#1C120D", light: "#52392B", type: "wood", texBase: "wenge", crop: [0, 0, 1, 1], texScale: 0.56, tintAlpha: 0.03, bright: 1.04, sat: 1.06, contrast: 1.12 },
    { id: "brass_brushed", code: "BRS", nameEn: "2mm Brushed Brass", nameZh: "2mm 拉丝黄铜", hex: "#CFA968", dark: "#9D7A3F", light: "#F2DCA8", type: "metal", isMetal: true, texBase: "brass", crop: [0, 0, 1, 1], texScale: 0.48, tintAlpha: 0.03, bright: 1.12, sat: 1.18, contrast: 1.18 },
    { id: "bronze_aged", code: "BRZ", nameEn: "2mm Aged Bronze", nameZh: "2mm 氧化古铜", hex: "#82613D", dark: "#573E24", light: "#B59062", type: "metal", isMetal: true, texBase: "brass", crop: [0, 0.15, 1, 0.7], texScale: 0.48, tintAlpha: 0.45, bright: 0.78, sat: 1.08, contrast: 1.2 }
  ],

  curatedPalettes: [
    { ground: "oak_natural", motif: "oak_honey", accent: "oak_smoked", trim: "oak_nordic" },
    { ground: "oak_nordic", motif: "oak_natural", accent: "oak_drift", trim: "oak_smoked" },
    { ground: "oak_honey", motif: "walnut_black", accent: "oak_chestnut", trim: "brass_brushed" },
    { ground: "oak_smoked", motif: "oak_natural", accent: "oak_espresso", trim: "bronze_aged" },
    { ground: "walnut_black", motif: "oak_honey", accent: "oak_natural", trim: "brass_brushed" },
    { ground: "ash_chalk", motif: "oak_drift", accent: "oak_smoked", trim: "wenge_line" }
  ],

  // Blank Canvas 8 Architectural Wood Marquetry Elements
  blankElements: [
    { id: "petal", nameEn: "Petal", nameZh: "花瓣", svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M14 4C20 9 20 19 14 24C8 19 8 9 14 4Z"/></svg>` },
    { id: "leaf", nameEn: "Sweeping Leaf", nameZh: "弧形叶", svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 23C6 12 12 6 23 5C22 16 16 22 5 23Z"/><path d="M7 21L21 7" opacity="0.5"/></svg>` },
    { id: "qarc", nameEn: "Quarter Arc", nameZh: "贴角弧", svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 4H22A18 18 0 0 1 4 22Z"/></svg>` },
    { id: "wedge", nameEn: "Corner Star", nameZh: "角花菱", svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 4L22 7L14 14L7 22Z"/></svg>` },
    { id: "diamond", nameEn: "Diamond", nameZh: "菱形块", svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><polygon points="14,3 23,14 14,25 5,14"/></svg>` },
    { id: "ogee", nameEn: "Scroll Band", nameZh: "卷草带", svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 22C8 10 20 18 23 6C20 14 10 18 5 22Z"/></svg>` },
    { id: "bar", nameEn: "Border Rail", nameZh: "木框条", svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="10" width="20" height="8"/></svg>` },
    { id: "ring", nameEn: "Medallion", nameZh: "圆心盘", svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="14" cy="14" r="9"/><circle cx="14" cy="14" r="4" opacity="0.6"/></svg>` }
  ],

  // 6 Museum-Grade Architectural Auto Sketches for Blank Canvas
  // Visually audited: continuous cross-tile flow, clean mitered terminations, generous negative space
  autoSketches: [
    {
      name: "Villa Necchi Trellis",
      symmetry: "4x",
      ground: "oak_nordic",
      elements: [
        // Smooth 9-point continuous ogee trellis flowing unbroken through edge nodes across all tiles!
        {
          type: "curve", x: 0.25, y: 0.25, scale: 1.0, rot: 0, grainRot: 45, closed: false, flatEnds: true, mat: "oak_smoked",
          pts: [[-0.25, 0.25], [-0.19, 0.22], [-0.12, 0.16], [-0.06, 0.08], [0.0, 0.0], [0.06, -0.08], [0.12, -0.16], [0.19, -0.22], [0.25, -0.25]]
        },
        {
          type: "curve", x: 0.25, y: 0.25, scale: 0.56, rot: 0, grainRot: 45, closed: false, flatEnds: true, mat: "brass_brushed",
          pts: [[-0.446, 0.446], [-0.34, 0.39], [-0.214, 0.285], [-0.107, 0.143], [0.0, 0.0], [0.107, -0.143], [0.214, -0.285], [0.34, -0.39], [0.446, -0.446]]
        },
        // Crisp dark walnut diamond nodes anchoring every trellis crossing
        { type: "diamond", x: 0.0, y: 0.5, scale: 0.54, rot: 0, grainRot: 0, mat: "walnut_black" },
        { type: "diamond", x: 0.5, y: 0.0, scale: 0.54, rot: 90, grainRot: 0, mat: "walnut_black" },
        // Restrained 4-petal botanical center (clean kiss with medallion ring, zero pinch)
        { type: "petal", x: 0.375, y: 0.375, scale: 0.46, rot: 135, grainRot: 0, mat: "oak_honey" },
        { type: "ring", x: 0.5, y: 0.5, scale: 0.54, rot: 0, grainRot: 0, mat: "walnut_black" }
      ]
    },
    {
      name: "Ritz Paris Medallion",
      symmetry: "4x",
      ground: "oak_natural",
      elements: [
        // Full-span slender framing rails tucked CLEANLY beneath corner medallions (zero blunt gaps!)
        { type: "bar", x: 0.5, y: 0.065, scale: 1.9, rot: 0, grainRot: 0, mat: "oak_smoked" },
        { type: "bar", x: 0.065, y: 0.5, scale: 1.9, rot: 90, grainRot: 0, mat: "oak_smoked" },
        // Stepped cross-tile neoclassical corner roundels capping the rails cleanly
        { type: "qarc", x: 0.0, y: 0.0, scale: 1.06, rot: 0, grainRot: 45, mat: "oak_smoked" },
        { type: "qarc", x: 0.0, y: 0.0, scale: 0.94, rot: 0, grainRot: 45, mat: "brass_brushed" },
        { type: "qarc", x: 0.0, y: 0.0, scale: 0.86, rot: 0, grainRot: 45, mat: "oak_nordic" },
        // Calm, uncluttered salon centerpiece
        { type: "ring", x: 0.5, y: 0.5, scale: 1.38, rot: 0, grainRot: 0, mat: "oak_smoked" },
        { type: "ring", x: 0.5, y: 0.5, scale: 1.12, rot: 0, grainRot: 0, mat: "brass_brushed" },
        { type: "diamond", x: 0.5, y: 0.37, scale: 0.5, rot: 0, grainRot: 0, mat: "oak_honey" },
        { type: "diamond", x: 0.37, y: 0.5, scale: 0.5, rot: 90, grainRot: 0, mat: "oak_honey" }
      ]
    },
    {
      name: "Art Deco Sunburst",
      symmetry: "4x",
      ground: "walnut_black",
      elements: [
        // Sleek concentric brass framing ring with generous breathing space
        { type: "ring", x: 0.5, y: 0.5, scale: 2.18, rot: 0, grainRot: 0, mat: "brass_brushed" },
        // Iconic stepped Art Deco corner stars (unite into dramatic 4-point stars across tiles!)
        { type: "wedge", x: 0.0, y: 0.0, scale: 0.94, rot: 0, grainRot: 45, mat: "oak_honey" },
        { type: "wedge", x: 0.0, y: 0.0, scale: 0.58, rot: 0, grainRot: 45, mat: "brass_brushed" },
        // Clean 8-ray un-split architectural sunburst well inside the brass halo
        { type: "diamond", x: 0.5, y: 0.33, scale: 0.66, rot: 0, grainRot: 0, mat: "oak_honey" },
        { type: "diamond", x: 0.33, y: 0.5, scale: 0.66, rot: 90, grainRot: 0, mat: "oak_honey" },
        { type: "diamond", x: 0.38, y: 0.38, scale: 0.52, rot: 135, grainRot: 0, mat: "oak_nordic" },
        { type: "ring", x: 0.5, y: 0.5, scale: 0.64, rot: 0, grainRot: 0, mat: "brass_brushed" }
      ]
    },
    {
      name: "Palais Peony Marquetry",
      symmetry: "4x",
      ground: "oak_natural",
      elements: [
        // Clean corner circular floral medallions (zero colliding diagonal arms!)
        { type: "qarc", x: 0.0, y: 0.0, scale: 0.88, rot: 0, grainRot: 45, mat: "oak_chestnut" },
        { type: "qarc", x: 0.0, y: 0.0, scale: 0.74, rot: 0, grainRot: 45, mat: "oak_nordic" },
        // Crisp 8-petal layered botanical peony (4 cardinal + 4 diagonal, zero overlap pinch!)
        { type: "petal", x: 0.5, y: 0.31, scale: 0.76, rot: 0, grainRot: 0, mat: "oak_nordic" },
        { type: "petal", x: 0.31, y: 0.5, scale: 0.76, rot: 90, grainRot: 0, mat: "oak_nordic" },
        { type: "petal", x: 0.5, y: 0.33, scale: 0.54, rot: 0, grainRot: 0, mat: "oak_smoked" },
        { type: "petal", x: 0.33, y: 0.5, scale: 0.54, rot: 90, grainRot: 0, mat: "oak_smoked" },
        { type: "leaf", x: 0.35, y: 0.35, scale: 0.62, rot: 45, grainRot: 0, mat: "oak_honey" },
        { type: "ring", x: 0.5, y: 0.5, scale: 0.62, rot: 0, grainRot: 0, mat: "brass_brushed" }
      ]
    },
    {
      name: "Kyoto Kumiko Grid",
      symmetry: "4x",
      ground: "ash_chalk",
      elements: [
        // Clean orthogonal modernist Kumiko frames — exact butt-joint lengths + brass/walnut corner pins (zero double overlaps!)
        { type: "bar", x: 0.5, y: 0.14, scale: 1.76, rot: 0, grainRot: 0, mat: "oak_drift" },
        { type: "bar", x: 0.14, y: 0.5, scale: 1.48, rot: 90, grainRot: 0, mat: "oak_drift" },
        { type: "bar", x: 0.5, y: 0.33, scale: 0.8, rot: 0, grainRot: 0, mat: "oak_smoked" },
        { type: "bar", x: 0.33, y: 0.5, scale: 0.68, rot: 90, grainRot: 0, mat: "oak_smoked" },
        { type: "diamond", x: 0.14, y: 0.14, scale: 0.24, rot: 45, grainRot: 0, mat: "brass_brushed" },
        { type: "diamond", x: 0.33, y: 0.33, scale: 0.13, rot: 45, grainRot: 0, mat: "brass_brushed" },
        { type: "diamond", x: 0.5, y: 0.5, scale: 0.36, rot: 0, grainRot: 0, mat: "wenge_line" }
      ]
    },
    {
      name: "Atelier Archway Weave",
      symmetry: "4x",
      ground: "oak_honey",
      elements: [
        // Continuous cross-tile sweeping archways that weave smoothly across every seam in Full Floor!
        {
          type: "curve", x: 0.25, y: 0.25, scale: 1.0, rot: 0, grainRot: 45, closed: false, flatEnds: true, mat: "oak_espresso",
          pts: [[-0.25, 0.0], [-0.21, -0.09], [-0.14, -0.16], [-0.05, -0.22], [0.0, -0.25]]
        },
        {
          type: "curve", x: 0.25, y: 0.25, scale: 1.0, rot: 0, grainRot: 45, closed: false, flatEnds: true, mat: "oak_nordic",
          pts: [[-0.25, 0.12], [-0.17, 0.05], [-0.07, -0.04], [0.04, -0.14], [0.12, -0.25]]
        },
        { type: "ring", x: 0.5, y: 0.5, scale: 1.05, rot: 0, grainRot: 0, mat: "oak_espresso" },
        { type: "ring", x: 0.5, y: 0.5, scale: 0.82, rot: 0, grainRot: 0, mat: "brass_brushed" },
        { type: "diamond", x: 0.5, y: 0.5, scale: 0.44, rot: 0, grainRot: 0, mat: "oak_nordic" }
      ]
    }
  ],

  inroomScenes: [
    {
      id: "mayfair",
      nameEn: "London Mayfair Residence",
      nameZh: "伦敦梅菲尔豪宅客厅",
      promptScene: "a sunlit high-ceiling London Mayfair Georgian townhouse living salon with pale limestone fireplace, tall sash windows casting soft angled afternoon daylight, low bouclé linen sofa, travertine coffee table, understated architectural elegance"
    },
    {
      id: "dubai",
      nameEn: "Dubai Villa Grand Foyer",
      nameZh: "迪拜别墅挑高玄关",
      promptScene: "a monumental double-height luxury Dubai private villa entrance foyer with warm fluted limestone walls, dramatic natural skylight beams, minimalist sculptural bronze console, serene desert-modern architectural luxury"
    },
    {
      id: "hotel",
      nameEn: "Boutique Hotel Salon",
      nameZh: "精品酒店大堂酒廊",
      promptScene: "an intimate Parisian-meets-Sydney five-star boutique hotel lobby lounge with warm plaster arches, smoked walnut wall paneling, brushed brass sconces, tailored cognac leather seating, warm 3000K golden evening glow"
    },
    {
      id: "gallery",
      nameEn: "Architectural Gallery",
      nameZh: "现代建筑画廊",
      promptScene: "a serene museum-grade minimalist architectural gallery with soft diffused north skylight, lime-washed off-white walls, shadow-gap skirting, a single monolithic stone plinth, calm gallery atmosphere"
    }
  ],

  i18n: {
    en: {
      demoBadge: "Working Title · Internal Demo",
      tagline: "Engineered Marquetry & Parquet Concept Tool",
      viewUnit: "Unit",
      viewFloor: "Full Floor",
      viewInRoom: "AI Room Render Kit",
      share: "Share",
      exportTexture: "Export Texture",
      controlsBtn: "Specs",
      presetsTitle: "Presets",
      modePresets: "Presets",
      modeBlank: "Blank Canvas",
      drawCurve: "Draw Curve",
      autoSketch: "Auto Sketch",
      symmetryLabel: "Symmetry",
      elementsLabel: "Inlay Elements (Click)",
      guidesLabel: "Guides & Snap",
      snapEdge: "Corner / Edge",
      snapDiag: "45° Diag",
      undo: "Undo",
      clear: "Clear",
      selGrain: "Grain ↻",
      alignCorner: "Corner",
      alignDiag: "45°",
      alignCenter: "Center",
      groupMarquetry: "Curved Marquetry",
      groupClassic: "Classic Parquet",
      gradeLabel: "Grade",
      seamLabel: "Seam",
      seamBevel: "Bevel",
      seamBrass: "2mm Brass",
      scaleLabel: "Scale",
      scaleS: "S",
      scaleM: "M",
      scaleL: "L",
      angleLabel: "Angle",
      slotGround: "Ground",
      slotMotif: "Motif",
      slotAccent: "Leaf / Tone",
      slotTrim: "Rim / Inlay",
      shortSwatch: "Swatches",
      shortPanel: "1:1 Panel",
      makeItReal: "Make it real",
      inroomEyebrow: "EXTERNAL AI RENDER KIT (NOT AN IN-APP RENDERER)",
      inroomHeading: "Export pattern + prompt for external AI tools",
      inroomDesc: "This page does not render rooms in-browser. Download the 1600px seamless tile PNG and paste the reference prompt into external AI tools (Google Flow, Midjourney, Nano Banana). Generated images are conceptual previews and must be verified manually against physical samples.",
      inroomExternalNote: "External AI workflow only: export the reference pattern PNG and copy the suggested prompt into Google Flow, Midjourney, or Nano Banana. Visual outputs are conceptual references — actual wood tone, scale, and joinery must be verified manually with physical samples.",
      step1Title: "Download seamless reference tile PNG",
      step1Btn: "1. Download Pattern (1600px PNG)",
      step2Title: "Copy prompt for external AI tool",
      step2Btn: "2. Copy Prompt for Flow / Midjourney",
      drawerEyebrow: "INTERNAL DEMO · DRAFT PRICING & SPEC PENDING FACTORY VERIFICATION",
      drawerTitle: "Make this floor real",
      internalDemoBanner: "<strong>Internal Demo Draft:</strong> Working title, illustrative wood palette, 15/4mm thickness, ~$85 / ~$149–$209 sample estimates, $/m² ranges, dispatch timelines, order-credit and breakage terms are unverified reference placeholders pending factory &amp; freight verification. No live checkout or server submission is connected.",
      copy: "Copy",
      tier1Kicker: "01 · TOUCH & FINISH (DRAFT SPEC)",
      tier1Title: "Material Swatch Box",
      shipIncl: "Est. Shipped · Credit TBD",
      tier1Desc: "Proposed format: 100×150mm illustrative wood finish slices from your recipe, 15/4mm structure reference, trim insert, plus an AB vs ABCD grade comparison card. Dispatch window (5–7d) &amp; order credit pending factory verification.",
      tier1Btn: "Preview Swatch Request Payload (Demo)",
      tier2Kicker: "02 · VERIFY JOINERY & PRECISION (DRAFT SPEC)",
      tier2Title: "1:1 Assembled Pattern Panel",
      tier2Desc: "Proposed format: an assembled sample panel (450×450mm or 1 full 600×600mm module — final size pending factory confirmation) to verify bevel depth, curved marquetry tolerances, and grain alignment. Lead time (7–12d) unverified.",
      tier2Btn: "Preview 1:1 Panel Request Payload (Demo)",
      tier3Kicker: "03 · PROJECT VOLUME & BESPOKE ARTWORK",
      tier3Title: "Project Quote Spec Builder (Demo)",
      freeLabel: "Free",
      reply24h: "Reference Estimate Only",
      netAreaLabel: "Net Floor Area",
      atticStockLabel: "Same-lot attic stock (1 box · est.)",
      recommendedOrder: "Recommended order",
      estRangeLabel: "Unverified material ref. (excl. freight/duty)",
      destLabel: "Destination",
      roleLabel: "Your Role",
      roleDesigner: "Interior Designer / Architect",
      roleOwner: "Private Homeowner",
      roleHospitality: "Hospitality / Commercial",
      contactLabel: "Email, WhatsApp (+phone), or WeChat ID",
      bespokeArtLabel: "I have custom curved floral / medallion artwork to develop (Bespoke Art Marquetry)",
      submitQuoteBtn: "Generate Demo Quote Payload (Local Only) →",
      formDemoNote: "Demo preview only: validates input and outputs a local JSON spec sheet for review. Does not submit an order, charge payment, or transmit personal data.",
      trustTitle: "PROPOSED DELIVERY PROTOCOL (DRAFT · PENDING FACTORY CONFIRMATION)",
      trust1: "<strong>50% Deposit (Wire / T/T · Draft)</strong> → Manual 1:1 Shop Drawing &amp; perimeter cut map confirmation before milling.",
      trust2: "<strong>Dry-Lay Video Check (Draft)</strong> → Single dye-lot production with factory dry-lay video review prior to balance payment.",
      trust3: "<strong>Export Packaging &amp; Breakage Terms (TBD)</strong> → Moisture-sealed cartons on ISPM 15 pallets; transit breakage coverage to be finalized with factory &amp; forwarder.",
      trust4: "<strong>Supply-Only Site Guide</strong> → No site installation; includes bilingual NWFA 48–72h acclimation &amp; 10–15mm expansion gap reference.",
      exportEyebrow: "FOR SKETCHUP · V-RAY · ENSCAPE · BLENDER · REVIT",
      exportTitle: "Export Seamless Textures & Spec Card",
      diffuseLabel: "Seamless Diffuse (Veneer Preview)",
      bumpLabel: "Bevel & Grain Bump / Height Map",
      freeDiffuseTitle: "Free 1024px Seamless Diffuse PNG",
      dlPngBtn: "Download PNG",
      proPackTitle: "2048px Full PBR Pack + Printable Spec Card (Demo Gate Preview)",
      proPackDesc: "Enter a valid email format to preview the planned studio unlock flow and download 2048px Diffuse + 2048px Bump + Spec Sheet locally. Demo only — no email is saved or sent to any server.",
      unlockBtn: "Preview Unlock (Local)",
      openSpecBtn: "Printable Spec Card",
      receiptEyebrow: "INTERNAL DEMO PAYLOAD · NOT SUBMITTED · NO PAYMENT"
    },
    zh: {
      demoBadge: "暂定名 · 内部演示",
      tagline: "多层复合艺术拼花概念工具",
      viewUnit: "单模块",
      viewFloor: "满铺通铺",
      viewInRoom: "AI 实景提示词包",
      share: "分享配方",
      exportTexture: "导出贴图",
      controlsBtn: "参数",
      presetsTitle: "母版预设",
      modePresets: "经典母版",
      modeBlank: "空白自由画",
      drawCurve: "自由画弧线",
      autoSketch: "灵感起稿",
      symmetryLabel: "镜像对称",
      elementsLabel: "嵌花组件（点击）",
      guidesLabel: "对齐与磁吸",
      snapEdge: "角/边磁吸",
      snapDiag: "45°对角线",
      undo: "撤销",
      clear: "清空",
      selGrain: "木纹 ↻",
      alignCorner: "贴角",
      alignDiag: "45°线",
      alignCenter: "居中",
      groupMarquetry: "超精细曲线镶嵌",
      groupClassic: "经典建筑拼花",
      gradeLabel: "等级",
      seamLabel: "接缝",
      seamBevel: "微倒角",
      seamBrass: "2mm黄铜",
      scaleLabel: "尺度",
      scaleS: "精巧",
      scaleM: "标准",
      scaleL: "大尺",
      angleLabel: "角度",
      slotGround: "底木",
      slotMotif: "主花木",
      slotAccent: "辅叶木",
      slotTrim: "包边/嵌条",
      shortSwatch: "色卡盒",
      shortPanel: "1:1样板",
      makeItReal: "落地定制",
      inroomEyebrow: "外部 AI 生图素材包（非站内渲染）",
      inroomHeading: "导出拼花底图与提示词，前往外部 AI 生成意向图",
      inroomDesc: "本页面不在站内直接渲染房间：请下载 1600px 无缝参考底图并复制参考提示词，粘贴至外部 AI 工具（Google Flow / Midjourney / Nano Banana）生成空间意向图。AI 效果仅供概念参考，真实尺寸、木纹与色差须以实物样板人工核对为准。",
      inroomExternalNote: "外部 AI 辅助工作流（非站内直出）：下载参考底图并复制提示词至外部 AI 工具生成概念空间图；AI 生成结果不代表最终实物保真效果，生产前须经实物样板与人工深化核对。",
      step1Title: "下载无缝参考拼花底图",
      step1Btn: "1. 下载参考底图 (1600px PNG)",
      step2Title: "复制外部 AI 工具参考提示词",
      step2Btn: "2. 复制提示词 (Flow / Midjourney)",
      drawerEyebrow: "内部演示草案 · 价格/厚度/交付条款均待常州工厂核实",
      drawerTitle: "定制申请与方案预览",
      internalDemoBanner: "<strong>内部演示声明：</strong>当前暂定品牌名、14 种示意木色、15/4mm 厚度、~$85 / ~$149–$209 样品估算、每平米参考价、发货时效、抵扣与破损补发条款均未经工厂及货代实盘核实，仅供内部与工厂评审；未接入真实支付与后端提交。",
      copy: "复制",
      tier1Kicker: "01 · 确认木色与涂装手感（草案规格）",
      tier1Title: "材质色卡盒 (Swatch Box)",
      shipIncl: "预估含运 · 抵扣待核实",
      tier1Desc: "拟定形态：100×150mm 示意木色切片、15/4mm 结构参考样、包边嵌条及 AB vs ABCD 两档木纹色差参照卡。5–7 天发出及抵扣规则待与工厂/货代核实后定版。",
      tier1Btn: "生成色卡申请草稿（演示）",
      tier2Kicker: "02 · 验曲线精度与微倒角公差（草案规格）",
      tier2Title: "1:1 拼花结构样板",
      tier2Desc: "拟定形态：按当前图案与木色组装实样（450×450mm 或整块 600×600mm 模块，具体尺寸待工厂确认），用于核验曲线镶嵌缝隙与倒角深度。7–12 天周期为待核实预估。",
      tier2Btn: "生成 1:1 样板申请草稿（演示）",
      tier3Kicker: "03 · 项目算量与来图高定嵌花",
      tier3Title: "项目询价配置生成器（演示）",
      freeLabel: "免费",
      reply24h: "仅参考估算",
      netAreaLabel: "净铺装面积",
      atticStockLabel: "同批次备料箱（预估 1 箱）",
      recommendedOrder: "建议采购总面积",
      estRangeLabel: "未核实材料参考区间（不含税运与安装）",
      destLabel: "交付国家/地区",
      roleLabel: "您的身份",
      roleDesigner: "室内设计师 / 建筑师",
      roleOwner: "高端私宅业主",
      roleHospitality: "酒店 / 商业空间",
      contactLabel: "邮箱、WhatsApp（含区号）或微信号",
      bespokeArtLabel: "我有专属复杂花卉/徽章/来图纹样需要定制深化（高定艺术嵌花）",
      submitQuoteBtn: "生成项目询价配置草稿（仅本地演示）→",
      formDemoNote: "仅演示用途：校验输入并在本地生成可复制的 JSON 配置单，不会提交真实订单、不会扣款、也不会上传任何个人联系方式。",
      trustTitle: "拟定交付协议（草案 · 待与工厂最终确认）",
      trust1: "<strong>50% 定金电汇（草案）</strong> → 拟采用人工深化 1:1 铺装排版图（Shop Drawing）确认后再上机。",
      trust2: "<strong>单一批次 + 出厂 Dry-Lay 试拼视频验收（草案）</strong> → 确认无明显色差与错缝后再付尾款。",
      trust3: "<strong>防潮包装与破损条款（待核实）</strong> → 拟用热缩防潮 + ISPM 15 熏蒸托盘，运输破损赔付细则待与工厂及货代敲定。",
      trust4: "<strong>纯供货施工指引</strong> → 纯供货不包安装，随单附双语 NWFA 48–72h 平衡与 10–15mm 伸缩缝参考指引。",
      exportEyebrow: "直通 SKETCHUP · V-RAY · ENSCAPE · BLENDER · REVIT",
      exportTitle: "导出无缝渲染贴图与规格卡",
      diffuseLabel: "无缝 Diffuse 贴图（木皮示意）",
      bumpLabel: "微倒角与木纹凹凸高度图 (Bump)",
      freeDiffuseTitle: "免费下载 1024px 无缝 Diffuse PNG",
      dlPngBtn: "立即下载 PNG",
      proPackTitle: "2048px 完整 PBR 包 + 可打印规格卡（本地演示解锁）",
      proPackDesc: "输入合法邮箱格式即可预览计划中的设计师解锁流程并在本地下载 2048px 贴图与规格卡。仅本地演示，不收集、不上传邮箱。",
      unlockBtn: "本地演示解锁",
      openSpecBtn: "打开可打印规格卡",
      receiptEyebrow: "内部演示配置单 · 未提交订单 · 未产生扣款"
    }
  }
};
