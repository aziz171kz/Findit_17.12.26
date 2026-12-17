# Печатный плакат с QR-кодом: сначала node tools/make-qr.js https://ваш-сайт.kz findit-qr, затем python3 tools/make-poster.py findit-qr.png poster.png
import sys
from PIL import Image,ImageDraw,ImageFont
src,out=(sys.argv+['findit-qr.png','poster.png'][len(sys.argv)-1:])[1:3] if len(sys.argv)<3 else sys.argv[1:3]
W,H=1240,1754;im=Image.new('RGB',(W,H),'white');d=ImageDraw.Draw(im)
F='/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
f=lambda n,b=False:ImageFont.truetype(F%('-Bold' if b else ''),n)
d.rectangle([0,0,W,230],fill='#1b4f9c');d.text((W//2,115),'Findit',font=f(120,True),fill='white',anchor='mm')
d.text((W//2,330),'Бюро находок школы',font=f(64,True),fill='#14213d',anchor='mm')
q=Image.open(src).convert('RGB').resize((820,820),Image.NEAREST);im.paste(q,((W-820)//2,420))
y=1330
for t,s,c in[('Потеряли или нашли вещь? Наведите камеру на QR-код',40,'#14213d'),('Затыңызды жоғалттыңыз ба? Камераны QR-кодқа бағыттаңыз',34,'#5b6b85'),('Lost or found something? Scan the QR code',34,'#5b6b85'),('Eşyanızı mı kaybettiniz? QR kodu tarayın',34,'#5b6b85')]:
    d.text((W//2,y),t,font=f(s),fill=c,anchor='mm');y+=82
im.save(out);print('Готово:',out)
