import { darkColors, lightColors } from '../../styles/theme';
import { LEAFLET_CSS, LEAFLET_HEAT_JS, LEAFLET_JS } from './leafletAssets';

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';

// JSON that is safe inside a <script> element: category names are typed by the user.
const toScriptData = (value) =>
  JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

// Runs inside the map document.
const MAP_SCRIPT = `
function post(type) {
  var message = JSON.stringify({ type: type });
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(message);
  else window.parent.postMessage(message, '*');
}
if (!window.L) post('rytm:tiles-error');

var map = L.map('map', { scrollWheelZoom: false });
map.attributionControl.setPrefix(false);

var loaded = false;
var reported = false;
var tiles = L.tileLayer(config.tileUrl, { maxZoom: 19, attribution: config.attribution });
tiles.on('tileload', function () { loaded = true; });
tiles.on('tileerror', function () {
  if (!loaded && !reported) {
    reported = true;
    post('rytm:tiles-error');
  }
});

var places = data.clusters.slice().sort(function (a, b) { return b.count - a.count; });
var points = places.map(function (p) { return [p.latitude, p.longitude]; });
var me = data.userPosition;
if (me) map.setView([me.latitude, me.longitude], 15);
else if (points.length === 1) map.setView(points[0], 15);
else map.fitBounds(points, { padding: [40, 40], maxZoom: 16 });
tiles.addTo(map);

if (places.length) {
  var maxCount = places[0].count;
  // Weights start well above zero, so a place visited once is still visible on the map.
  L.heatLayer(
    places.map(function (p) { return [p.latitude, p.longitude, 0.45 + 0.55 * (p.count / maxCount)]; }),
    { radius: 34, blur: 24, max: 1, maxZoom: 1, minOpacity: 0.35, gradient: config.gradient }
  ).addTo(map);
}

var labels = places.filter(function (p) { return p.label; }).map(function (p) {
  var element = document.createElement('span');
  element.textContent = p.label;
  var icon = L.divIcon({ className: 'place', html: element, iconSize: [0, 0] });
  L.marker([p.latitude, p.longitude], { icon: icon, interactive: false, keyboard: false }).addTo(map);
  return element;
});

// The most visited places keep their label; one that would cover it is hidden until zoomed in.
function declutter() {
  var taken = [];
  labels.forEach(function (element) {
    element.style.visibility = 'visible';
    var box = element.getBoundingClientRect();
    var covers = taken.some(function (other) {
      return box.left < other.right && box.right > other.left &&
        box.top < other.bottom && box.bottom > other.top;
    });
    if (covers) element.style.visibility = 'hidden';
    else taken.push(box);
  });
}
map.on('zoomend', declutter);
declutter();

if (me) {
  L.circleMarker([me.latitude, me.longitude], {
    radius: 8, weight: 3, color: config.userBorder, fillColor: config.userFill, fillOpacity: 1
  }).addTo(map);
}
`;

/** A self-contained HTML document with the places heat map. Only the tiles come from the network. */
export function buildMapHtml({ clusters, userPosition = null, dark = false }) {
  const colors = dark ? darkColors : lightColors;
  const config = {
    tileUrl: TILE_URL,
    attribution: ATTRIBUTION,
    gradient: { 0.2: colors.heatLow, 0.45: colors.heatMid, 0.85: colors.heatHigh },
    userFill: colors.sky,
    userBorder: colors.thumb,
  };
  const tileFilter = dark
    ? '.leaflet-tile-pane { filter: invert(1) hue-rotate(180deg) brightness(0.95) contrast(0.9); }'
    : '';

  return `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>${LEAFLET_CSS}</style>
<style>
html, body, #map { height: 100%; margin: 0; background: ${colors.background}; }
${tileFilter}
.place span { position: absolute; transform: translate(-50%, -50%); white-space: nowrap;
  font: 700 12px -apple-system, Roboto, sans-serif; color: ${colors.textPrimary};
  background: ${colors.card}; border-radius: 12px; padding: 4px 10px;
  box-shadow: 0 1px 4px ${colors.shadow}33; }
.leaflet-control-attribution, .leaflet-bar a { background: ${colors.card} !important;
  color: ${colors.textPrimary} !important; }
.leaflet-control-attribution a { color: ${colors.textLink}; }
</style>
</head>
<body>
<div id="map"></div>
<script>${LEAFLET_JS}</script>
<script>${LEAFLET_HEAT_JS}</script>
<script id="rytm">
var data = ${toScriptData({ clusters, userPosition })};
var config = ${toScriptData(config)};
${MAP_SCRIPT}
</script>
</body>
</html>`;
}
