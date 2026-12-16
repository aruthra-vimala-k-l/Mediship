// Converts extracted wireframe DOM trees (trees/NN.json) into React Native (Expo) TSX.
const fs = require('fs');
const NAMES = {
  '01': 'Splash', '02': 'Login', '03': 'SignUp', '04': 'Otp', '05': 'Verified', '06': 'Location', '07': 'Home',
  '08': 'Categories', '09': 'Cart', '10': 'Radar', '11': 'Match', '12': 'Checkout', '13': 'Collect', '14': 'Complete',
  '15': 'Refills', '16': 'PharmacyAlert', '17': 'PharmacyRequest', '18': 'PharmacyConfirm', '19': 'PharmacyHome',
  '20': 'NoMatch', '21': 'PayFailed', '22': 'RxRejected', '23': 'HoldExpired',
};
const INTER = { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold', 800: 'Inter_800ExtraBold' };
const BRIC = { 400: 'BricolageGrotesque_700Bold', 500: 'BricolageGrotesque_700Bold', 600: 'BricolageGrotesque_700Bold', 700: 'BricolageGrotesque_700Bold', 800: 'BricolageGrotesque_800ExtraBold' };
const TEXT_INHERIT = ['color', 'font-size', 'font-weight', 'line-height', 'text-align', 'letter-spacing', 'font-family', 'text-decoration-line'];

const px = (v) => { const m = /^(-?[\d.]+)px$/.exec(v); return m ? parseFloat(m[1]) : null; };
const num = (v) => { const n = px(v); return n !== null ? n : (/^-?[\d.]+$/.test(v) ? parseFloat(v) : v); };
const q = (s) => JSON.stringify(s);

function splitTop(s) { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; }
function stopParse(st) { const m = /^(.*?)(?:\s+([\d.]+)%)?$/.exec(st.trim()); return { color: m[1].replace('transparent', 'rgba(0,0,0,0)'), pos: m[2] !== undefined ? parseFloat(m[2]) / 100 : null }; }
function fillPos(stops) { const n = stops.length; return stops.map((s, i) => s.pos !== null ? s.pos : i / Math.max(n - 1, 1)); }

// style -> { style (object), grad } ---------------------------------------------------------
function convertStyle(o, ctx) {
  const s = o.style, out = {}; let grad = null;
  const g = (k) => s[k];
  const side = (pre, post) => ['top', 'right', 'bottom', 'left'].forEach((sd) => { const v = g(`${pre}-${sd}${post}`); if (v !== undefined) { const n = px(v); if (n !== null && n !== 0) out[pre + sd[0].toUpperCase() + sd.slice(1) + (post ? post[1].toUpperCase() + post.slice(2) : '')] = n; } });
  side('padding', ''); side('margin', '');
  // margins that are negative / auto
  ['top', 'right', 'bottom', 'left'].forEach((sd) => { const v = g(`margin-${sd}`); if (v === 'auto') out['margin' + sd[0].toUpperCase() + sd.slice(1)] = 'auto'; });
  for (const k of ['top-left', 'top-right', 'bottom-right', 'bottom-left']) { const v = g(`border-${k}-radius`); if (v) { const n = /%/.test(v) ? 9999 : px(v.split(' ')[0]); if (n) out['border' + k.split('-').map((x) => x[0].toUpperCase() + x.slice(1)).join('') + 'Radius'] = n; } }
  const bw = {}; for (const sd of ['top', 'right', 'bottom', 'left']) { const st = g(`border-${sd}-style`); const w = px(g(`border-${sd}-width`) || ''); if (st && st !== 'none' && w) { out['border' + sd[0].toUpperCase() + sd.slice(1) + 'Width'] = w; out['border' + sd[0].toUpperCase() + sd.slice(1) + 'Color'] = g(`border-${sd}-color`); out.borderStyle = st === 'dashed' ? 'dashed' : 'solid'; } }
  for (const k of ['width', 'height', 'min-width', 'max-width', 'min-height', 'left', 'top', 'right', 'bottom']) {
    const v = g(k); if (v === undefined || v === 'auto') continue; const n = num(v);
    if (typeof n === 'string' && !/%$/.test(n)) continue;
    out[k.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = n;
  }
  for (const k of ['flex-grow', 'flex-shrink']) if (g(k) !== undefined && !(k === 'flex-shrink' && g(k) === '1')) out[k.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = parseFloat(g(k));
  if (g('flex-grow') === '0') delete out.flexGrow;
  if (g('position') === 'absolute') out.position = 'absolute';
  if (g('overflow-x') === 'hidden' || g('overflow-y') === 'hidden') out.overflow = 'hidden';
  if (g('flex-direction')) out.flexDirection = g('flex-direction');
  else if (g('display') === 'flex' || g('display') === 'inline-flex') out.flexDirection = 'row';
  if (g('flex-wrap') && g('flex-wrap') !== 'nowrap') out.flexWrap = g('flex-wrap');
  for (const k of ['align-items', 'justify-content', 'align-self']) { const v = g(k); if (v && v !== 'normal' && v !== 'auto') out[k.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = v === 'start' ? 'flex-start' : v === 'end' ? 'flex-end' : v; }
  if (g('row-gap') && px(g('row-gap'))) out.rowGap = px(g('row-gap'));
  if (g('column-gap') && px(g('column-gap'))) out.columnGap = px(g('column-gap'));
  if (g('opacity')) out.opacity = parseFloat(g('opacity'));
  if (g('pointer-events') === 'none') out.pointerEvents = 'none';
  if (g('box-shadow') && g('box-shadow') !== 'none') out.boxShadow = g('box-shadow');
  const bc = g('background-color'); if (bc && bc !== 'rgba(0, 0, 0, 0)' && bc !== 'initial') out.backgroundColor = bc;
  if (g('transform') && g('transform') !== 'none') { const m = /rotate\((-?[\d.]+)deg\)/.exec(g('transform')); if (m) out.transform = [{ rotate: m[1] + 'deg' }]; }
  const bi = g('background-image');
  if (bi && bi !== 'none' && bi !== 'initial') {
    const layers = splitTopLayers(bi);
    grad = layers.map(parseGradient).filter(Boolean);
  }
  return { style: out, grad };
}
function splitTopLayers(bi) { return splitTop(bi).reduce((acc, p) => { if (/^(linear|radial|conic)-gradient\(/.test(p)) acc.push(p); else if (acc.length) acc[acc.length - 1] += ',' + p; return acc; }, []); }
function parseGradient(str) {
  const m = /^(linear|radial|conic)-gradient\((.*)\)$/.exec(str); if (!m) return null; const parts = splitTop(m[2]);
  if (m[1] === 'linear') { const ang = parseFloat(parts[0]); const stops = parts.slice(1).map(stopParse); return { kind: 'linear', ang, stops, pos: fillPos(stops) }; }
  if (m[1] === 'radial') { const stops = parts.slice(1).map(stopParse); return { kind: 'radial', stops, pos: fillPos(stops) }; }
  return { kind: 'conic', raw: str };
}
function textStyleFrom(o, inherited, isDisp) {
  const t = { ...inherited };
  for (const k of TEXT_INHERIT) if (o.style[k] !== undefined) t[k] = o.style[k];
  if (isDisp) t.disp = true;
  if (['h1', 'h2', 'b'].includes(o.tag) && o.style['font-weight'] === undefined) t['font-weight'] = '700';
  return t;
}
function textRN(t) {
  const out = {};
  if (t.color) out.color = t.color;
  const w = parseInt(t['font-weight'] || '400', 10) || 400;
  const weight = Math.min(800, Math.max(400, Math.round(w / 100) * 100));
  out.fontFamily = t.disp ? BRIC[weight] : INTER[weight] || INTER[400];
  const fs = px(t['font-size'] || ''); if (fs) out.fontSize = fs; else out.fontSize = 16;
  const lh = px(t['line-height'] || ''); if (lh) out.lineHeight = lh;
  if (t['text-align'] && t['text-align'] !== 'start') out.textAlign = t['text-align'] === 'center' ? 'center' : t['text-align'] === 'right' ? 'right' : undefined;
  const ls = px(t['letter-spacing'] || ''); if (ls) out.letterSpacing = ls; else if (t.disp) out.letterSpacing = Math.round(-0.02 * out.fontSize * 100) / 100;
  if (t['text-decoration-line'] === 'underline') out.textDecorationLine = 'underline';
  return out;
}

// SVG -----------------------------------------------------------------------------------------
const SVG_TAGS = { svg: 'Svg', circle: 'Circle', ellipse: 'Ellipse', g: 'G', path: 'Path', rect: 'Rect', text: 'SvgText' };
const used = new Set();
function camel(a) { return a.replace(/-(\w)/g, (_, c) => c.toUpperCase()); }
function svgNode(n, root) {
  if (n.t !== undefined) return '{' + JSON.stringify(n.t) + '}';
  const T = SVG_TAGS[n.tag]; if (!T) throw new Error('svg tag ' + n.tag); used.add(T);
  const props = [];
  for (const [k, v] of Object.entries(n.attrs)) {
    if (['aria-hidden', 'role', 'aria-label', 'xmlns', 'class', 'shape-rendering'].includes(k) || k.startsWith('data-dc')) continue;
    if (k === 'style') {
      continue;
    }
    if (k === 'transform') { props.push(`transform=${q(v)}`); continue; }
    props.push(`${camel(k)}=${q(v)}`);
  }
  if (root) {
    const st = n.attrs.style || ''; const absolute = /position:\s*absolute/.test(st);
    if (absolute) props.push('style={{position:"absolute",left:0,top:0}} pointerEvents="none"'); else props.push('style={{position:"relative"}}');
    if (/background:\s*(rgb\([^)]*\))/.test(st)) { const i = props.findIndex((x) => x.startsWith('style=')); props.splice(i, 1); props.push(`style={{position:"relative",backgroundColor:${q(/background:\s*(rgb\([^)]*\))/.exec(st)[1])}}}`); }
  }
  const kids = n.kids.map((k) => svgNode(k)).join('');
  return kids ? `<${T} ${props.join(' ')}>${kids}</${T}>` : `<${T} ${props.join(' ')}/>`;
}

// Main ------------------------------------------------------------------------------------------
function gen(tree, id) {
  used.clear(); const rn = new Set(); const hooks = { go: false };
  const extraImports = new Set();
  let inputCount = 0;
  const kidsNeedText = (o) => o.kids.length && o.kids.every((k) => k.t !== undefined || ['span', 'b', 'br'].includes(k.tag) && !k.style.display);
  function emit(o, inh, depth, parent) {
    if (o.t !== undefined) { rn.add('Text'); return `<Text style={${JSON.stringify(textRN(inh))}}>${jsxText(o.t)}</Text>`; }
    if (o.svg) { used.add('Svg'); const st = convertStyle(o, inh).style; delete st.width; delete st.height; delete st.flexShrink; const sv = svgNode(o.svg, true); if (Object.keys(st).length && !/position:\s*absolute/.test(o.svg.attrs.style || '')) { rn.add('View'); return `<View style={${JSON.stringify(st)}}>${sv}</View>`; } return sv; }
    const isDisp = (o.attrs.class || '').split(' ').includes('disp') || ['h1', 'h2'].includes(o.tag);
    const t = textStyleFrom(o, inh, isDisp || inh.disp);
    const { style, grad } = convertStyle(o, inh);
    if (parent && parent.style.display === 'grid') { style.width = o.bw; style.height = o.bh; }
    // grid container -> wrapped row
    if (o.style.display === 'grid') { style.flexDirection = 'row'; style.flexWrap = 'wrap'; }
    // root
    if (depth === 0) { delete style.width; delete style.height; style.flex = 1; }
    const tag = o.tag;
    if (tag === 'br') return '{"\\n"}';
    const hasText = (x) => x.t !== undefined || x.kids.some(hasText);
    const textLike = ['h1', 'h2', 'p', 'b', 'summary'].includes(tag) || (tag === 'span' && !o.style.display && o.style.position !== 'absolute' && hasText(o));
    if (textLike) {
      rn.add('Text');
      const textStyle = { ...style, ...textRN(t) };
      const inner = o.kids.map((k) => (k.t !== undefined ? jsxText(k.t) : k.tag === 'br' ? '{"\\n"}' : emitInlineText(k, t))).join('');
      const isNested = parent && (['h1', 'h2', 'p', 'b', 'span', 'summary'].includes(parent.tag) && !parent.style.display);
      if (isNested) return emitInlineText(o, inh);
      return `<Text style={${JSON.stringify(textStyle)}}>${inner}</Text>`;
    }
    if (tag === 'input') {
      if (o.attrs.type === 'checkbox') { extraImports.add('Check'); return o.checked ? `<Check initial/>` : `<Check/>`; }
      rn.add('TextInput');
      const kb = o.attrs.type === 'tel' ? ' keyboardType="phone-pad"' : o.attrs.inputmode === 'numeric' ? ' keyboardType="number-pad"' : '';
      const idx = ++inputCount;
      const ts = { ...style, ...textRN(t), outlineStyle: 'none' };
      const ml = o.attrs.maxlength ? ` maxLength={${o.attrs.maxlength}}` : '';
      const dv = o.val ? ` defaultValue=${q(o.val)}` : '';
      return `<TextInput${dv} placeholder=${q(o.ph || '')} placeholderTextColor="#8a948d" accessibilityLabel=${q(o.attrs['aria-label'] || '')}${kb}${ml} style={${JSON.stringify(ts)}}/>`;
    }
    // View-like
    let Comp = 'View', props = [];
    const href = o.attrs.href;
    if (tag === 'a' || tag === 'button' || tag === 'summary') { Comp = 'Pressable'; rn.add('Pressable'); if (href) { hooks.go = true; props.push(`onPress={() => go(${q(href)})}`); } if (o.attrs['aria-label']) props.push(`accessibilityLabel=${q(o.attrs['aria-label'])}`); props.push('accessibilityRole="button"'); }
    else rn.add('View');
    // bare text children inside views need Text wrappers using inherited text style
    const kidsOut = o.kids.map((k) => emit(k, t, depth + 1, o)).filter(Boolean);
    let wrapperOpen, wrapperClose;
    const gradLayers = grad || [];
    // layered gradients: first = top-most
    const linear = gradLayers.filter((x) => x.kind === 'linear')[0];
    const radials = gradLayers.filter((x) => x.kind === 'radial');
    const conic = gradLayers.filter((x) => x.kind === 'conic')[0];
    let bg = '';
    if (linear) {
      extraImports.add('LinearGradient');
      const th = (linear.ang * Math.PI) / 180, sx = Math.sin(th), sy = -Math.cos(th);
      bg += `<LinearGradient pointerEvents="none" colors={${JSON.stringify(linear.stops.map((s) => s.color))}} locations={${JSON.stringify(linear.pos)}} start={{x:${(0.5 - sx / 2).toFixed(3)},y:${(0.5 - sy / 2).toFixed(3)}}} end={{x:${(0.5 + sx / 2).toFixed(3)},y:${(0.5 + sy / 2).toFixed(3)}}} style={StyleSheet.absoluteFill}/>`;
      rn.add('StyleSheet');
    }
    for (const r of radials) { extraImports.add('Radial'); bg += `<Radial stops={${JSON.stringify(r.stops.map((s, i) => ({ color: s.color, at: r.pos[i] })))}}/>`; }
    if (conic) { extraImports.add('Conic'); bg += `<Conic/>`; }
    if (bg && !style.overflow) { /* gradients fill the box; clip to radius */ if (Object.keys(style).some((k) => /Radius$/.test(k))) style.overflow = 'hidden'; }
    if (bg && !style.position) style.position = style.position; // keep as is; children render above absolute fill
    const children = bg + kidsOut.join('\n');
    const press = Comp === 'Pressable' ? ` style={${JSON.stringify(style)}}` : ` style={${JSON.stringify(style)}}`;
    return `<${Comp}${props.length ? ' ' + props.join(' ') : ''}${press}>${children}</${Comp}>`;
  }
  function emitInlineText(k, inh) {
    const t = textStyleFrom(k, inh, false); const s = { ...convertStyle(k, inh).style, ...textRN(t) };
    // only emit differences for nested text; simplest: carry full style
    rn.add('Text');
    const inner = k.kids.map((x) => (x.t !== undefined ? jsxText(x.t) : x.tag === 'br' ? '{"\\n"}' : emitInlineText(x, t))).join('');
    const sty = {}; for (const key of ['color', 'fontFamily', 'fontSize', 'lineHeight']) if (s[key] !== undefined) sty[key] = s[key];
    return `<Text style={${JSON.stringify(sty)}}>${inner}</Text>`;
  }
  const base = { color: 'rgb(18, 22, 26)', 'font-size': '16px', 'font-weight': '400' };
  const body = emit(tree, base, 0, null);
  const comps = [...used].sort();
  const imports = [
    `import React from 'react';`,
    `import { ${[...rn, 'View'].filter((v, i, a) => a.indexOf(v) === i).sort().join(', ')} } from 'react-native';`,
    comps.length ? `import Svg, { ${comps.filter((c) => c !== 'Svg').map((c) => (c === 'SvgText' ? 'Text as SvgText' : c)).join(', ')} } from 'react-native-svg';` : '',
    extraImports.size ? `import { ${[...extraImports].join(', ')} } from '../ui';` : '',
    hooks.go ? `import { useGo } from '../nav';` : '',
  ].filter(Boolean).join('\n');
  return `// GENERATED from wireframe ${id} by gen/gen.js, then hand-edited. Do not regenerate over edits.\n${imports}\n\nexport default function ${NAMES[id]}Screen() {\n${hooks.go ? '  const go = useGo();\n' : ''}  return (\n${body}\n  );\n}\n`;
}
function jsxText(t) { return '{' + JSON.stringify(t) + '}'; }

fs.mkdirSync('out', { recursive: true });
for (const id of Object.keys(NAMES)) {
  const tree = JSON.parse(fs.readFileSync(`trees/${id}.json`, 'utf8'));
  fs.writeFileSync(`out/${NAMES[id]}.tsx`, gen(tree, id));
}
console.log('done');
