export const PRODS = [
  { id:'A', name:"AirPods Pro 2nd Gen",       brand:"Apple",       cat:"Electronics", price:249, cost:112, demand:820,  storage:18400, inv:2800, sku:"APL-001" },
  { id:'B', name:"Beats Studio Pro",           brand:"Beats",       cat:"Electronics", price:179, cost:72,  demand:540,  storage:9800,  inv:1200, sku:"BTS-002" },
  { id:'C', name:"501 Original Jeans",         brand:"Levi's",      cat:"Apparel",     price:69,  cost:24,  demand:940,  storage:5100,  inv:1400, sku:"LEV-003" },
  { id:'D', name:"Super Puff Jacket",          brand:"Aritzia",     cat:"Apparel",     price:228, cost:88,  demand:310,  storage:9800,  inv:1600, sku:"ARI-004" },
  { id:'E', name:"Effortless Pant",            brand:"Aritzia",     cat:"Apparel",     price:115, cost:38,  demand:480,  storage:6200,  inv:950,  sku:"ARI-005" },
  { id:'F', name:"Air Fryer XL 5.5qt",         brand:"Ninja",       cat:"Kitchen",     price:129, cost:54,  demand:490,  storage:14200, inv:1600, sku:"NIN-006" },
  { id:'G', name:"V15 Detect Cordless",        brand:"Dyson",       cat:"Home",        price:649, cost:290, demand:155,  storage:22100, inv:420,  sku:"DYS-007" },
  { id:'H', name:"Pro Foundation Stick",       brand:"Fenty Beauty",cat:"Beauty",      price:42,  cost:11,  demand:1900, storage:3200,  inv:6800, sku:"FEN-008" },
  { id:'I', name:"Boy Brow",                   brand:"Glossier",    cat:"Beauty",      price:18,  cost:4,   demand:2400, storage:1100,  inv:9200, sku:"GLS-009" },
  { id:'J', name:"Tree Runner Sneaker",        brand:"Allbirds",    cat:"Footwear",    price:118, cost:45,  demand:380,  storage:7600,  inv:820,  sku:"ALB-010" },
  { id:'K', name:"Duo 7-in-1 6qt",             brand:"Instant Pot", cat:"Kitchen",     price:89,  cost:38,  demand:620,  storage:10200, inv:2100, sku:"INS-011" },
  { id:'L', name:"Carry-On Suitcase",          brand:"Away",        cat:"Travel",      price:275, cost:120, demand:190,  storage:13200, inv:380,  sku:"AWY-012" },
  { id:'M', name:"Gel Nail Studio Kit",        brand:"Sally Hansen",cat:"Beauty",      price:34,  cost:9,   demand:1100, storage:1800,  inv:4400, sku:"SLH-013" },
  { id:'N', name:"Chuck Taylor Hi Top",        brand:"Converse",    cat:"Footwear",    price:75,  cost:28,  demand:710,  storage:8400,  inv:1800, sku:"CNV-014" },
  { id:'O', name:"Reversible Sherpa Jacket",   brand:"A New Day",   cat:"Apparel",     price:55,  cost:18,  demand:860,  storage:7600,  inv:2200, sku:"AND-015" },
  { id:'P', name:"E310 Explorian Blender",     brand:"Vitamix",     cat:"Kitchen",     price:349, cost:165, demand:120,  storage:11400, inv:280,  sku:"VTX-016" },
];

export const CAT_COLORS = {
  Electronics:'#1B3A52', Apparel:'#5C3A1B', Kitchen:'#1B4A23',
  Home:'#4A1B2A', Beauty:'#3A1B5C', Footwear:'#1B5C3A', Travel:'#5C1B3A',
};

export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const BASE_IDX = 5; // June 2025

export const pft    = p => (p.price - p.cost) * p.demand - p.storage;
export const mgn    = p => (p.price - p.cost) / p.price * 100;
export const rsk    = p => Math.min(100, Math.round(p.demand / p.inv * 55));
export const srat   = p => Math.round(p.storage / (p.price * p.demand) * 100);
export const optPrice = p => Math.round(p.price * (1 + (p.demand > 1000 ? 0.08 : p.demand > 500 ? 0.05 : 0.03)));
export const optStock = p => Math.round(p.demand * 1.4);
export const wks    = p => (p.inv / (p.demand / 4.33)).toFixed(1);
export const fm     = n => '$' + Math.abs(Math.round(n)).toLocaleString();
export const fk     = n => { const a = Math.abs(n); return (n < 0 ? '-' : '') + (a >= 1000 ? '$' + (a / 1000).toFixed(0) + 'K' : '$' + Math.round(a).toLocaleString()); };
export const mMult  = idx => { const d = idx - BASE_IDX; return 1 + d * 0.022 + Math.sin(d * 0.8) * 0.015; };

export function getMP(idx) {
  const d = idx - BASE_IDX;
  const m = mMult(idx);
  return PRODS.map(p => ({
    ...p,
    demand: Math.round(p.demand * m),
    inv:    Math.round(p.inv * (1 + d * 0.008 + Math.sin(d * 0.5) * 0.015)),
  }));
}

export const ELASTICITY = p =>
  p.demand > 1500 ? 0.82 : p.demand > 700 ? 0.58 : p.demand > 300 ? 0.40 : 0.28;
