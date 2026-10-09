// Candidate sheet for RD item takes (art/PROMPTS.md batch 16+): each file's white background flood-filled (preview only), 4× on the hotbar well colour. Usage: node scripts/rd-sheet.mjs <out.png> <take.png>…
import { PNG } from 'pngjs';
import fs from 'node:fs';
function fill(file){const p=PNG.sync.read(fs.readFileSync(file));const W=p.width,H=p.height,bpp=p.data.length/(W*H);const d=Buffer.alloc(W*H*4);
for(let i=0;i<W*H;i++){for(let c=0;c<3;c++)d[i*4+c]=p.data[i*bpp+c];d[i*4+3]=bpp===4?p.data[i*4+3]:255;}
if(bpp===4&&d[3]===0)return{W,H,d};
const bg=[d[0],d[1],d[2]];const isBg=i=>Math.abs(d[i]-bg[0])+Math.abs(d[i+1]-bg[1])+Math.abs(d[i+2]-bg[2])<18;
const seen=new Uint8Array(W*H),st=[];for(let i=0;i<W;i++)st.push([i,0],[i,H-1]);for(let i=0;i<H;i++)st.push([0,i],[W-1,i]);while(st.length){const[x,y]=st.pop();if(x<0||y<0||x>=W||y>=H||seen[y*W+x])continue;seen[y*W+x]=1;const i=(y*W+x)*4;if(!isBg(i))continue;d[i+3]=0;st.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);}
// enclosed background (a key's ring hole; key files only — elsewhere enclosed white is a highlight): any other region of the background colour of ≥ 4 px
for(let s0=0;/key/.test(file)&&s0<W*H;s0++){if(seen[s0]||!isBg(s0*4))continue;const reg=[],q=[s0];seen[s0]=1;while(q.length){const j=q.pop();reg.push(j);const x=j%W,y=(j/W)|0;for(const[nx,ny]of[[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){if(nx<0||ny<0||nx>=W||ny>=H)continue;const n=ny*W+nx;if(seen[n]||!isBg(n*4))continue;seen[n]=1;q.push(n);}}if(reg.length>=16)for(const j of reg)d[j*4+3]=0;}
return{W,H,d};}
const files=process.argv.slice(3);const k=4,cell=48*k+24;const o=new PNG({width:cell*files.length,height:cell});
for(let i=0;i<o.data.length;i+=4){o.data[i]=0x31;o.data[i+1]=0x27;o.data[i+2]=0x21;o.data[i+3]=255;}
files.forEach((f,n)=>{const{W,H,d}=fill(f);for(let y=0;y<H*k;y++)for(let x=0;x<W*k;x++){const si=((y/k|0)*W+(x/k|0))*4;if(!d[si+3])continue;const di=((y+12)*o.width+n*cell+12+x)*4;for(let c=0;c<3;c++)o.data[di+c]=d[si+c];}});
fs.writeFileSync(process.argv[2],PNG.sync.write(o));
