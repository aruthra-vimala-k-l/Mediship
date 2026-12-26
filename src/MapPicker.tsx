import React, { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';

// Real, draggable OpenStreetMap (Leaflet) with a fixed centre pin. Works in Expo Go and on web.
// Why OSM: no API key needed for the MVP. Swap for Google Maps once a key and billing exist.
export type Picked = { lat: number; lng: number };

const html = (lat: number, lng: number) => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#m{margin:0;height:100%;background:#eaefe8}.pin{position:absolute;left:50%;top:50%;width:34px;height:44px;margin:-44px 0 0 -17px;z-index:999;pointer-events:none;transition:transform .15s}
.pin.up{transform:translateY(-8px)}.sh{position:absolute;left:50%;top:50%;width:14px;height:5px;margin:-3px 0 0 -7px;border-radius:50%;background:rgba(0,0,0,.25);z-index:998;pointer-events:none}</style></head>
<body><div id="m"></div><svg class="pin" id="pin" viewBox="0 0 34 44"><path d="M17 43C8 31 2 25 2 16a15 15 0 0 1 30 0c0 9-6 15-15 27z" fill="#143825"/><circle cx="17" cy="16" r="6" fill="#ffab66"/></svg><div class="sh"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
if(!window.L){document.getElementById('pin').style.display='none';document.getElementById('m').innerHTML='<div style="font:14px sans-serif;color:#55615a;padding:24px;text-align:center">The map could not load (slow or no internet). Type your address in the box instead; pharmacies near it will still be asked.</div>';}else{
var map=L.map('m',{zoomControl:false,attributionControl:true}).setView([${lat},${lng}],16);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
function send(o){var s=JSON.stringify(o);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else parent.postMessage(s,'*');}
var pin=document.getElementById('pin');
map.on('movestart',function(){pin.classList.add('up')});
map.on('moveend',function(){pin.classList.remove('up');var c=map.getCenter();send({lat:c.lat,lng:c.lng});});
function recenter(a,b){map.setView([a,b],17)}
window.addEventListener('message',function(e){try{var d=JSON.parse(e.data);if(d.recenter)recenter(d.lat,d.lng)}catch(_){}});
document.addEventListener('message',function(e){try{var d=JSON.parse(e.data);if(d.recenter)recenter(d.lat,d.lng)}catch(_){}});
send({ready:true});
}
</script></body></html>`;

export default function MapPicker({ initial, target, onMove, height = 360 }: { initial: Picked; target?: Picked | null; onMove(p: Picked): void; height?: number }) {
  const first = useRef(initial).current;
  const src = useRef(html(first.lat, first.lng)).current;
  const ref = useRef<any>(null);

  useEffect(() => {
    if (!target) return;
    const msg = JSON.stringify({ recenter: true, lat: target.lat, lng: target.lng });
    if (Platform.OS === 'web') ref.current?.contentWindow?.postMessage(msg, '*');
    else ref.current?.postMessage?.(msg);
  }, [target]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const h = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow || typeof e.data !== 'string') return;
      try { const d = JSON.parse(e.data); if (d.lat != null) onMove({ lat: d.lat, lng: d.lng }); } catch {}
    };
    window.addEventListener('message', h);
    return () => window.removeEventListener('message', h);
  }, [onMove]);

  if (Platform.OS === 'web') {
    return (
      <View style={{ height, backgroundColor: '#eaefe8' }}>
        {React.createElement('iframe', { ref, srcDoc: src, style: { border: 0, width: '100%', height: '100%' }, title: 'Map' })}
      </View>
    );
  }
  const { WebView } = require('react-native-webview');
  return (
    <View style={{ height, backgroundColor: '#eaefe8' }}>
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html: src }}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(e: any) => { try { const d = JSON.parse(e.nativeEvent.data); if (d.lat != null) onMove({ lat: d.lat, lng: d.lng }); } catch {} }}
        style={{ backgroundColor: '#eaefe8' }}
        nestedScrollEnabled
      />
    </View>
  );
}
