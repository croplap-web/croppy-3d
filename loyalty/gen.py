import random, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops
W,H=2400,1200
random.seed(7)
# background gradient navy
bg=Image.new('RGB',(W,H))
px=bg.load()
c1=(14,40,78); c2=(30,74,153)
g=Image.linear_gradient('L').rotate(90).resize((W,H))  # left->right
bg=Image.composite(Image.new('RGB',(W,H),c2),Image.new('RGB',(W,H),c1),g)
# radial vignette darker in center for text contrast
v=Image.radial_gradient('L').resize((W,H))
dark=Image.new('RGB',(W,H),(10,30,62))
bg=Image.composite(bg,dark,v.point(lambda p: int(min(255,p*1.4))))
# bean pattern (outline beans), light blue low alpha
pat=Image.new('L',(W,H),0); d=ImageDraw.Draw(pat)
def bean(x,y,s,a):
    b=Image.new('L',(int(s*1.6)+8,int(s*1.6)+8),0); bd=ImageDraw.Draw(b)
    cx,cy=b.width/2,b.height/2
    bd.ellipse([cx-s*0.45,cy-s*0.7,cx+s*0.45,cy+s*0.7],outline=255,width=max(3,int(s*0.07)))
    pts=[(cx+math.sin(t/20*math.pi)*s*0.14, cy-s*0.6+t/20*s*1.2) for t in range(21)]
    bd.line(pts,fill=255,width=max(3,int(s*0.06)))
    b=b.rotate(a,expand=True,resample=Image.BICUBIC)
    pat.paste(255,(int(x-b.width/2),int(y-b.height/2)),b)
