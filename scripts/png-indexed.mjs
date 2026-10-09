// Re-encode a PNG as an 8-bit indexed PNG (≤ 256 colours, pixel-identical RGB, alpha dropped) so its base64 is short enough to pass to Retro Diffusion as reference_images; verifies itself. Usage: node scripts/png-indexed.mjs <in.png> <out.png> && base64 -w0 <out.png>
import { PNG } from 'pngjs';
import fs from 'node:fs';
import zlib from 'node:zlib';
const p=PNG.sync.read(fs.readFileSync(process.argv[2]));const W=p.width,H=p.height;const b=p.data.length/(W*H);
const pal=[],map=new Map(),idx=Buffer.alloc((W+1)*H);
for(let y=0;y<H;y++){idx[y*(W+1)]=0;for(let x=0;x<W;x++){const i=(y*W+x)*b;const k=(p.data[i]<<16)|(p.data[i+1]<<8)|p.data[i+2];if(!map.has(k)){map.set(k,pal.length);pal.push(k);}idx[y*(W+1)+1+x]=map.get(k);}}
if(pal.length>256)throw new Error('too many colours '+pal.length);
const crcT=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcT[n]=c>>>0;}
const crc=buf=>{let c=0xffffffff;for(const v of buf)c=crcT[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);};
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(W,0);ihdr.writeUInt32BE(H,4);ihdr[8]=8;ihdr[9]=3;
const plte=Buffer.alloc(pal.length*3);pal.forEach((k,i)=>{plte[i*3]=k>>16;plte[i*3+1]=(k>>8)&255;plte[i*3+2]=k&255;});
const out=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('PLTE',plte),chunk('IDAT',zlib.deflateSync(idx,{level:9})),chunk('IEND',Buffer.alloc(0))]);
fs.writeFileSync(process.argv[3],out);
const q=PNG.sync.read(out);let same=true;for(let i=0;i<W*H;i++)for(let c=0;c<3;c++)if(q.data[i*4+c]!==p.data[i*b+c])same=false;
console.error('colours',pal.length,'bytes',out.length,'pixel-identical',same);
