// The same dial, crown and orange hand as the watch.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u = (x+.5)/n-.5, v = (y+.5)/n-.55;
    const radius = Math.hypot(u,v);
    const face = Math.abs(radius-.313)<.027;
    const crown = (Math.abs(u)<.086 && Math.abs(v+.402)<.03) || (Math.abs(u)<.03 && Math.abs(v+.36)<.04);
    const hand = Math.hypot(u*.866+v*.5, Math.max(0,Math.abs(u*.5-v*.866-.108)-.108))<.026;
    const color = hand || radius<.047 || crown ? 0xff902e : face ? 0xf8f8f8 : 0x101113;
    data.writeUIntBE(color, y*(n*3+1)+1+x*3, 3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}
