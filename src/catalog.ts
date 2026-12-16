// Sample over-the-counter catalogue for the prototype. Names, packs and prices are placeholders,
// not real MRPs: replace with the pharmacy-fed catalogue (or a drug database) before launch.
export type Category = 'Fever & Cold' | 'First Aid' | 'Pain Relief' | 'Baby Care' | 'Cough & Flu' | 'Digestive Care' | 'Skin Care';
export type Kind = 'strip' | 'bottle' | 'sachet' | 'tube';
export type Med = { id: string; name: string; unit: string; kind: Kind; mrp: number; cat: Category };

export const CATEGORIES: Category[] = ['Fever & Cold', 'First Aid', 'Pain Relief', 'Baby Care', 'Cough & Flu', 'Digestive Care', 'Skin Care'];

export const CATALOG: Med[] = [
  { id: 'crocin', name: 'Crocin Advance 650mg', unit: 'strip', kind: 'strip', mrp: 80, cat: 'Fever & Cold' },
  { id: 'dolo650', name: 'Dolo 650mg', unit: 'strip', kind: 'strip', mrp: 34, cat: 'Fever & Cold' },
  { id: 'electral', name: 'Electral ORS 21.8g', unit: 'sachet', kind: 'sachet', mrp: 22, cat: 'Fever & Cold' },
  { id: 'thermo', name: 'Digital thermometer', unit: 'piece', kind: 'tube', mrp: 150, cat: 'Fever & Cold' },
  { id: 'cetirizine', name: 'Cetirizine 10mg', unit: 'strip', kind: 'strip', mrp: 28, cat: 'Fever & Cold' },
  { id: 'bandaid', name: 'Waterproof bandages', unit: 'box', kind: 'strip', mrp: 95, cat: 'First Aid' },
  { id: 'surgical-tape', name: 'Surgical tape 1 inch', unit: 'roll', kind: 'sachet', mrp: 45, cat: 'First Aid' },
  { id: 'antiseptic', name: 'Antiseptic liquid 100ml', unit: 'bottle', kind: 'bottle', mrp: 70, cat: 'First Aid' },
  { id: 'cotton', name: 'Absorbent cotton 100g', unit: 'pack', kind: 'sachet', mrp: 55, cat: 'First Aid' },
  { id: 'gauze', name: 'Sterile gauze pads', unit: 'pack', kind: 'sachet', mrp: 60, cat: 'First Aid' },
  { id: 'ibuprofen', name: 'Ibuprofen 400mg', unit: 'strip', kind: 'strip', mrp: 32, cat: 'Pain Relief' },
  { id: 'paracetamol500', name: 'Paracetamol 500mg', unit: 'strip', kind: 'strip', mrp: 20, cat: 'Pain Relief' },
  { id: 'pain-spray', name: 'Pain relief spray 55g', unit: 'can', kind: 'bottle', mrp: 160, cat: 'Pain Relief' },
  { id: 'pain-gel', name: 'Pain relief gel 30g', unit: 'tube', kind: 'tube', mrp: 85, cat: 'Pain Relief' },
  { id: 'baby-gripe', name: 'Baby gripe water 150ml', unit: 'bottle', kind: 'bottle', mrp: 75, cat: 'Baby Care' },
  { id: 'baby-rash', name: 'Diaper rash cream 50g', unit: 'tube', kind: 'tube', mrp: 120, cat: 'Baby Care' },
  { id: 'baby-wipes', name: 'Baby wipes 72 count', unit: 'pack', kind: 'sachet', mrp: 140, cat: 'Baby Care' },
  { id: 'cough-syrup', name: 'Cough syrup 100ml', unit: 'bottle', kind: 'bottle', mrp: 95, cat: 'Cough & Flu' },
  { id: 'lozenges', name: 'Throat lozenges', unit: 'strip', kind: 'strip', mrp: 30, cat: 'Cough & Flu' },
  { id: 'steam', name: 'Steam inhaler capsules', unit: 'pack', kind: 'sachet', mrp: 65, cat: 'Cough & Flu' },
  { id: 'nasal', name: 'Saline nasal spray', unit: 'bottle', kind: 'bottle', mrp: 110, cat: 'Cough & Flu' },
  { id: 'antacid', name: 'Antacid gel 170ml', unit: 'bottle', kind: 'bottle', mrp: 105, cat: 'Digestive Care' },
  { id: 'ors-lemon', name: 'ORS lemon 200ml', unit: 'bottle', kind: 'bottle', mrp: 45, cat: 'Digestive Care' },
  { id: 'probiotic', name: 'Probiotic sachets', unit: 'box', kind: 'sachet', mrp: 180, cat: 'Digestive Care' },
  { id: 'gas-relief', name: 'Gas relief tablets', unit: 'strip', kind: 'strip', mrp: 38, cat: 'Digestive Care' },
  { id: 'moisturiser', name: 'Moisturising cream 100g', unit: 'tube', kind: 'tube', mrp: 190, cat: 'Skin Care' },
  { id: 'sunscreen', name: 'Sunscreen SPF 50 50g', unit: 'tube', kind: 'tube', mrp: 350, cat: 'Skin Care' },
  { id: 'antifungal', name: 'Antifungal cream 15g', unit: 'tube', kind: 'tube', mrp: 90, cat: 'Skin Care' },
  { id: 'aloe', name: 'Aloe vera gel 100g', unit: 'tube', kind: 'tube', mrp: 99, cat: 'Skin Care' },
];

export const packLabel = (m: Med) => `${m.unit[0].toUpperCase()}${m.unit.slice(1)} · MRP ₹${m.mrp}`;

export function searchCatalog(q: string, cat?: string): Med[] {
  const t = q.trim().toLowerCase();
  return CATALOG.filter((m) => (!cat || m.cat === cat) && (!t || m.name.toLowerCase().includes(t) || m.cat.toLowerCase().includes(t)));
}
