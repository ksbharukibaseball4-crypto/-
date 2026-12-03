import { geoMiller } from 'd3-geo-projection';
const [K, CX, CY, TY, json] = process.argv.slice(2); const w = 3840, h = 2160;
const proj = geoMiller().scale(w / +K).translate([w * 0.5, h * +TY]).center([+CX, +CY]);
console.log(JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(json)).map(([k, v]) => [k, proj(v)]))));
