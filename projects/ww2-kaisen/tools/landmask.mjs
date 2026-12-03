// Usage: node tools/landmask.mjs out.svg [W H]  -> land silhouette (white on black) in Miller projection
import fs from 'fs';
import { geoPath, geoGraticule10 } from 'd3-geo';
import { geoMiller } from 'd3-geo-projection';
import { feature } from 'topojson-client';
const [out, W = 3840, H = 2160, K = 6.7, CX = 10, CY = 8, TY = 0.55] = process.argv.slice(2);
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json'));
const land = feature(topo, topo.objects.land);
const ctopo = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const borders = (await import('topojson-client')).mesh(ctopo, ctopo.objects.countries, (a, b) => a !== b);
const w = +W, h = +H;
const proj = geoMiller().scale(w / +K).translate([w * 0.5, h * +TY]).center([+CX, +CY]);
const p = geoPath(proj);
const grat = p(geoGraticule10());
fs.writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/><path d="${p(land)}" fill="#fff"/></svg>`);
fs.writeFileSync(out.replace('.svg', '_grat.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/><path d="${grat}" fill="none" stroke="#fff" stroke-width="2"/></svg>`);
fs.writeFileSync(out.replace('.svg', '_bord.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/><path d="${p(borders)}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/></svg>`);
fs.writeFileSync(out.replace('.svg', '_proj.json'), JSON.stringify({ W: w, H: h, K: +K, CX: +CX, CY: +CY, TY: +TY, projection: 'miller' }));
