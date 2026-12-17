import numpy as np, sys
from PIL import Image
def key(src, dst, prev):
    a=np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    r,g,b=a[...,0],a[...,1],a[...,2]; ex=g-np.maximum(r,b)
    alpha=np.clip(255-(ex-30)*255/70,0,255)
    soft=(alpha<250)&(ex>8)
    nr=np.where(soft,np.maximum(r,g*0.95),r)
    ng=np.where(soft,np.minimum(g,np.maximum(r,b)+8)*0.92,np.where(ex>8,np.maximum(r,b)+np.minimum(ex,8),g))
    nb=np.where(soft,b*0.7,b)
    img=Image.fromarray(np.dstack([nr,ng,nb,alpha]).clip(0,255).astype(np.uint8),'RGBA')
    bb=img.getchannel('A').point(lambda v:255 if v>60 else 0).getbbox(); img=img.crop(bb); img.thumbnail((700,860),Image.LANCZOS); img.save(dst)
    bg=Image.new('RGBA',img.size,(30,40,60,255)); bg.alpha_composite(img); bg.convert('RGB').save(prev)
key(sys.argv[1],sys.argv[2],sys.argv[3])
