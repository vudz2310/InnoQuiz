import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true},appType:'custom'});
try {
 const {buildRoomQr}=await server.ssrLoadModule('/src/features/activities/roomQr.ts');
 for(const url of ['http://localhost:5174/exam-rooms?code=AB12CD34EF','https://innoquiz-kappa.vercel.app/exam-rooms?code=0123456789']) {
  const qr=buildRoomQr(url),scale=8,width=qr.size*scale;
  const pixels=new Uint8ClampedArray(width*width*4).fill(255);
  for(const match of qr.path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
   const x=Number(match[1]),y=Number(match[2]);
   for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){const i=((y*scale+dy)*width+x*scale+dx)*4;pixels[i]=pixels[i+1]=pixels[i+2]=0;}
  }
  assert.equal(jsQR(pixels,width,width)?.data,url,'The rendered QR path must decode to the exact join link');
  assert.ok(decodeURIComponent(qr.download.split(',')[1]).includes(qr.path));
 }
 console.log('Displayed and downloadable room QR decode to exact join links.');
} finally {await server.close();}
