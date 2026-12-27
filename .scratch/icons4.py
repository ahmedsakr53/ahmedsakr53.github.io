import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
S=768

def dark_tile(S, c1=(16,44,54), c2=(6,10,22), radius=0.235):
    y=np.linspace(0,1,S)[:,None]; x=np.linspace(0,1,S)[None,:]
    t=(y*0.75+x*0.25)
    arr=np.zeros((S,S,4),dtype=np.uint8)
    for i in range(3):
        arr[:,:,i]=(c1[i]+(c2[i]-c1[i])*t).astype(np.uint8)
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

def add(img, layer): return Image.alpha_composite(img, layer)

def vgrad(size, top, bot):
    arr=np.zeros((size,size,4),dtype=np.uint8)
    for i in range(3):
        arr[:,:,i]=np.linspace(top[i],bot[i],size)[:,None].astype(np.uint8)
    arr[:,:,3]=255
    return Image.fromarray(arr,'RGBA')

def glyph(size, ch='S', ratio=0.78):
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(size*ratio))
    m=Image.new('L',(size,size),0); d=ImageDraw.Draw(m)
    bb=d.textbbox((0,0),ch,font=f)
    d.text(((size-(bb[2]-bb[0]))/2-bb[0],(size-(bb[3]-bb[1]))/2-bb[1]),ch,font=f,fill=255)
    return m

def globe():
    img=dark_tile(S)
    cx,cy=S*0.5,S*0.5; R=S*0.30
    img=add(img, radial_glow(S,(cx,cy),R*2.1,(60,220,240),90))
    yy,xx=np.mgrid[0:S,0:S]
    d=np.sqrt((xx-cx)**2+(yy-cy)**2)/R
    inside=(d<=1)
    hi=np.sqrt((xx-(cx-R*0.35))**2+(yy-(cy-R*0.4))**2)/(R*1.6)
    t=np.clip(hi,0,1)
    arr=np.zeros((S,S,4),dtype=np.uint8)
    bt=np.array([38,196,222]); bb=np.array([8,42,70])
    for i in range(3): arr[:,:,i]=(bt[i]+(bb[i]-bt[i])*t).astype(np.uint8)
    arr[:,:,3]=(inside*255).astype(np.uint8)
    sphere=Image.fromarray(arr,'RGBA')
    lines=Image.new('RGBA',(S,S),(0,0,0,0)); ld=ImageDraw.Draw(lines)
    w=max(2,int(S*0.011))
    for k in (0.28,0.6,0.9): ld.ellipse([cx-R*k,cy-R,cx+R*k,cy+R],outline=(150,240,255,205),width=w)
    for k in (0.3,0.62): ld.arc([cx-R,cy-R*k,cx+R,cy+R*k],start=0,end=360,fill=(150,240,255,190),width=w)
    ld.ellipse([cx-R,cy-R,cx+R,cy+R],outline=(210,250,255,235),width=int(w*1.3))
    mask=Image.new('L',(S,S),0); ImageDraw.Draw(mask).ellipse([cx-R,cy-R,cx+R,cy+R],fill=255)
    lines.putalpha(ImageChops.multiply(lines.getchannel('A'),mask))
    sphere=add(sphere,lines)
    rim=Image.new('RGBA',(S,S),(0,0,0,0)); rd=ImageDraw.Draw(rim)
    rd.arc([cx-R,cy-R,cx+R,cy+R],start=200,end=340,fill=(190,250,255,235),width=int(S*0.016))
    rim=rim.filter(ImageFilter.GaussianBlur(S*0.006))
    rim.putalpha(ImageChops.multiply(rim.getchannel('A'),mask))
    sphere=add(sphere,rim)
    sphere=add(sphere,radial_glow(S,(cx-R*0.38,cy-R*0.42),R*0.55,(255,255,255),235))
    img=add(img,sphere)
    sh=radial_glow(S,(cx,cy+R*1.05),R*0.95,(0,0,0),120)
    img=Image.alpha_composite(img, sh)
    return img

