from PIL import Image
import os, json
S=os.path.expanduser('~/workspace/climber-never-cry-samples')
OUT=os.path.expanduser('~/workspace/climber-never-cry-prototype/assets/sprites')
os.makedirs(OUT,exist_ok=True)
# anchors per limb [LH,RF,RH,LF] normalized in trimmed image
FR={
'idle':('frames-transparent/01-idle.png',[(.34,.04),(.87,.94),(.70,.11),(.13,.96)]),
'stem':('frames-transparent/06-stem.png',[(.34,.05),(.88,.95),(.71,.12),(.12,.96)]),
'cross':('frames-transparent/04-crossover-left-v2.png',[(.16,.03),(.88,.94),(.42,.10),(.10,.97)]),
'drop':('frames-transparent/05-drop-knee.png',[(.63,.13),(.86,.72),(.93,.05),(.14,.94)]),
'crisis':('frames-transparent/07-crisis-one-arm.png',[(.36,.07),(.64,.95),(.86,.75),(.16,.96)]),
'heel':('frames-transparent/08-heel-hook.png',[(.27,.03),(.87,.77),(.74,.10),(.12,.97)]),
'flag':('frames-transparent/11-flagging.png',[(.08,.04),(.93,.86),(.60,.64),(.18,.97)]),
'fall':('frames-transparent/12-comic-fall.png',[(.45,.30),(.12,.28),(.95,.42),(.05,.55)]),
'arm1':('frames-fold-extend-v2/arm-01.png',[(.28,.02),(.88,.96),(.78,.38),(.12,.97)]),
'arm2':('frames-fold-extend-v2/arm-02.png',[(.28,.02),(.89,.96),(.92,.34),(.12,.97)]),
'arm3':('frames-fold-extend-v2/arm-03.png',[(.27,.02),(.88,.96),(.86,.12),(.12,.97)]),
'arm4':('frames-fold-extend-v2/arm-04.png',[(.28,.02),(.88,.96),(.92,.09),(.12,.97)]),
'arm5':('frames-fold-extend-v2/arm-05.png',[(.24,.03),(.88,.96),(.90,.04),(.12,.97)]),
'arm6':('frames-fold-extend-v2/arm-06.png',[(.29,.03),(.88,.96),(.70,.03),(.12,.97)]),
'arm7':('frames-fold-extend-v2/arm-07.png',[(.30,.03),(.88,.96),(.68,.04),(.12,.97)]),
'leg1':('frames-fold-extend-v2/leg-01.png',[(.12,.02),(.72,.66),(.82,.10),(.22,.98)]),
'leg2':('frames-fold-extend-v2/leg-02.png',[(.13,.02),(.74,.77),(.82,.10),(.24,.98)]),
'leg3':('frames-fold-extend-v2/leg-03.png',[(.12,.02),(.90,.96),(.82,.10),(.24,.98)]),
'leg4':('frames-fold-extend-v2/leg-04.png',[(.20,.04),(.82,.98),(.86,.12),(.08,.66)]),
'leg5':('frames-fold-extend-v2/leg-05.png',[(.20,.04),(.80,.98),(.90,.12),(.08,.66)]),
'leg6':('frames-fold-extend-v2/leg-06.png',[(.18,.03),(.72,.98),(.92,.10),(.08,.63)]),
}
meta={}
total=0
for k,(rel,anch) in FR.items():
    im=Image.open(os.path.join(S,rel)).convert('RGBA')
    im=im.crop(im.getchannel('A').getbbox())
    h=300; w=round(im.width*h/im.height)
    im=im.resize((w,h),Image.LANCZOS)
    p=os.path.join(OUT,k+'.webp'); im.save(p,'WEBP',quality=72,method=6)
    sz=os.path.getsize(p); total+=sz
    meta[k]={'w':w,'h':h,'a':anch}
    print(k,im.size,sz//1024,'KB')
print('total',total//1024,'KB')
json.dump(meta,open('/tmp/spr/meta.json','w'))