for gy in range(-60,H+120,150):
    for gx in range(-60,W+120,150):
        x=gx+(75 if (gy//150)%2 else 0)+random.uniform(-25,25); y=gy+random.uniform(-25,25)
        bean(x,y,random.uniform(46,64),random.uniform(0,360))
# fade pattern in center (text area) 
mask=Image.new('L',(W,H),0); md=ImageDraw.Draw(mask)
md.rounded_rectangle([620,250,1780,950],radius=300,fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(160))
patA=ImageChops.multiply(pat, mask.point(lambda p:255-int(p*0.85)))
patA=patA.point(lambda p:int(p*0.13))
bg=Image.composite(Image.new('RGB',(W,H),(150,205,240)),bg,patA)
bg=bg.convert('RGBA')
# glow behind croppy (right) and coins (left)
def glow(cx,cy,r,col,a):
    gl=Image.new('RGBA',(W,H),(0,0,0,0)); gd=ImageDraw.Draw(gl)
    gd.ellipse([cx-r,cy-r,cx+r,cy+r],fill=col+(a,))
    return gl.filter(ImageFilter.GaussianBlur(r*0.45))
bg=Image.alpha_composite(bg,glow(2090,605,300,(120,195,240),120))
bg=Image.alpha_composite(bg,glow(310,620,260,(120,195,240),90))
# emblem
ic=Image.open('/mnt/project-files/brand-assets/logo/صوره الشعار .png').convert('RGBA')
ic=ic.crop(ic.getbbox())
icA=ic.getchannel('A')
# if icon has opaque bg, derive mask from darkness
if icA.getextrema()==(255,255):
    l=ic.convert('L'); icA=l.point(lambda p:255 if p<150 else 0)
def coin(r, tilt=1.0, face=(232,190,98), rim=(180,135,55)):
    s=int(r*2)+20
    c=Image.new('RGBA',(s,s),(0,0,0,0)); cd=ImageDraw.Draw(c)
    o=10
    # edge thickness
    cd.ellipse([o,o+r*0.16,o+2*r,o+2*r+r*0.16- r*0.0],fill=rim+(255,))
    cd.ellipse([o,o,o+2*r,o+2*r],fill=face+(255,))
    cd.ellipse([o+r*0.12,o+r*0.12,o+2*r-r*0.12,o+2*r-r*0.12],outline=rim+(255,),width=max(3,int(r*0.05)))
    # emblem
    e=icA.resize((int(r*1.0),int(r*1.0*icA.height/icA.width)),Image.LANCZOS)
    col=Image.new('RGBA',e.size,(150,105,35,255))
    c.paste(col,(int(o+r-e.width/2),int(o+r-e.height/2)),e)
    # highlight
    hl=Image.new('L',(s,s),0); hd=ImageDraw.Draw(hl)
    hd.ellipse([o+r*0.25,o+r*0.15,o+r*1.1,o+r*0.7],fill=90)
    hl=hl.filter(ImageFilter.GaussianBlur(r*0.12))
    c=Image.composite(Image.new('RGBA',(s,s),(255,250,230,255)),c,ImageChops.multiply(hl,c.getchannel('A')))
    c=c.resize((s,int(s*tilt)),Image.LANCZOS)
    return c
def shadow(im,off=(10,18),blur=16,a=110):
    sh=Image.new('RGBA',im.size,(0,0,0,0)); sh.putalpha(im.getchannel('A').point(lambda p:p*a//255))
    pad=blur*3; big=Image.new('RGBA',(im.width+2*pad,im.height+2*pad),(0,0,0,0)); big.paste(sh,(pad,pad))
    return big.filter(ImageFilter.GaussianBlur(blur)),pad
def place(im,x,y,rot=0,sh=True):
    global bg
    if rot: im=im.rotate(rot,expand=True,resample=Image.BICUBIC)
    if sh:
        s,pad=shadow(im); bg.alpha_composite(s,(int(x-im.width/2-pad+10),int(y-im.height/2-pad+18)))
    bg.alpha_composite(im,(int(x-im.width/2),int(y-im.height/2)))
# coin stack left
for i in range(6):
    place(coin(90,0.42),300,760-i*28,sh=(i==0))
for i in range(4):
    place(coin(72,0.42),420,775-i*28,sh=(i==0))
place(coin(92,1.0),280,500,rot=-12)
place(coin(52,1.0),430,560,rot=18)
place(coin(36,1.0),160,400,rot=8)
# croppy celebrate right
cr=Image.open('/mnt/project-files/croppy-store/v2/src/celebrate.png').convert('RGBA')
cr=cr.crop(cr.getbbox())
sc=470/cr.height; cr=cr.resize((int(cr.width*sc),470),Image.LANCZOS)
# floor shadow
fs=Image.new('RGBA',(W,H),(0,0,0,0)); fd=ImageDraw.Draw(fs); fd.ellipse([2090-140,830,2090+140,870],fill=(0,10,30,120))
bg.alpha_composite(fs.filter(ImageFilter.GaussianBlur(14)))
place(cr,2090,605,sh=False)
# floating coins around croppy
place(coin(42,1.0),1950,420,rot=-20)
place(coin(32,1.0),2290,390,rot=25)
place(coin(36,1.0),2310,760,rot=-8)
# sparkles
sp=ImageDraw.Draw(bg)
for (x,y,s) in [(2000,350,14),(2200,350,11),(1960,760,10),(400,400,12),(480,680,9),(2350,560,10)]:
    sp.polygon([(x,y-s*2),(x+s*0.5,y-s*0.5),(x+s*2,y),(x+s*0.5,y+s*0.5),(x,y+s*2),(x-s*0.5,y+s*0.5),(x-s*2,y),(x-s*0.5,y-s*0.5)],fill=(255,236,170,230))
out=bg.convert('RGB')
out.save('/mnt/project-files/loyalty/hero-new.jpg',quality=86,optimize=False,progressive=True)
# previews: desktop crop (cover to 1260x319) and mobile (355x319)
def cover(im,w,h):
    s=max(w/im.width,h/im.height); r=im.resize((int(im.width*s+0.5),int(im.height*s+0.5)),Image.LANCZOS)
    x=(r.width-w)//2; y=(r.height-h)//2; return r.crop((x,y,x+w,y+h))
cover(out,1260,319).save('/tmp/lg/desk.jpg'); cover(out,355,319).save('/tmp/lg/mob.jpg')
print('ok')