def metal_s():
    img=dark_tile(S,(12,34,44),(5,8,18))
    img=add(img, radial_glow(S,(S*0.5,S*0.34),S*0.55,(40,200,225),70))
    m=glyph(S,'S')
    arr=np.zeros((S,S,4),dtype=np.uint8)
    t=np.linspace(0,1,S)[:,None]
    top=np.array([235,255,255]); mid=np.array([120,225,240]); bot=np.array([18,120,150])
    for i in range(3):
        col=np.where(t[:,0]<0.5, top[i]+(mid[i]-top[i])*(t[:,0]/0.5), mid[i]+(bot[i]-mid[i])*((t[:,0]-0.5)/0.5))
        arr[:,:,i]=np.repeat(col[:,None],S,axis=1).astype(np.uint8)
    arr[:,:,3]=255
    grad=Image.fromarray(arr,'RGBA')
    sh=m.filter(ImageFilter.GaussianBlur(S*0.022)).point(lambda v:int(v*0.75))
    shadow=Image.new('RGBA',(S,S),(0,0,0,255)); shadow.putalpha(sh)
    img=Image.alpha_composite(img,shadow)
    body=Image.new('RGBA',(S,S),(0,0,0,0)); body.paste(grad,(0,0),m)
    hl=Image.new('L',(S,S),0); ImageDraw.Draw(hl).rectangle([0,int(S*0.30),S,int(S*0.40)],fill=90)
    hl=ImageChops.multiply(hl.filter(ImageFilter.GaussianBlur(S*0.012)),m)
    hlL=Image.new('RGBA',(S,S),(255,255,255,255)); hlL.putalpha(hl)
    body=Image.alpha_composite(body,hlL)
    edge=ImageChops.subtract(m, m.filter(ImageFilter.MinFilter(5))).filter(ImageFilter.GaussianBlur(2))
    edgeL=Image.new('RGBA',(S,S),(4,30,40,255)); edgeL.putalpha(edge.point(lambda v:int(v*0.55)))
    body=Image.alpha_composite(body,edgeL)
    img=Image.alpha_composite(img,body)
    refl=body.transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(S*0.02))
    refl.putalpha(refl.getchannel('A').point(lambda v:int(v*0.16)))
    img=Image.alpha_composite(img,refl)
    return img

def crest():
    img=dark_tile(S,(14,40,52),(5,9,20))
    img=add(img, radial_glow(S,(S*0.5,S*0.40),S*0.62,(255,190,70),72))
    w=S*0.62; h=S*0.72; x0=(S-w)/2; y0=S*0.12
    mask=Image.new('L',(S,S),0)
    ImageDraw.Draw(mask).polygon([(x0,y0),(x0+w,y0),(x0+w,y0+h*0.52),(x0+w*0.5,y0+h),(x0,y0+h*0.52)],fill=255)
    # gold body
    gold=vgrad(S,(255,236,176),(196,140,32))
    body=Image.new('RGBA',(S,S),(0,0,0,0)); body.paste(gold,(0,0),mask)
    # inner dark face with slight gradient
    k=S*0.040
    inset=Image.new('L',(S,S),0)
    ImageDraw.Draw(inset).polygon([(x0+k,y0+k),(x0+w-k,y0+k),(x0+w-k,y0+h*0.52-k*0.7),(x0+w*0.5,y0+h-k*2.1),(x0+k,y0+h*0.52-k*0.7)],fill=255)
    face=Image.new('RGBA',(S,S),(0,0,0,0)); face.paste(vgrad(S,(15,38,50),(7,14,26)),(0,0),inset)
    body=Image.alpha_composite(body,face)
    # falcon in flight, geometric (swept wings + head + beak)
    fal=Image.new('RGBA',(S,S),(0,0,0,0)); fd=ImageDraw.Draw(fal)
    cx=S*0.5; cy=S*0.470
    C1=(150,248,255,255); C2=(46,196,220,255); C3=(14,104,132,255)
    L=[(cx-S*0.022,cy-S*0.010),(cx-S*0.098,cy-S*0.108),(cx-S*0.238,cy-S*0.070),
       (cx-S*0.176,cy-S*0.012),(cx-S*0.132,cy+S*0.014),(cx-S*0.082,cy+S*0.052),(cx-S*0.030,cy+S*0.020)]
    R=[(2*cx-p[0],p[1]) for p in L]
    fd.polygon(L,fill=C2); fd.polygon(R,fill=C2)
    Lh=[(cx-S*0.024,cy-S*0.012),(cx-S*0.098,cy-S*0.098),(cx-S*0.226,cy-S*0.062),(cx-S*0.176,cy-S*0.030),(cx-S*0.120,cy-S*0.006)]
    Rh=[(2*cx-p[0],p[1]) for p in Lh]
    fd.polygon(Lh,fill=C1); fd.polygon(Rh,fill=C1)
    fd.ellipse([cx-S*0.030,cy-S*0.040,cx+S*0.030,cy+S*0.070],fill=C3)
    fd.ellipse([cx-S*0.026,cy-S*0.082,cx+S*0.026,cy-S*0.030],fill=C1)
    fd.polygon([(cx-S*0.020,cy-S*0.066),(cx-S*0.062,cy-S*0.052),(cx-S*0.020,cy-S*0.038)],fill=C1)
    body=Image.alpha_composite(body,fal)
    # bevels
    hl=Image.new('RGBA',(S,S),(0,0,0,0)); hd=ImageDraw.Draw(hl)
    hd.line([(x0+3,y0+3),(x0+w-3,y0+3)],fill=(255,255,255,205),width=int(S*0.010))
    hd.line([(x0+3,y0+3),(x0+3,y0+h*0.52)],fill=(255,255,255,120),width=int(S*0.007))
    hd.line([(x0+w-3,y0+3),(x0+w-3,y0+h*0.52)],fill=(120,80,0,150),width=int(S*0.007))
    body=Image.alpha_composite(body,hl)
    shd=Image.new('RGBA',(S,S),(0,0,0,255)); shd.putalpha(mask.filter(ImageFilter.GaussianBlur(S*0.022)).point(lambda v:int(v*0.65)))
    img=Image.alpha_composite(img,shd)
    img=Image.alpha_composite(img,body)
    return img

