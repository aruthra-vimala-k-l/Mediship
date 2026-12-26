// Over-the-counter catalogue by generic name. No prices on purpose: MRP differs by brand and pack, and
// the licensed pharmacy confirms the exact product and MRP at the counter. Sortit never invents a price.
// Some items (for example pantoprazole) are sold only on a prescription in India: the pharmacy decides,
// and these show the prescription step. Replace with a licensed drug database before a public launch.
export type Category = 'Fever & Cold' | 'First Aid' | 'Pain Relief' | 'Baby Care' | 'Cough & Flu' | 'Digestive Care' | 'Skin Care';
export type Kind = 'strip' | 'bottle' | 'sachet' | 'tube';
// rx: usually sold only on a prescription in India (Schedule H). The pharmacist makes the final call at the counter.
// aka: other names people type (brand names, salts, local words). Search only; never shown as a product.
export type Med = { id: string; name: string; unit: string; kind: Kind; mrp: number; cat: Category; rx?: boolean; aka?: string[] };

export const CATEGORIES: Category[] = ['Fever & Cold', 'First Aid', 'Pain Relief', 'Baby Care', 'Cough & Flu', 'Digestive Care', 'Skin Care'];

// mrp is 0 for every item: the price is confirmed by the pharmacy, not by the app.
export const CATALOG: Med[] = [
  { id: 'paracetamol-500mg-tablets', name: 'Paracetamol 500mg tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Fever & Cold', aka: ['dolo', 'crocin', 'calpol', 'fever', 'headache', 'acetaminophen'] },
  { id: 'paracetamol-650mg-tablets', name: 'Paracetamol 650mg tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Fever & Cold', aka: ['dolo 650', 'dolo', 'fever'] },
  { id: 'paracetamol-syrup-125mg-5ml', name: 'Paracetamol syrup 125mg/5ml', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Fever & Cold', aka: ['calpol', 'crocin syrup', 'child fever', 'kids fever'] },
  { id: 'cetirizine-10mg-tablets', name: 'Cetirizine 10mg tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Fever & Cold', aka: ['cetzine', 'okacet', 'allergy', 'sneezing', 'cold'] },
  { id: 'levocetirizine-5mg-tablets', name: 'Levocetirizine 5mg tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Fever & Cold', aka: ['levocet', 'xyzal', 'allergy'] },
  { id: 'oral-rehydration-salts-ors-sachet', name: 'Oral rehydration salts (ORS) sachet', unit: 'sachet', kind: 'sachet', mrp: 0, cat: 'Fever & Cold', aka: ['ors', 'electral', 'dehydration', 'loose motion'] },
  { id: 'digital-thermometer', name: 'Digital thermometer', unit: 'piece', kind: 'tube', mrp: 0, cat: 'Fever & Cold' },
  { id: 'vitamin-c-500mg-tablets', name: 'Vitamin C 500mg tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Fever & Cold', aka: ['limcee', 'immunity'] },
  { id: 'zinc-50mg-tablets', name: 'Zinc 50mg tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Fever & Cold', aka: ['zinconia', 'immunity'] },
  { id: 'ibuprofen-400mg-tablets', name: 'Ibuprofen 400mg tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Pain Relief', aka: ['brufen', 'pain', 'body ache'] },
  { id: 'diclofenac-gel-30g', name: 'Diclofenac gel 30g', unit: 'tube', kind: 'tube', mrp: 0, cat: 'Pain Relief', aka: ['volini', 'voveran', 'moov', 'pain gel', 'back pain'] },
  { id: 'pain-relief-spray', name: 'Pain relief spray', unit: 'can', kind: 'bottle', mrp: 0, cat: 'Pain Relief' },
  { id: 'hot-water-bag', name: 'Hot water bag', unit: 'piece', kind: 'tube', mrp: 0, cat: 'Pain Relief' },
  { id: 'crepe-bandage-6-inch', name: 'Crepe bandage 6 inch', unit: 'roll', kind: 'sachet', mrp: 0, cat: 'Pain Relief' },
  { id: 'knee-support-elastic', name: 'Knee support (elastic)', unit: 'piece', kind: 'tube', mrp: 0, cat: 'Pain Relief' },
  { id: 'antiseptic-liquid-povidone-iodine-100ml', name: 'Antiseptic liquid (povidone iodine) 100ml', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'First Aid', aka: ['betadine', 'dettol', 'savlon', 'wound'] },
  { id: 'povidone-iodine-ointment-20g', name: 'Povidone iodine ointment 20g', unit: 'tube', kind: 'tube', mrp: 0, cat: 'First Aid', aka: ['betadine', 'wound'] },
  { id: 'adhesive-bandages-waterproof', name: 'Adhesive bandages (waterproof)', unit: 'box', kind: 'strip', mrp: 0, cat: 'First Aid' },
  { id: 'absorbent-cotton-100g', name: 'Absorbent cotton 100g', unit: 'pack', kind: 'sachet', mrp: 0, cat: 'First Aid' },
  { id: 'sterile-gauze-pads', name: 'Sterile gauze pads', unit: 'pack', kind: 'sachet', mrp: 0, cat: 'First Aid' },
  { id: 'surgical-tape-1-inch', name: 'Surgical tape 1 inch', unit: 'roll', kind: 'sachet', mrp: 0, cat: 'First Aid' },
  { id: 'burn-cream-silver-sulfadiazine-20g', name: 'Burn cream (silver sulfadiazine) 20g', unit: 'tube', kind: 'tube', mrp: 0, cat: 'First Aid', rx: true, aka: ['silverex', 'burnol', 'silverex burn'] },
  { id: 'hydrogen-peroxide-solution-100ml', name: 'Hydrogen peroxide solution 100ml', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'First Aid' },
  { id: 'disposable-gloves-box-of-50', name: 'Disposable gloves (box of 50)', unit: 'box', kind: 'sachet', mrp: 0, cat: 'First Aid' },
  { id: 'face-masks-pack-of-10', name: 'Face masks (pack of 10)', unit: 'pack', kind: 'sachet', mrp: 0, cat: 'First Aid' },
  { id: 'cough-syrup-dextromethorphan-100ml', name: 'Cough syrup (dextromethorphan) 100ml', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Cough & Flu', aka: ['benadryl', 'dry cough'] },
  { id: 'cough-syrup-ambroxol-100ml', name: 'Cough syrup (ambroxol) 100ml', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Cough & Flu', aka: ['ascoril', 'mucolite', 'wet cough'] },
  { id: 'throat-lozenges', name: 'Throat lozenges', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Cough & Flu', aka: ['strepsils', 'vicks', 'sore throat'] },
  { id: 'saline-nasal-drops', name: 'Saline nasal drops', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Cough & Flu' },
  { id: 'nasal-decongestant-spray', name: 'Nasal decongestant spray', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Cough & Flu' },
  { id: 'steam-inhaler', name: 'Steam inhaler', unit: 'piece', kind: 'tube', mrp: 0, cat: 'Cough & Flu', aka: ['vaporizer', 'vaporiser'] },
  { id: 'antacid-gel-170ml', name: 'Antacid gel 170ml', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Digestive Care', aka: ['digene', 'gelusil', 'mucaine', 'acidity', 'gas'] },
  { id: 'antacid-tablets', name: 'Antacid tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Digestive Care', aka: ['digene', 'gelusil', 'eno', 'acidity', 'gas'] },
  { id: 'pantoprazole-40mg-tablets', name: 'Pantoprazole 40mg tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Digestive Care', rx: true, aka: ['pan 40', 'pantop', 'pan d', 'acidity'] },
  { id: 'domperidone-10mg-tablets', name: 'Domperidone 10mg tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Digestive Care', rx: true, aka: ['domstal', 'vomiting', 'nausea'] },
  { id: 'simethicone-gas-relief-tablets', name: 'Simethicone gas relief tablets', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Digestive Care' },
  { id: 'lactulose-syrup-100ml', name: 'Lactulose syrup 100ml', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Digestive Care' },
  { id: 'loperamide-2mg-capsules', name: 'Loperamide 2mg capsules', unit: 'strip', kind: 'strip', mrp: 0, cat: 'Digestive Care', aka: ['imodium', 'loose motion', 'diarrhoea', 'diarrhea'] },
  { id: 'probiotic-sachets', name: 'Probiotic sachets', unit: 'box', kind: 'sachet', mrp: 0, cat: 'Digestive Care', aka: ['econorm', 'sporlac', 'curd bacteria'] },
  { id: 'moisturising-cream-100g', name: 'Moisturising cream 100g', unit: 'tube', kind: 'tube', mrp: 0, cat: 'Skin Care' },
  { id: 'sunscreen-spf-50-50g', name: 'Sunscreen SPF 50 50g', unit: 'tube', kind: 'tube', mrp: 0, cat: 'Skin Care' },
  { id: 'clotrimazole-cream-15g', name: 'Clotrimazole cream 15g', unit: 'tube', kind: 'tube', mrp: 0, cat: 'Skin Care', aka: ['candid', 'fungal', 'ringworm', 'itching'] },
  { id: 'calamine-lotion-100ml', name: 'Calamine lotion 100ml', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Skin Care', aka: ['lacto calamine', 'rash', 'itching'] },
  { id: 'aloe-vera-gel-100g', name: 'Aloe vera gel 100g', unit: 'tube', kind: 'tube', mrp: 0, cat: 'Skin Care' },
  { id: 'hydrocortisone-cream-1-15g', name: 'Hydrocortisone cream 1% 15g', unit: 'tube', kind: 'tube', mrp: 0, cat: 'Skin Care', rx: true, aka: ['cortisone', 'itching'] },
  { id: 'gripe-water-150ml', name: 'Gripe water 150ml', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Baby Care', aka: ['woodward', 'colic', 'baby gas'] },
  { id: 'diaper-rash-cream-50g', name: 'Diaper rash cream 50g', unit: 'tube', kind: 'tube', mrp: 0, cat: 'Baby Care', aka: ['sudocrem', 'boroline', 'nappy rash'] },
  { id: 'baby-wipes-72-count', name: 'Baby wipes (72 count)', unit: 'pack', kind: 'sachet', mrp: 0, cat: 'Baby Care' },
  { id: 'saline-nasal-drops-for-babies', name: 'Saline nasal drops for babies', unit: 'bottle', kind: 'bottle', mrp: 0, cat: 'Baby Care' },
  { id: 'baby-thermometer', name: 'Baby thermometer', unit: 'piece', kind: 'tube', mrp: 0, cat: 'Baby Care' },
];

export const needsRx = (id: string) => !!CATALOG.find((m) => m.id === id)?.rx;

export const packLabel = (m: Med) => `${m.unit[0].toUpperCase()}${m.unit.slice(1)} · MRP set by pharmacy`;

export function searchCatalog(q: string, cat?: string): Med[] {
  const t = q.trim().toLowerCase();
  return CATALOG.filter((m) => (!cat || m.cat === cat) && (!t || m.name.toLowerCase().includes(t) || m.cat.toLowerCase().includes(t) || (m.aka ?? []).some((a) => a.includes(t) || (t.length > 3 && t.includes(a)))));
}
