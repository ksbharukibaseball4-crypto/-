// Pacific-centred Miller world (Japanese-style) at 7680x4320: land/graticule SVG masks + country paths for highlights.
import fs from 'fs';
import { geoPath, geoGraticule10, geoArea } from 'd3-geo';
import { geoMiller } from 'd3-geo-projection';
import { feature, mesh } from 'topojson-client';
const W = 7680, H = 4320, S = W / (2 * Math.PI);
export const proj = geoMiller().rotate([-150, 0]).scale(S).translate([W / 2, 2390]).precision(0.1);
const p = geoPath(proj);
const land = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json'));
const ctry = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const svg = (d, extra = 'fill="#fff"') => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/><path d="${d}" ${extra}/></svg>`;
fs.mkdirSync('out/map', { recursive: true });
fs.writeFileSync('out/map/land.svg', svg(p(feature(land, land.objects.land))));
fs.writeFileSync('out/map/grat.svg', svg(p(geoGraticule10()), 'fill="none" stroke="#fff" stroke-width="3"'));
const feats = feature(ctry, ctry.objects.countries).features;
const by = (names) => ({ type: 'FeatureCollection', features: feats.filter((f) => names.includes(f.properties.name)) });
const USSR = ['Russia', 'Ukraine', 'Belarus', 'Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Tajikistan', 'Georgia', 'Armenia', 'Azerbaijan'];
const MAN = [[119.5, 40], [118.5, 43], [116.6, 46.4], [118.2, 48.6], [120.5, 52.5], [123, 53.4], [126, 52.8], [127.6, 50.2], [130.5, 48.8], [132.5, 47.8], [134.7, 48.3], [133.5, 45.5], [131.2, 44.9], [131, 42.8], [130.5, 42.5], [129, 42.1], [126.5, 41.4], [124.4, 40.0], [122.2, 39.2], [121.2, 38.8], [121.8, 40.2], [120.8, 40.6], [119.5, 40]];
const fixRing = (f) => (geoArea(f) > 2 * Math.PI ? { ...f, geometry: { ...f.geometry, coordinates: [f.geometry.coordinates[0].slice().reverse()] } } : f);
const manchuria = fixRing({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [MAN] } });
const out = {
  W, H,
  regions: {
    japan: p(by(['Japan'])), korea: p(by(['South Korea', 'North Korea'])), china: p(by(['China'])), taiwan: p(by(['Taiwan'])),
    ussr: p(by(USSR)), usa: p(by(['United States of America'])), uk: p(by(['United Kingdom'])), france: p(fixRing({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[-4.8, 48.4], [-1.6, 43.4], [3.2, 42.4], [7.6, 43.8], [6.1, 46.3], [8.2, 48.9], [5.8, 49.5], [2.5, 51.1], [-1.4, 49.7], [-4.8, 48.4]]] } })) , manchuria: p(manchuria),
  },
  labels: Object.fromEntries(Object.entries({
    japan: [144.5, 37.5], korea: [123.2, 36.8], manchuria: [126, 47], china: [106, 33], ussr: [100, 61], usa: [-99, 39], uk: [-6.5, 57.5], france: [1.0, 45.2], germany: [14.5, 52.8], pacific: [-170, 25], europe: [12, 50],
    tokyo: [139.7, 35.7], asia: [128, 38], world: [150, 15],
  }).map(([k, v]) => [k, proj(v)])),
};
out.regions.germany = p(by(['Germany']));
fs.writeFileSync('src/mapdata.json', JSON.stringify(out));
console.log(Object.fromEntries(Object.entries(out.regions).map(([k, v]) => [k, (v || '').length])), out.labels.japan, out.labels.usa, out.labels.uk);