def neon():
    img=dark_tile(S,(9,12,30),(4,6,14))
    grid=Image.new('RGBA',(S,S),(0,0,0,0)); gd=ImageDraw.Draw(grid)
    step=S//12
    for i in range(0,S,step):
        gd.line([(i,0),(i,S)],fill=(90,120,220,14),width=1)
        gd.line([(0,i),(S,i)],fill=(90,120,220,14),width=1)
    img=Image.alpha_composite(img,grid)
    m=glyph(S,'S')
    layers=((S*0.055,120,(120,60,255)),(S*0.030,150,(80,120,255)),(S*0.014,210,(60,225,255)),(S*0.006,255,(200,255,255)))
    for radius,alpha,color in layers:
        gl=m.filter(ImageFilter.GaussianBlur(radius))
        lay=Image.new('RGBA',(S,S),color+(0,))
        lay.putalpha(gl.point(lambda v:int(v*alpha/255)))
        img=Image.alpha_composite(img,lay)
    core=Image.new('RGBA',(S,S),(240,255,255,255)); core.putalpha(m)
    img=Image.alpha_composite(img,core)
    mg=m.filter(ImageFilter.GaussianBlur(S*0.07))
    lay=Image.new('RGBA',(S,S),(255,50,160,0)); lay.putalpha(mg.point(lambda v:int(v*0.22)))
    img=Image.alpha_composite(img,lay)
    return img

names=[]
for name,fn in (('1-globe',globe),('2-metal-s',metal_s),('3-crest',crest),('4-neon',neon)):
    big=fn(); names.append(name)
    big.resize((512,512),Image.LANCZOS).save('/downloads/sakr-ic-%s.png'%name,optimize=True)
    big.resize((64,64),Image.LANCZOS).save('/downloads/sakr-ic-%s-64.png'%name,optimize=True)
    print('done',name,flush=True)

sheet=Image.new('RGB',(4*300+60,430),(238,240,246)); d=ImageDraw.Draw(sheet)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18)
for i,name in enumerate(names):
    b=Image.open('/downloads/sakr-ic-%s.png'%name).resize((230,230),Image.LANCZOS)
    x=30+i*300
    sheet.paste(b,(x,60),b)
    s64=Image.open('/downloads/sakr-ic-%s-64.png'%name)
    sheet.paste(s64,(x+166,310),s64)
    d.text((x,24),name,font=f,fill=(30,36,52))
sheet.save('/downloads/sakr-icons-4.png')
print('sheet ok')
