import QRCode from 'qrcode';

export function buildRoomQr(url:string) {
  const {modules}=QRCode.create(url,{errorCorrectionLevel:'M'});
  const margin=4,size=modules.size+margin*2;
  let path='';
  for(let row=0;row<modules.size;row++)for(let col=0;col<modules.size;col++) {
    if(modules.get(row,col))path+=`M${col+margin} ${row+margin}h1v1h-1z`;
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="280" height="280" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="white"/><path d="${path}" fill="#0f172a"/></svg>`;
  return {size,path,download:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`};
}
