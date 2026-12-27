import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
S=768
TE=(120,244,255,255); TE2=(48,200,224,255); TE3=(14,110,140,255); GOLD=(255,206,110,255); GOLD2=(196,140,32,255)

def dark_tile(S, c1=(16,44,54), c2=(6,10,22), radius=0.235):
    y=np.linspace(0,1,S)[:,None]; x=np.linspace(0,1,S)[None,:]
    t=(y*0.75+x*0.25)
    arr=np.zeros((S,S,4),dtype=np.uint8)
    for i in range(3): arr[:,:,i]=(c1[i]+(c2[i]-c1[i])*t).astype(np.uint8)
    arr[:,:,3]=255
    img=Image.fromarray(arr,'RGBA')
    m=Image.new('L',(S,S),0); ImageDraw.Draw(m).rounded_rectangle([0,0,S-1,S-1],radius=int(S*radius),fill=255)
    img.putalpha(m); return img

def radial_glow(size, center, r, color, strength=200):
    yy,xx=np.mgrid[0:size,0:size]
    d=np.sqrt((xx-center[0])**2+(yy-center[1])**2)/r
    a=np.clip(1-d,0,1)**2*strength
    arr=np.zeros((size,size,4),dtype=np.uint8)
    arr[:,:,0]=color[0]; arr[:,:,1]=color[1]; arr[:,:,2]=color[2]; arr[:,:,3]=a.astype(np.uint8)
    return Image.fromarray(arr,'RGBA')

def vgrad(size, top, bot):
    arr=np.zeros((size,size,4),dtype=np.uint8)
    for i in range(3): arr[:,:,i]=np.linspace(top[i],bot[i],size)[:,None].astype(np.uint8)
    arr[:,:,3]=255
    return Image.fromarray(arr,'RGBA')

def falcon(fd, cx, cy, k, colors=(TE,TE2,TE3)):
    """صقر هندسي بأجنحة مفرودة، أطراف مدببة — k = مقياس"""
    C1,C2,C3=colors
    # جناح مفرود بطرف مدبب
    L=[(cx-0.038*k,cy-0.034*k),(cx-0.150*k,cy-0.150*k),(cx-0.352*k,cy-0.062*k),
       (cx-0.238*k,cy+0.004*k),(cx-0.150*k,cy+0.038*k),(cx-0.086*k,cy+0.070*k)]
    Lt=[(cx-0.040*k,cy-0.040*k),(cx-0.152*k,cy-0.138*k),(cx-0.330*k,cy-0.058*k),(cx-0.232*k,cy-0.014*k),(cx-0.150*k,cy+0.012*k)]
    R=[(2*cx-p[0],p[1]) for p in L]; Rt=[(2*cx-p[0],p[1]) for p in Lt]
    for poly in (L,R): fd.polygon(poly,fill=C2)
    for poly in (Lt,Rt): fd.polygon(poly,fill=C1)
    # ريش خلفي غامق
    fd.polygon([(cx-0.090*k,cy+0.062*k),(cx-0.210*k,cy+0.010*k),(cx-0.130*k,cy+0.086*k)],fill=C3)
    fd.polygon([(cx+0.090*k,cy+0.062*k),(cx+0.210*k,cy+0.010*k),(cx+0.130*k,cy+0.086*k)],fill=C3)
    # جسم وراس ومنقار
    fd.ellipse([cx-0.042*k,cy-0.058*k,cx+0.042*k,cy+0.092*k],fill=C3)
    fd.ellipse([cx-0.036*k,cy-0.116*k,cx+0.036*k,cy-0.044*k],fill=C1)
    fd.polygon([(cx-0.028*k,cy-0.100*k),(cx-0.088*k,cy-0.076*k),(cx-0.028*k,cy-0.052*k)],fill=C1)

def planet_lines(size, cx, cy, R, tilt=1.0, color=(150,240,255,205), w=None):
    w=w or max(2,int(size*0.010))
    lay=Image.new('RGBA',(size,size),(0,0,0,0)); d=ImageDraw.Draw(lay)
    for k in (0.30,0.62,0.92):
        d.ellipse([cx-R*k,cy-R*tilt,cx+R*k,cy+R*tilt],outline=color,width=w)
    for k in (0.32,0.66):
        d.arc([cx-R,cy-R*tilt*k,cx+R,cy+R*tilt*k],start=0,end=360,fill=color,width=w)
    return lay

def clip_circle(layer, cx, cy, R):
    m=Image.new('L',layer.size,0); ImageDraw.Draw(m).ellipse([cx-R,cy-R,cx+R,cy+R],fill=255)
    layer.putalpha(ImageChops.multiply(layer.getchannel('A'),m)); return layer

