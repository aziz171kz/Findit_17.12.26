/* Мини-генератор QR-кода (байтовый режим, коррекция M, версии 1–10). Без зависимостей. */
function qrMatrix(text){
 const data=[...new TextEncoder().encode(text)];
 if(data.length>150)throw new Error('Ссылка слишком длинная для QR (максимум 150 байт)');
 const ECC=[0,10,16,26,18,24,16,18,22,22,26],NB=[0,1,1,1,2,2,4,4,4,5,5];
 const raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55}if(v>=7)r-=36;return r};
 let ver=1;for(;;ver++){if(ver>9)throw new Error('Текст слишком длинный для QR');
  const cap=Math.floor(raw(ver)/8)-ECC[ver]*NB[ver];if(4+(ver<10?8:16)+data.length*8<=cap*8)break}
 const size=ver*4+17,cap=Math.floor(raw(ver)/8)-ECC[ver]*NB[ver];
 let bits=[];const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
 put(4,4);put(data.length,ver<10?8:16);data.forEach(b=>put(b,8));
 put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
 const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));
 for(let p=0xEC;cw.length<cap;p^=0xEC^0x11)cw.push(p);
 const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
 const deg=ECC[ver],div=new Array(deg-1).fill(0).concat([1]);
 for(let i=0,root=1;i<deg;i++){for(let j=0;j<div.length;j++){div[j]=mul(div[j],root);if(j+1<div.length)div[j]^=div[j+1]}root=mul(root,2)}
 const rs=d=>{const r=new Array(deg).fill(0);for(const b of d){const f=b^r.shift();r.push(0);for(let i=0;i<deg;i++)r[i]^=mul(div[i],f)}return r};
 const nb=NB[ver],rc=Math.floor(raw(ver)/8),ns=nb-rc%nb,sl=Math.floor(rc/nb),blocks=[];
 for(let i=0,k=0;i<nb;i++){const dl=sl-deg+(i<ns?0:1),d=cw.slice(k,k+dl);k+=dl;const e=rs(d);if(i<ns)d.push(0);blocks.push(d.concat(e))}
 const all=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!=sl-deg||j>=ns)all.push(b[i])});
 const M=Array.from({length:size},()=>new Array(size).fill(false)),F=Array.from({length:size},()=>new Array(size).fill(false));
 const set=(x,y,v)=>{if(x>=0&&x<size&&y>=0&&y<size){M[y][x]=v;F[y][x]=true}};
 for(let i=0;i<size;i++){set(6,i,i%2==0);set(i,6,i%2==0)}
 for(const[cx,cy]of[[3,3],[size-4,3],[3,size-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!=2&&d!=4)}
 const na=ver>1?Math.floor(ver/7)+2:0,pos=[];
 if(na){const step=Math.ceil((ver*4+4)/(na*2-2))*2;pos.push(6);for(let p=size-7;pos.length<na;p-=step)pos.splice(1,0,p)}
 pos.forEach((a,i)=>pos.forEach((b,j)=>{if(!((i==0&&j==0)||(i==0&&j==na-1)||(i==na-1&&j==0)))for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!=1)}));
 if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const vb=ver<<12|r;for(let i=0;i<18;i++){const b=(vb>>>i)&1,a=size-11+i%3,c=Math.floor(i/3);set(a,c,!!b);set(c,a,!!b)}}
 const fmt=mask=>{const d=mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412,g=i=>((b>>>i)&1)!=0;
  for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
  for(let i=0;i<8;i++)set(size-1-i,8,g(i));for(let i=8;i<15;i++)set(8,size-15+i,g(i));set(8,size-8,true)};
 fmt(0);
 const base=M.map(r=>r.slice());
 for(let i=0,right=size-1;right>=1;right-=2){if(right==6)right=5;for(let v=0;v<size;v++)for(let j=0;j<2;j++){const x=right-j,y=((right+1)&2)==0?size-1-v:v;if(!F[y][x]&&i<all.length*8){base[y][x]=((all[i>>>3]>>>(7-(i&7)))&1)!=0;i++}}}
 const mf=[(x,y)=>(x+y)%2==0,(x,y)=>y%2==0,(x,y)=>x%3==0,(x,y)=>(x+y)%3==0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2==0,(x,y)=>x*y%2+x*y%3==0,(x,y)=>(x*y%2+x*y%3)%2==0,(x,y)=>((x+y)%2+x*y%3)%2==0];
 const penalty=m=>{let p=0;
  for(let t=0;t<2;t++)for(let a=0;a<size;a++){let run=1;for(let b=1;b<size;b++){const c=t?m[b][a]:m[a][b],q=t?m[b-1][a]:m[a][b-1];if(c==q){run++;if(run==5)p+=3;else if(run>5)p++}else run=1}}
  for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++)if(m[y][x]==m[y][x+1]&&m[y][x]==m[y+1][x]&&m[y][x]==m[y+1][x+1])p+=3;
  const pat=[1,0,1,1,1,0,1],has=(g)=>{for(let a=0;a<size;a++)for(let b=0;b<=size-11;b++){for(const s of[0,7]){let ok=true;for(let k=0;k<7&&ok;k++)if((g(a,b+s+k)?1:0)!=pat[k])ok=false;for(let k=0;k<4&&ok;k++)if(g(a,s?b+k:b+7+k))ok=false;if(ok)p+=40}}};
  has((a,b)=>b>=0&&b<size&&m[a][b]);has((a,b)=>b>=0&&b<size&&m[b][a]);
  let dark=0;m.forEach(r=>r.forEach(v=>{if(v)dark++}));p+=Math.floor(Math.abs(dark*20-size*size*10)/(size*size))*10;return p};
 let best=null,bp=1e9,bm=0;
 for(let k=0;k<8;k++){const m=base.map(r=>r.slice());for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!F[y][x]&&mf[k](x,y))m[y][x]=!m[y][x];
  const save=[];fmt(k);for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(F[y][x])m[y][x]=M[y][x];
  const p=penalty(m);if(p<bp){bp=p;best=m;bm=k}}
 return best}
function qrSvg(text,px=8,quiet=4,fg='#000',bg='#fff'){const m=qrMatrix(text),n=m.length,s=(n+quiet*2),d=[];
 m.forEach((r,y)=>r.forEach((v,x)=>{if(v)d.push(`M${x+quiet} ${y+quiet}h1v1h-1z`)}));
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="${s*px}" height="${s*px}" shape-rendering="crispEdges"><rect width="${s}" height="${s}" fill="${bg}"/><path d="${d.join('')}" fill="${fg}"/></svg>`}
if(typeof module!='undefined')module.exports={qrMatrix,qrSvg};
