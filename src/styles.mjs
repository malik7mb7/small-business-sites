// The look: a painted shop sign, a scalloped awning and a strip of eight-point tiles. System fonts only.

import { PAPER, themeColors } from "./theme.mjs";

const vars = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(";");

const star = (color) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><g fill='${color}'><path d='M6 6h12v12H6z'/><path d='M12 3.5l8.5 8.5-8.5 8.5L3.5 12z'/></g><circle cx='12' cy='12' r='2.5' fill='#fff'/></svg>`,
  )}")`;

const BASE = `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-padding-block-end:6rem}
body{margin:0;background:var(--paper);color:var(--ink);font:1.0625rem/1.75 "Segoe UI",system-ui,"Geeza Pro","Noto Naskh Arabic",Tahoma,sans-serif}
h1,h2,h3,.name{font-family:"Noto Kufi Arabic","SF Arabic","Geeza Pro","Segoe UI",Tahoma,sans-serif;line-height:1.4;margin:0}
p{margin:0 0 .75rem}
a{color:var(--accent);text-underline-offset:.2em}
:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
[hidden]{display:none!important}
.skip{position:absolute;inset-inline-start:.5rem;inset-block-start:-10rem;background:var(--card);padding:.5rem 1rem;z-index:5}
.skip:focus{inset-block-start:.5rem}
.sign{background:var(--band);color:var(--onBand);padding:.75rem 1rem 1.5rem;text-align:center}
.top{max-width:46rem;margin:0 auto .75rem;display:flex;justify-content:flex-end;min-height:2.75rem}
.top a{color:inherit;display:inline-flex;align-items:center;padding:0 .9rem;border:2px solid;border-radius:2rem;text-decoration:none;font-weight:600}
.sign a:focus-visible{outline-color:var(--onBand)}
.board{max-width:46rem;margin:0 auto;border:3px solid;outline:1px solid;outline-offset:5px;border-radius:.25rem;padding:1.5rem 1rem}
.board .name{font-size:clamp(2rem,8vw,3.5rem);font-weight:800;margin:0;overflow-wrap:anywhere}
.board .name a{color:inherit;text-decoration:none}
.board p:last-child{margin:0;font-size:1.15rem}
.awning{height:18px;background:radial-gradient(circle at 18px 0,var(--band) 17px,transparent 18px) repeat-x;background-size:36px 18px}
.pages ul{list-style:none;display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;margin:0;padding:.75rem 1rem 0}
.pages a{display:inline-flex;align-items:center;min-height:2.75rem;padding:0 1rem;border-block-end:3px solid transparent;text-decoration:none;font-weight:700}
.pages a[aria-current]{border-block-end-color:var(--accent);color:var(--ink)}
main,footer{max-width:46rem;margin:0 auto;padding:1.5rem 1rem}
section{margin-block-end:2.5rem;overflow-wrap:break-word}
.title{display:flex;align-items:center;gap:.6rem;font-size:1.5rem;margin-block-end:1rem}
.title::after{content:"";flex:1;min-width:2rem;height:24px;background:var(--tile);background-repeat:space no-repeat}
.lead{font-size:1.2rem}
.actions{display:flex;flex-wrap:wrap;gap:.9rem;margin:0 0 2rem;padding:0;list-style:none;justify-content:center}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:3rem;padding:.25rem 1.4rem;border:2px solid var(--accent);border-radius:.3rem;font:inherit;font-weight:700;text-decoration:none;background:var(--card);color:var(--accent);box-shadow:4px 4px 0 var(--accent)}
.btn.solid{background:var(--accent);color:var(--paper);box-shadow:4px 4px 0 var(--ink)}
.btn[aria-disabled=true]{background:var(--card);color:var(--soft);border-color:var(--rule);border-style:dashed;box-shadow:none}
.cards{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));margin:0 0 1rem;padding:0;list-style:none}
.cards li{background:var(--card);border:1px solid var(--rule);border-block-start:6px solid var(--accent);padding:1rem}
.cards h2,.cards h3{font-size:1.1rem;margin-block-end:.4rem}
.cards p:last-child{margin:0}
.price{font-weight:800;color:var(--accent);white-space:nowrap}
.list{list-style:none;margin:0;padding:0}
.line{display:flex;align-items:baseline;gap:.6rem}
.line h3{font-size:1.1rem}
.leader{flex:1;min-width:1rem;border-block-end:3px dotted var(--rule)}
.dish{padding-block:.7rem}
.desc{color:var(--soft);margin:0}
.chips ul{display:flex;flex-wrap:wrap;gap:.5rem;list-style:none;padding:0;margin:0 0 2rem}
.chips a{display:inline-flex;align-items:center;min-height:2.75rem;padding:0 1rem;border:1px solid var(--rule);border-radius:2rem;background:var(--card);text-decoration:none;font-weight:600}
table{width:100%;border-collapse:collapse}
th,td{text-align:start;padding:.5rem 0;border-block-end:1px dashed var(--rule)}
td{text-align:end}
th{font-weight:700}
dl{display:grid;grid-template-columns:auto 1fr;gap:.35rem 1rem;margin:0}
dt{font-weight:700}
dd{margin:0;overflow-wrap:anywhere}
.qr{text-align:center}
.qr svg{width:min(15rem,100%);height:auto;border:1px solid var(--rule)}
.url{direction:ltr;unicode-bidi:isolate;overflow-wrap:anywhere;color:var(--soft)}
footer{border-block-start:1px solid var(--rule);color:var(--soft);font-size:.95rem}
.demo{border:2px dashed var(--rule);padding:.5rem 1rem;text-align:center}
.good{display:grid;grid-template-columns:1fr auto;gap:.25rem 1rem;align-items:center;background:var(--card);border:1px solid var(--rule);border-inline-start:6px solid var(--accent);padding:.8rem 1rem;margin-block-end:.75rem}
.good h3{font-size:1.1rem}
.good>.price{justify-self:end}
.qty{display:none;grid-column:1/-1;justify-self:end;gap:.35rem}
.js .qty{display:flex}
.qty button,.qty input{min-width:2.75rem;height:2.75rem;font:inherit;font-weight:800;border:2px solid var(--rule);border-radius:.3rem;background:var(--paper);color:var(--ink);text-align:center}
.qty button{cursor:pointer}
.qty input{width:3.5rem}
.good.chosen{border-inline-start-width:14px;padding-inline-start:.5rem}
.order{display:none;background:var(--card);border:3px solid var(--accent);padding:1rem}
.js .order{display:block}
.order label{display:block;font-weight:700;margin-block-start:.75rem}
.order input,.order textarea{width:100%;font:inherit;padding:.5rem;border:2px solid var(--rule);border-radius:.3rem;background:var(--paper);color:var(--ink)}
.order .btn{margin-block:1rem;width:100%}
.preview{white-space:pre-wrap;font:inherit;background:var(--paper);border:1px dashed var(--rule);padding:.75rem;overflow-wrap:anywhere;margin:0}
.bar{display:none;position:sticky;inset-block-end:0;background:var(--ink);color:var(--paper);padding:.35rem 1rem;justify-content:center;align-items:center;gap:.25rem 1.25rem;flex-wrap:wrap;font-size:.95rem;line-height:1.5}
.js .bar{display:flex}
.bar a{color:inherit;font-weight:800;min-height:2.75rem;display:inline-flex;align-items:center}
.bar a:focus-visible{outline-color:var(--paper)}
.card-page{--accent:#000;--ink:#000;max-width:24rem;margin:2rem auto 1rem;text-align:center;background:#fff;color:#000;border:3px solid #000;outline:1px solid #000;outline-offset:6px;padding:1.5rem}
.card-page h1{font-size:2rem}
.card-page svg{width:16rem;height:16rem;max-width:100%}
.card-page .url{color:#333;font-size:.9rem;margin:0}
@media print{
  body{background:#fff;color:#000}
  .sign{background:#fff;color:#000;padding:0}
  .awning,.top,.pages,.chips,.actions,.bar,.order,.qty,.skip,.noprint{display:none!important}
  .dish,.good{break-inside:avoid}
  .good,.cards li{background:#fff}
  .price{color:#000}
}
`;

export function stylesheet(color) {
  const t = themeColors(color);
  const light = { ...PAPER.light, accent: t.accentLight, band: t.band, onBand: t.onBand, tile: star(t.accentLight) };
  const dark = { ...PAPER.dark, accent: t.accentDark, tile: star(t.accentDark) };
  return `:root{color-scheme:light dark;${vars(light)}}\n@media screen and (prefers-color-scheme:dark){:root{${vars(dark)}}}\n${BASE.trim()}`;
}
