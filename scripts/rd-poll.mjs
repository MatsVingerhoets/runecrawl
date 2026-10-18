import fs from 'node:fs';
const [id, out] = process.argv.slice(2);
for (let i = 0; i < 150; i++) {
  const r = await fetch(`https://api.retrodiffusion.ai/v2/inferences/tasks/${id}`, { headers: { 'X-RD-Token': process.env.RETRO_DIFFUSION_API_KEY } });
  const j = await r.json();
  if (j.status && !['pending', 'processing', 'accepted', 'queued', 'running'].includes(j.status) || j.base64_images || j.output_urls?.length) {
    const imgs = j.base64_images || (j.result && j.result.base64_images) || [];
    imgs.forEach((b, k) => { fs.writeFileSync(`${out}-${k}.png`, Buffer.from(b, 'base64')); console.log('saved', `${out}-${k}.png`); });
    delete j.base64_images; if (j.result) delete j.result.base64_images;
    console.log(JSON.stringify(j).slice(0, 800)); process.exit(0);
  }
  await new Promise((r) => setTimeout(r, 3000));
}
console.log('still pending');
