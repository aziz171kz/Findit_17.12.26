// Создаёт QR-код для ссылки: node tools/make-qr.js https://ваш-сайт.kz [имя-файла]
const fs=require('fs'),zlib=require('zlib'),{qrMatrix,qrSvg}=require('../public/qr.js');
const url=process.argv[2],out=process.argv[3]||'findit-qr';
if(!url){console.log('Использование: node tools/make-qr.js https://ваш-сайт.kz');process.exit(1)}
fs.writeFileSync(out+'.svg',qrSvg(url));
const m=qrMatrix(url),Q=4,S=12,n=(m.length+Q*2)*S,raw=Buffer.alloc((n*3+1)*n,255);
for(let y=0;y<n;y++){raw[y*(n*3+1)]=0;for(let x=0;x<n;x++){const mx=Math.floor(x/S)-Q,my=Math.floor(y/S)-Q;if(mx>=0&&my>=0&&mx<m.length&&my<m.length&&m[my][mx]){const o=y*(n*3+1)+1+x*3;raw[o]=raw[o+1]=raw[o+2]=0}}}
const crcT=Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0});
const crc=b=>{let c=~0;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return(~c)>>>0};
const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]),c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])};
const ih=Buffer.alloc(13);ih.writeUInt32BE(n,0);ih.writeUInt32BE(n,4);ih[8]=8;ih[9]=2;
fs.writeFileSync(out+'.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
console.log('Готово: '+out+'.png и '+out+'.svg');
