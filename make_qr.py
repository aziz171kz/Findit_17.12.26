#!/usr/bin/env python3
"""Генератор QR-кода для Findit без внешних библиотек (кроме Pillow для PNG/плаката).
Использование: python3 make_qr.py https://ваш-сайт.kz  [папка_вывода]
Создаёт qr.png, qr.svg и плакат poster.png / poster.pdf (A4). Ссылка до ~100 символов."""
import sys, os, math
EXP=[0]*512; LOG=[0]*256; x=1
for i in range(255):
    EXP[i]=x; LOG[x]=i; x<<=1
    if x&256: x^=0x11d
for i in range(255,512): EXP[i]=EXP[i-255]
mul=lambda a,b: 0 if not a or not b else EXP[LOG[a]+LOG[b]]
def rs(data,n):
    g=[1]
    for i in range(n):
        ng=[0]*(len(g)+1)
        for j,c in enumerate(g): ng[j]^=c; ng[j+1]^=mul(c,EXP[i])
        g=ng
    r=[0]*n
    for d in data:
        f=d^r[0]; r=r[1:]+[0]
        if f:
            for i in range(n): r[i]^=mul(g[i+1],f)
    return r
V={1:(16,10,1),2:(28,16,1),3:(44,26,1),4:(64,18,2),5:(86,24,2),6:(108,16,4)}  # уровень M: данные, EC на блок, блоков
AL={2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34]}
MASKS=[lambda r,c:(r+c)%2==0,lambda r,c:r%2==0,lambda r,c:c%3==0,lambda r,c:(r+c)%3==0,
 lambda r,c:(r//2+c//3)%2==0,lambda r,c:(r*c)%2+(r*c)%3==0,lambda r,c:((r*c)%2+(r*c)%3)%2==0,lambda r,c:((r+c)%2+(r*c)%3)%2==0]
def codewords(data):
    for v,(dc,ec,nb) in V.items():
        if 12+8*len(data)<=dc*8: break
    else: raise SystemExit('Ссылка слишком длинная (максимум ~104 символа)')
    bits=[int(b) for b in '0100'+format(len(data),'08b')+''.join(format(b,'08b') for b in data)]
    bits+=[0]*min(4,dc*8-len(bits)); bits+=[0]*(-len(bits)%8)
    cw=[int(''.join(map(str,bits[i:i+8])),2) for i in range(0,len(bits),8)]
    while len(cw)<dc: cw+=[0xEC,0x11]
    cw=cw[:dc]; k=dc//nb
    blocks=[cw[i*k:(i+1)*k] for i in range(nb)]; ecs=[rs(b,ec) for b in blocks]
    out=[b[i] for i in range(k) for b in blocks]+[e[i] for i in range(ec) for e in ecs]
    return v,[int(b) for w in out for b in format(w,'08b')]+[0]*(7 if v>1 else 0)
def build(v,bits,mask):
    n=17+4*v; m=[[0]*n for _ in range(n)]; fn=[[False]*n for _ in range(n)]
    def put(r,c,val,f=True): m[r][c]=1 if val else 0; fn[r][c]=f
    def finder(r0,c0):
        for dr in range(-1,8):
            for dc in range(-1,8):
                r,c=r0+dr,c0+dc
                if 0<=r<n and 0<=c<n: put(r,c,0<=dr<=6 and 0<=dc<=6 and (dr in(0,6) or dc in(0,6) or (2<=dr<=4 and 2<=dc<=4)))
    finder(0,0);finder(0,n-7);finder(n-7,0)
    p=AL.get(v,[])
    for r in p:
        for c in p:
            if not fn[r][c]:
                for dr in range(-2,3):
                    for dc in range(-2,3): put(r+dr,c+dc,max(abs(dr),abs(dc))!=1)
    for i in range(8,n-8): put(6,i,i%2==0); put(i,6,i%2==0)
    for i in range(9): fn[8][i]=fn[i][8]=True
    for i in range(8): fn[8][n-1-i]=fn[n-1-i][8]=True
    put(n-8,8,1)
    idx=0;c=n-1;up=True
    while c>0:
        if c==6:c-=1
        for i in range(n):
            r=n-1-i if up else i
            for cc in(c,c-1):
                if not fn[r][cc]:
                    b=bits[idx] if idx<len(bits) else 0; idx+=1
                    m[r][cc]=b^(1 if MASKS[mask](r,cc) else 0)
        up=not up;c-=2
    d=mask;rem=d<<10
    for i in range(14,9,-1):
        if rem>>i&1: rem^=0x537<<(i-10)
    f=((d<<10)|rem)^0x5412; bit=lambda i:f>>i&1
    for i in range(6): m[i][8]=bit(i)
    m[7][8]=bit(6);m[8][8]=bit(7);m[8][7]=bit(8)
    for i in range(9,15): m[8][14-i]=bit(i)
    for i in range(8): m[8][n-1-i]=bit(i)
    for i in range(8,15): m[n-15+i][8]=bit(i)
    return m
def penalty(m):
    n=len(m);s=0
    for g in (m,[list(r) for r in zip(*m)]):
        for row in g:
            run=1
            for i in range(1,n):
                if row[i]==row[i-1]: run+=1
                else:
                    if run>=5:s+=run-2
                    run=1
            if run>=5:s+=run-2
            st=''.join(map(str,row))
            s+=40*(st.count('10111010000')+st.count('00001011101'))
    for r in range(n-1):
        for c in range(n-1):
            if m[r][c]==m[r][c+1]==m[r+1][c]==m[r+1][c+1]:s+=3
    dark=sum(map(sum,m));s+=(math.ceil(abs(dark*20-n*n*10)/(n*n))-1)*10
    return s
def make(url):
    v,bits=codewords(url.encode())
    return min((build(v,bits,k) for k in range(8)),key=penalty)
def save(m,out,url):
    from PIL import Image,ImageDraw,ImageFont
    n=len(m);q=4;S=24;N=(n+2*q)*S
    img=Image.new('RGB',(N,N),'white');d=ImageDraw.Draw(img)
    for r in range(n):
        for c in range(n):
            if m[r][c]: d.rectangle([(c+q)*S,(r+q)*S,(c+q+1)*S-1,(r+q+1)*S-1],fill='black')
    img.save(os.path.join(out,'qr.png'))
    path=''.join(f'M{c+q},{r+q}h1v1h-1z' for r in range(n) for c in range(n) if m[r][c])
    open(os.path.join(out,'qr.svg'),'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n+2*q} {n+2*q}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="{path}"/></svg>')
    W,Hh=2480,3508;P=Image.new('RGB',(W,Hh),'white');dd=ImageDraw.Draw(P)
    fd='/usr/share/fonts/truetype/dejavu/';F=lambda s,b=False:ImageFont.truetype(fd+('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf'),s)
    dd.rectangle([0,0,W,380],fill='#1b4f9c')
    dd.text((W//2,190),'Findit',font=F(200,True),fill='white',anchor='mm')
    sz=1500;P.paste(img.resize((sz,sz),Image.NEAREST),((W-sz)//2,520))
    y=2150
    for t,b in (('Бюро находок школы · Мектептің жоғалған заттар бюросы',True),('School lost & found · Okul kayıp eşya bürosu',True)):
        dd.text((W//2,y),t,font=F(62,b),fill='#14213d',anchor='mm');y+=110
    y+=60
    for t in ('Сканируйте QR-код · QR-кодты сканерлеңіз','Scan the QR code · QR kodu tarayın'):
        dd.text((W//2,y),t,font=F(70,True),fill='#f5a623' if False else '#1b4f9c',anchor='mm');y+=120
    dd.text((W//2,3250),url,font=F(54),fill='#5b6b85',anchor='mm')
    P.save(os.path.join(out,'poster.png'));P.save(os.path.join(out,'poster.pdf'),resolution=300)
if __name__=='__main__':
    url=sys.argv[1] if len(sys.argv)>1 else 'https://claude.ai/artifact/BFaBUVhgq4ZYnNMS2m4BTp'
    out=sys.argv[2] if len(sys.argv)>2 else '.'
    os.makedirs(out,exist_ok=True);save(make(url),out,url);print('OK',url,'->',out)
