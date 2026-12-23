import sys
sys.argv=['x']
exec(open('gen.py').read().split("# coin stack left")[0].replace("bg=bg.convert('RGBA')","bg=bg.convert('RGBA')\nBG=bg"))
# transparent canvas
W2,H2=520,360
bg=Image.new('RGBA',(W2,H2),(0,0,0,0))
cr=Image.open('/mnt/project-files/croppy-store/v2/src/celebrate.png').convert('RGBA'); cr=cr.crop(cr.getbbox())
sc=300/cr.height; cr=cr.resize((int(cr.width*sc),300),Image.LANCZOS)
fs=Image.new('RGBA',(W2,H2),(0,0,0,0)); fd=ImageDraw.Draw(fs); fd.ellipse([260-95,322,260+95,348],fill=(0,10,30,140))
bg.alpha_composite(fs.filter(ImageFilter.GaussianBlur(9)))
place(cr,260,182,sh=False)
place(coin(30,1.0),110,110,rot=-18)
place(coin(24,1.0),420,80,rot=22)
place(coin(26,1.0),430,260,rot=-8)
place(coin(20,1.0),90,270,rot=10)
sp=ImageDraw.Draw(bg)
for (x,y,s) in [(150,60,9),(380,150,7),(60,190,6),(470,190,6)]:
    sp.polygon([(x,y-s*2),(x+s*0.5,y-s*0.5),(x+s*2,y),(x+s*0.5,y+s*0.5),(x,y+s*2),(x-s*0.5,y+s*0.5),(x-s*2,y),(x-s*0.5,y-s*0.5)],fill=(255,236,170,230))
bg.save('/mnt/project-files/loyalty/hero-mobile-croppy.webp',quality=88,method=4)
prev=Image.new('RGBA',(W2,H2),(14,36,72,255)); prev.alpha_composite(bg); prev.convert('RGB').save('/tmp/lg/mobprev.jpg')
print('ok')
