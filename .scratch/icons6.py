import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageOps
S=1024

# --- falcon mask from the public-domain silhouette (Wikimedia: PeregrineFalconSilhouettes.svg, PD)
src=Image.open('/tmp/falcon.png').convert('RGBA')
w,h=src.size
left=src.crop((0,0,int(w*0.52),h))
MASK=left.convert('L').point(lambda v:255 if v<100 else 0)
bb=MASK.getbbox(); MASK=MASK.crop(bb)
# normalize into a square canvas
def fit(mask, box):
    mw,mh=mask.size; r=min(box/mw, box/mh)
    m2=mask.resize((int(mw*r),int(mh*r)), Image.LANCZOS)
    c=Image.new('L',(S,S),0); c.paste(m2, ((S-m2.width)//2,(S-m2.height)//2)); return c

def tile(c1=(27,20,64), c2=(8,6,20), radius=0.235):
    y=np.linspace(0,1,S)[:,None]; x=np.linspace(0,1,S)[None,:]
    t=np.clip(y*0.7+x*0.3,0,1)
    arr=np.zeros((S,S,4),dtype=np.uint8)
    for i in range(3): arr[:,:,i]=(c1[i]+(c2[i]-c1[i])*t).astype(np.uint8)
    arr[:,:,3]=255
    img=Image.fromarray(arr,'RGBA')
    mk=Image.new('L',(S,S),0); ImageDraw.Draw(mk).rounded_rectangle([0,0,S-1,S-1],radius=int(S*radius),fill=255)
    img.putalpha(mk); return img

def glow(size, center, r, color, strength=200):
    yy,xx=np.mgrid[0:size,0:size]
    d=np.sqrt((xx-center[0])**2+(yy-center[1])**2)/r
    a=np.clip(1-d,0,1)**2*strength
    arr=np.zeros((size,size,4),dtype=np.uint8)
    arr[:,:,0]=color[0]; arr[:,:,1]=color[1]; arr[:,:,2]=color[2]; arr[:,:,3]=a.astype(np.uint8)
    return Image.fromarray(arr,'RGBA')

def vgrad(top,bot):
    arr=np.zeros((S,S,4),dtype=np.uint8)
    for i in range(3): arr[:,:,i]=np.linspace(top[i],bot[i],S)[:,None].astype(np.uint8)
    arr[:,:,3]=255
    return Image.fromarray(arr,'RGBA')

def style(mask, top, bot, bevel=True, rim=(255,255,255,220)):
    body=Image.new('RGBA',(S,S),(0,0,0,0)); body.paste(vgrad(top,bot),(0,0),mask)
    if bevel:
        # 3D bevel via shifted difference
        inner=ImageChops.subtract(mask, ImageOps.invert(mask.filter(ImageFilter.MinFilter(9))))
        hi=ImageChops.subtract(mask, ImageChops.offset(mask, 4, 5)).filter(ImageFilter.GaussianBlur(3))
        lo=ImageChops.subtract(mask, ImageChops.offset(mask, -4, -5)).filter(ImageFilter.GaussianBlur(3))
        hL=Image.new('RGBA',(S,S),(255,255,255,255)); hL.putalpha(hi.point(lambda v:int(v*0.55)))
        lL=Image.new('RGBA',(S,S),(0,0,0,255)); lL.putalpha(lo.point(lambda v:int(v*0.45)))
        body=Image.alpha_composite(body,hL); body=Image.alpha_composite(body,lL)
    return body

def planet(S2, cx, cy, R, c_top=(40,190,215), c_bot=(9,30,58)):
    yy,xx=np.mgrid[0:S,0:S]
    d=np.sqrt((xx-cx)**2+(yy-cy)**2)/R
    inside=(d<=1)
    hi=np.sqrt((xx-(cx-R*0.35))**2+(yy-(cy-R*0.4))**2)/(R*1.7)
    t=np.clip(hi,0,1)
    arr=np.zeros((S,S,4),dtype=np.uint8)
    for i in range(3): arr[:,:,i]=(c_top[i]+(c_bot[i]-c_top[i])*t).astype(np.uint8)
    arr[:,:,3]=(inside*255).astype(np.uint8)
    return Image.fromarray(arr,'RGBA')

def meridians(cx,cy,R,color=(150,240,255,190),w=None):
    w=w or int(S*0.009)
    lay=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(lay)
    for k in (0.32,0.66,0.95): d.ellipse([cx-R*k,cy-R,cx+R*k,cy+R],outline=color,width=w)
    for k in (0.34,0.68): d.arc([cx-R,cy-R*k,cx+R,cy+R*k],start=0,end=360,fill=color,width=w)
    d.ellipse([cx-R,cy-R,cx+R,cy+R],outline=color,width=int(w*1.2))
    mk=Image.new('L',(S,S),0); ImageDraw.Draw(mk).ellipse([cx-R,cy-R,cx+R,cy+R],fill=255)
    lay.putalpha(ImageChops.multiply(lay.getchannel('A'),mk)); return lay

GOLD_T=(255,236,168); GOLD_B=(190,132,28)
TEAL_T=(214,252,255); TEAL_B=(16,150,180)

def compose(bird_mask, tileimg, glowlayer=None, planetlayer=None, planets_above=False, ring=None, shadow=True):
    img=tileimg.copy()
    if glowlayer is not None: img=Image.alpha_composite(img,glowlayer)
    if planetlayer is not None and not planets_above: img=Image.alpha_composite(img,planetlayer)
    if shadow:
        sh=bird_mask.filter(ImageFilter.GaussianBlur(S*0.018)).point(lambda v:int(v*0.55))
        sl=Image.new('RGBA',(S,S),(0,0,0,255)); sl.putalpha(sh)
        img=Image.alpha_composite(img,sl)
    return img

def bird_style(mask, top, bot):
    return style(mask, top, bot)

# --- variants
def a():  # falcon gold on indigo + planet arc behind
    BIRD=fit(MASK, int(S*0.66)); BIRD=ImageChops.offset(BIRD, 0, int(S*0.03))
    img=tile()
    img=Image.alpha_composite(img, glow((S),(S*0.5,S*0.46),S*0.55,(120,90,255),90))
    # planet ring behind
    ring=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(ring)
    d.ellipse([S*0.16,S*0.20,S*0.84,S*0.80],outline=(120,235,255,120),width=int(S*0.012))
    img=Image.alpha_composite(img,ring.filter(ImageFilter.GaussianBlur(S*0.002)))
    img=compose(BIRD,img)
    img=Image.alpha_composite(img, bird_style(BIRD,GOLD_T,GOLD_B))
    return img

def b():  # falcon teal-white over a dark planet sphere
    BIRD=fit(MASK, int(S*0.62)); BIRD=ImageChops.offset(BIRD,0,int(S*0.02))
    img=tile()
    img=Image.alpha_composite(img, planet(S,S*0.5,S*0.52,S*0.36))
    img=Image.alpha_composite(img, meridians(S*0.5,S*0.52,S*0.36,(150,240,255,110)))
    img=compose(BIRD,img)
    img=Image.alpha_composite(img, bird_style(BIRD,TEAL_T,TEAL_B))
    return img

def c():  # falcon cut out of a gold disc (negative space) on indigo
    img=tile((30,22,70),(9,7,22))
    img=Image.alpha_composite(img, glow((S),(S*0.5,S*0.5),S*0.55,(255,200,90),80))
    disc=Image.new('L',(S,S),0); ImageDraw.Draw(disc).ellipse([S*0.14,S*0.14,S*0.86,S*0.86],fill=255)
    gold=Image.new('RGBA',(S,S),(0,0,0,0)); gold.paste(vgrad(GOLD_T,GOLD_B),(0,0),disc)
    BIRD=fit(MASK, int(S*0.50))
    cut=ImageChops.subtract(disc, BIRD)
    out=Image.new('RGBA',(S,S),(0,0,0,0)); out.paste(vgrad(GOLD_T,GOLD_B),(0,0),cut)
    sh=cut.filter(ImageFilter.GaussianBlur(S*0.015)).point(lambda v:int(v*0.5))
    sl=Image.new('RGBA',(S,S),(0,0,0,255)); sl.putalpha(sh)
    img=Image.alpha_composite(img,sl)
    img=Image.alpha_composite(img,out)
    return img

def d():  # falcon with orbital ring crossing it
    BIRD=fit(MASK, int(S*0.60)); BIRD=ImageChops.offset(BIRD,0,int(S*0.02))
    img=tile((24,18,62),(8,6,20))
    img=Image.alpha_composite(img, glow((S),(S*0.5,S*0.5),S*0.6,(80,200,240),85))
    img=compose(BIRD,img)
    img=Image.alpha_composite(img, bird_style(BIRD,(226,255,255),(14,120,150)))
    # ring over the bird
    ring=Image.new('RGBA',(S,S),(0,0,0,0)); d2=ImageDraw.Draw(ring)
    d2.ellipse([S*0.06,S*0.30,S*0.94,S*0.70],outline=(255,214,120,235),width=int(S*0.014))
    ring=ring.filter(ImageFilter.GaussianBlur(S*0.0018))
    img=Image.alpha_composite(img,ring)
    return img

def e():  # gold falcon on deep indigo nebula, strong rim light
    BIRD=fit(MASK, int(S*0.64)); BIRD=ImageChops.offset(BIRD,0,int(S*0.01))
    img=tile((36,22,78),(6,4,16))
    img=Image.alpha_composite(img, glow((S),(S*0.30,S*0.24),S*0.55,(140,90,255),110))
    img=Image.alpha_composite(img, glow((S),(S*0.74,S*0.78),S*0.5,(20,170,200),90))
    img=compose(BIRD,img)
    body=bird_style(BIRD,GOLD_T,GOLD_B)
    img=Image.alpha_composite(img,body)
    rim=ImageChops.subtract(BIRD, ImageChops.offset(BIRD,3,3)).filter(ImageFilter.GaussianBlur(2))
    rl=Image.new('RGBA',(S,S),(255,255,255,255)); rl.putalpha(rim.point(lambda v:int(v*0.6)))
    img=Image.alpha_composite(img,rl)
    return img

def f():  # falcon in gold + teal planet behind, cinematic rim
    BIRD=fit(MASK, int(S*0.58)); BIRD=ImageChops.offset(BIRD,0,int(S*0.03))
    img=tile((22,16,58),(7,5,18))
    img=Image.alpha_composite(img, planet(S,S*0.62,S*0.62,S*0.40,(30,150,180),(7,22,44)))
    img=Image.alpha_composite(img, meridians(S*0.62,S*0.62,S*0.40,(140,235,255,80)))
    img=compose(BIRD,img)
    img=Image.alpha_composite(img, bird_style(BIRD,(255,244,196),(178,120,20)))
    rim=ImageChops.subtract(BIRD, ImageChops.offset(BIRD,3,3)).filter(ImageFilter.GaussianBlur(2))
    rl=Image.new('RGBA',(S,S),(255,255,255,255)); rl.putalpha(rim.point(lambda v:int(v*0.5)))
    img=Image.alpha_composite(img,rl)
    return img

names=[]
for name,fn in (('a',a),('b',b),('c',c),('d',d),('e',e),('f',f)):
    big=fn(); names.append(name)
    big.resize((512,512),Image.LANCZOS).save('/downloads/sakr-icon-%s.png'%name,optimize=True)
    big.resize((64,64),Image.LANCZOS).save('/downloads/sakr-icon-%s-64.png'%name,optimize=True)
    print('done',name,flush=True)

# preview sheet 3x2
sheet=Image.new('RGB',(3*300+60,2*300+40),(240,241,246)); d=ImageDraw.Draw(sheet)
fnt=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18)
for i,name in enumerate(names):
    b=Image.open('/downloads/sakr-icon-%s.png'%name).resize((210,210),Image.LANCZOS)
    x=30+(i%3)*300; y=20+(i//3)*300
    sheet.paste(b,(x,y),b)
    s64=Image.open('/downloads/sakr-icon-%s-64.png'%name)
    sheet.paste(s64,(x+140,y+215),s64)
    d.text((x,y+215),name,font=fnt,fill=(30,36,52))
sheet.save('/downloads/sakr-icons-6.png')
print('sheet ok')
