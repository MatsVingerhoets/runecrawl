import fs from 'node:fs'; import { PNG } from 'pngjs';
const [out, x0, y0, w, h, k, ...ins] = process.argv.slice(2); const K=+k, W=+w, H=+h;
const o = new PNG({ width: W*K*ins.length, height: H*K });
ins.forEach((f, n) => { const p = PNG.sync.read(fs.readFileSync(f));
  for (let y=0;y<H*K;y++) for (let x=0;x<W*K;x++){ const i=((+y0+(y/K|0))*p.width+(+x0+(x/K|0)))*4, j=(y*o.width+n*W*K+x)*4; for(let c=0;c<4;c++)o.data[j+c]=p.data[i+c]; } });
fs.writeFileSync(out, PNG.sync.write(o));
