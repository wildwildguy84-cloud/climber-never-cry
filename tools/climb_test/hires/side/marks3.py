from PIL import Image
import json
def hand():
    c=set()
    for ix,t in [(3,3),(6,1),(9,0),(12,2)]:
        c|={(ix,t),(ix+1,t)}
        for y in range(t+1,10): c|={(ix-1,y),(ix+2,y)}
    for y in range(9,15): c.add((2,y))
    c|={(3,15),(4,16)}|{(x,17) for x in range(5,12)}|{(12,16),(13,15),(14,14),(14,9),(14,10)}
    c|={(15,10),(16,9),(17,8),(18,8),(19,9),(19,10),(18,11),(17,12),(16,13),(15,14)}
    return c,(8.5,12.5)
def foot():
    c={(x,5) for x in range(5,13)}
    rows={6:(4,13),7:(3,14),8:(3,14),9:(3,14),10:(3,14),11:(4,14),12:(4,13),13:(5,12),14:(5,12),15:(5,12),16:(5,12),17:(6,11)}
    for y,(a,b) in rows.items(): c|={(a,y),(b,y)}
    c|={(x,18) for x in range(7,11)}
    c|={(12,1),(11,2),(12,2),(13,2),(11,3),(12,3),(13,3)}|{(8,1),(9,1),(8,2),(9,2)}|{(5,2),(6,2),(5,3),(6,3)}|{(3,3),(3,4),(2,4)}
    return c,(8.5,11.5)
out={}
for nm,(c,ctr) in (('hand',hand()),('foot',foot())): out[nm]={'cells':sorted(c),'ctr':ctr}
json.dump(out,open('/tmp/band/marks.json','w'))
S=14; im=Image.new('RGB',(2*21*S+30,20*S),(70,68,72))
hold=Image.new('RGB',(11*S,8*S),(207,81,63))
for k,nm in enumerate(('hand','foot')):
    ox=k*(21*S+30); cx,cy=out[nm]['ctr']; im.paste(hold,(ox+int((cx-5.5)*S),int((cy-4)*S)))
    for x,y in out[nm]['cells']:
        for dy in range(S):
            for dx in range(S): im.putpixel((ox+x*S+dx,y*S+dy),(245,231,211))
im.save('/tmp/band/marks3.png')