# 1 — falcon in front of a planet arc
def v1():
    img=dark_tile(S); cx,cy=S*0.5,S*0.5
    img=Image.alpha_composite(img, radial_glow(S,(cx,cy),S*0.55,(40,200,225),80))
    R=S*0.315
    ring=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(ring)
    d.ellipse([cx-R,cy-R*0.94,cx+R,cy+R*0.94],outline=(120,235,255,190),width=int(S*0.016))
    d.ellipse([cx-R*0.70,cy-R*0.66,cx+R*0.70,cy+R*0.66],outline=(120,235,255,110),width=int(S*0.010))
    ring=ring.filter(ImageFilter.GaussianBlur(S*0.002))
    img=Image.alpha_composite(img,ring)
    # gold arc accent
    g=Image.new('RGBA',(S,S),(0,0,0,0)); gd=ImageDraw.Draw(g)
    gd.arc([cx-R*1.02,cy-R*0.96,cx+R*1.02,cy+R*0.96],start=196,end=300,fill=GOLD,width=int(S*0.014))
    img=Image.alpha_composite(img,g.filter(ImageFilter.GaussianBlur(S*0.0015)))
    f=Image.new('RGBA',(S,S),(0,0,0,0)); fd=ImageDraw.Draw(f)
    falcon(fd,cx,cy+S*0.035,S*0.92)
    img=Image.alpha_composite(img,f.filter(ImageFilter.GaussianBlur(S*0.001)))
    return img

# 2 — globe with falcon wrapping it
def v2():
    img=dark_tile(S); cx,cy=S*0.5,S*0.5; R=S*0.30
    img=Image.alpha_composite(img, radial_glow(S,(cx,cy),R*2.0,(60,220,240),95))
    yy,xx=np.mgrid[0:S,0:S]
    d=np.sqrt((xx-cx)**2+(yy-cy)**2)/R
    inside=(d<=1)
    hi=np.sqrt((xx-(cx-R*0.35))**2+(yy-(cy-R*0.4))**2)/(R*1.7)
    t=np.clip(hi,0,1)
    arr=np.zeros((S,S,4),dtype=np.uint8)
    bt=np.array([30,170,200]); bb=np.array([7,36,62])
    for i in range(3): arr[:,:,i]=(bt[i]+(bb[i]-bt[i])*t).astype(np.uint8)
    arr[:,:,3]=(inside*255).astype(np.uint8)
    img=Image.alpha_composite(img,Image.fromarray(arr,'RGBA'))
    img=Image.alpha_composite(img, clip_circle(planet_lines(S,cx,cy,R),cx,cy,R))
    rim=Image.new('RGBA',(S,S),(0,0,0,0)); rd=ImageDraw.Draw(rim)
    rd.arc([cx-R,cy-R,cx+R,cy+R],start=200,end=345,fill=(200,250,255,240),width=int(S*0.015))
    img=Image.alpha_composite(img, clip_circle(rim.filter(ImageFilter.GaussianBlur(S*0.005)),cx,cy,R))
    # falcon over the globe, white-cyan
    f=Image.new('RGBA',(S,S),(0,0,0,0)); fd=ImageDraw.Draw(f)
    falcon(fd,cx,cy+S*0.01,S*0.80,colors=((240,255,255,255),(150,240,255,245),(30,120,150,255)))
    img=Image.alpha_composite(img,f)
    # gold spark at the wing tip
    img=Image.alpha_composite(img, radial_glow(S,(cx-S*0.235,cy-S*0.05),S*0.045,(255,210,120),210))
    return img

# 3 — geometric falcon head inside planet ring, gold accent
def v3():
    img=dark_tile(S); cx,cy=S*0.5,S*0.5; R=S*0.285
    img=Image.alpha_composite(img, radial_glow(S,(cx,cy),S*0.5,(255,200,110),70))
    circ=Image.new('RGBA',(S,S),(0,0,0,0)); cd=ImageDraw.Draw(circ)
    cd.ellipse([cx-R,cy-R,cx+R,cy+R],fill=(12,32,46,255),outline=(120,235,255,200),width=int(S*0.014))
    img=Image.alpha_composite(img,circ)
    img=Image.alpha_composite(img, clip_circle(planet_lines(S,cx,cy,R*0.98,color=(120,230,250,80)),cx,cy,R))
    # falcon head profile: rounded skull + hooked gold beak
    h=Image.new('RGBA',(S,S),(0,0,0,0)); hd=ImageDraw.Draw(h)
    k=S*1.0
    hd.ellipse([cx-0.120*k,cy-0.135*k,cx+0.115*k,cy+0.100*k],fill=(170,248,255,255))
    hd.polygon([(cx-0.055*k,cy+0.060*k),(cx+0.090*k,cy+0.075*k),(cx+0.020*k,cy+0.150*k),(cx-0.085*k,cy+0.115*k)],fill=(150,240,255,255))
    # hooked beak in gold
    hd.polygon([(cx+0.075*k,cy-0.075*k),(cx+0.205*k,cy-0.020*k),(cx+0.150*k,cy+0.045*k),(cx+0.088*k,cy+0.005*k)],fill=GOLD)
    # eye mask
    hd.ellipse([cx-0.055*k,cy-0.085*k,cx+0.020*k,cy-0.020*k],fill=(10,30,44,255))
    hd.ellipse([cx-0.038*k,cy-0.072*k,cx-0.004*k,cy-0.038*k],fill=(190,255,255,255))
    # teal cheek stripe
    hd.polygon([(cx-0.100*k,cy+0.010*k),(cx-0.020*k,cy+0.030*k),(cx-0.075*k,cy+0.085*k)],fill=(30,160,190,255))
    img=Image.alpha_composite(img,h.filter(ImageFilter.GaussianBlur(S*0.0012)))
    img=Image.alpha_composite(img, radial_glow(S,(cx-S*0.115,cy-S*0.10),S*0.06,(255,255,255),120))
    return img

# 4 — falcon rising out of the planet with light lines
def v4():
    img=dark_tile(S); cx=S*0.5; cy=S*0.56
    img=Image.alpha_composite(img, radial_glow(S,(cx,S*0.42),S*0.6,(60,220,240),80))
    # planet (bottom arc)
    R=S*0.34
    yy,xx=np.mgrid[0:S,0:S]
    d=np.sqrt((xx-cx)**2+(yy-(cy+R*0.62))**2)/R
    inside=(d<=1)
    arr=np.zeros((S,S,4),dtype=np.uint8)
    arr[:,:,0]=np.where(inside,26,0); arr[:,:,1]=np.where(inside,120,0); arr[:,:,2]=np.where(inside,150,0)
    arr[:,:,3]=(inside*255).astype(np.uint8)
    sph=Image.fromarray(arr,'RGBA')
    img=Image.alpha_composite(img,sph)
    img=Image.alpha_composite(img, clip_circle(planet_lines(S,cx,cy+R*0.62,R,color=(150,240,255,110)),cx,cy+R*0.62,R))
    rim=Image.new('RGBA',(S,S),(0,0,0,0)); rd=ImageDraw.Draw(rim)
    rd.arc([cx-R,cy+R*0.62-R,cx+R,cy+R*0.62+R],start=185,end=355,fill=(190,250,255,235),width=int(S*0.014))
    img=Image.alpha_composite(img, clip_circle(rim.filter(ImageFilter.GaussianBlur(S*0.004)),cx,cy+R*0.62,R))
    # light rays behind falcon
    rays=Image.new('RGBA',(S,S),(0,0,0,0)); rg=ImageDraw.Draw(rays)
    for ang,ln in ((-62,0.30),(-40,0.22),(0,0.16),(40,0.22),(62,0.30)):
        import math
        a=math.radians(ang-90)
        x1=cx+math.cos(a)*S*0.10; y1=cy-S*0.02+math.sin(a)*S*0.10
        x2=cx+math.cos(a)*S*ln; y2=cy-S*0.02+math.sin(a)*S*ln
        rg.line([(x1,y1),(x2,y2)],fill=(120,235,255,120),width=int(S*0.012))
    rays=rays.filter(ImageFilter.GaussianBlur(S*0.012))
    img=Image.alpha_composite(img,rays)
    f=Image.new('RGBA',(S,S),(0,0,0,0)); fd=ImageDraw.Draw(f)
    falcon(fd,cx,cy-S*0.03,S*0.86,colors=((235,255,255,255),(120,240,255,250),(16,120,150,255)))
    img=Image.alpha_composite(img,f)
    img=Image.alpha_composite(img, radial_glow(S,(cx,cy-S*0.16),S*0.10,(255,255,255),110))
    return img

names=[]
for name,fn in (('1-falcon-ring',v1),('2-falcon-globe',v2),('3-falcon-head',v3),('4-falcon-rising',v4)):
    big=fn(); names.append(name)
    big.resize((512,512),Image.LANCZOS).save('/downloads/sakr-fp-%s.png'%name,optimize=True)
    big.resize((64,64),Image.LANCZOS).save('/downloads/sakr-fp-%s-64.png'%name,optimize=True)
    print('done',name,flush=True)

sheet=Image.new('RGB',(4*300+60,430),(238,240,246)); d=ImageDraw.Draw(sheet)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
for i,name in enumerate(names):
    b=Image.open('/downloads/sakr-fp-%s.png'%name).resize((230,230),Image.LANCZOS)
    x=30+i*300
    sheet.paste(b,(x,60),b)
    s64=Image.open('/downloads/sakr-fp-%s-64.png'%name)
    sheet.paste(s64,(x+166,310),s64)
    d.text((x,24),name,font=f,fill=(30,36,52))
sheet.save('/downloads/sakr-falcon-planet.png')
print('sheet ok')
