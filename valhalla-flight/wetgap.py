import json,io,base64,re,numpy as np,cv2
from PIL import Image
s=open('pack7.py').read();exec(s[s.index('def small'):s.index('im={k:')])
R=json.load(open('rf.json'));rows=json.load(open('/home/claude/w/vh/rows.json'))
T={}
for q in range(7):
  for i in re.findall(r'"(\d+)":\s*"data',open(f'v4/d{q}.js').read()):T[int(i)]=q
S=915;XL=815;XR=915+110;B=62
def refl(d):  # bounce inside a band of width B
  d=d%(2*B);return np.where(d<B,d,2*B-1-d)
y0,y1=1276,1318
ramp=np.clip((np.arange(1672)-y0)/(y1-y0),0,1)[:,None,None];ramp=ramp*ramp*(3-2*ramp)
x=np.arange(XL,XR);w=np.clip((x-XL)/(XR-XL),0,1);w=(w*w*(3-2*w))[None,:,None]
BL={7,8,12,25,35,42,45,51};BR={6,9,17,39,45,47,51}
PP=[(r[3][k],r[3][(k+1)%len(r[3])]) for r in rows for k in range(len(r[3]))]
DON={}
for t in('day','night'):
  da=np.asarray(Image.open(R[f'{t}{PP[13][0]}']).convert('RGBA')).astype(np.float32)[:,:,:3]
  DON[t]=da[:,XL-1-refl(x-XL)]
sm=lambda v:v*v*(3-2*v)
for t in('day','night'):
  for r in rows:
    ids=r[3];im={i:np.asarray(Image.open(R[f'{t}{i}']).convert('RGBA')).astype(np.float32) for i in ids};src={i:v.copy() for i,v in im.items()}
    for k,a in enumerate(ids):
      b=ids[(k+1)%len(ids)]
      L=src[a][:,XL-1-refl(x-XL),:3];Rr=src[b][:,110+refl(XR-1-x),:3]
      n=PP.index((a,b));d=x-XL
      def mend(own,c):  # own = untouched edge, c = clean ground, toned to match
        g=float(np.clip(np.median(own[1490:1660,:30])/max(np.median(c[1490:1660]),1),.75,1.3));return c*g
      if n in BL:
        o=src[a][:,x[x<941],:3];o=np.concatenate([o,np.repeat(o[:,-1:],len(x)-o.shape[1],1)],1)
        q=sm(np.clip((d-8)/34,0,1))[None,:,None];L=o*(1-q)+mend(o,DON[t])*q
      if n in BR:
        o=src[b][:,x[x>=S]-S,:3];o=np.concatenate([np.repeat(o[:,:1],len(x)-o.shape[1],1),o],1)
        q=sm(np.clip((XR-x-8)/34,0,1))[None,:,None];Rr=o*(1-q)+mend(o[:,::-1],DON[t][:,::-1])*q
      f=L*(1-w)+Rr*w
      m=x<941;im[a][:,x[m],:3]=src[a][:,x[m],:3]*(1-ramp)+f[:,m]*ramp
      m=x>=S;im[b][:,x[m]-S,:3]=src[b][:,x[m]-S,:3]*(1-ramp)+f[:,m]*ramp
    o={}
    for i in ids:
      A=np.clip(im[i],0,255).astype(np.uint8);Image.fromarray(A).save(f'rfx/{t}{i}.png',compress_level=1)
      b_=io.BytesIO();Image.fromarray(small(A,840,1493)).save(b_,'webp',quality=87);o[str(i)]='data:image/webp;base64,'+base64.b64encode(b_.getvalue()).decode()
    q=f'r{t[0]}{T[ids[0]]}';open(f'v10/{q}.js','w').write(f'(window.PK=window.PK||{{}}).{q}='+json.dumps(o))
def J(t,a,b):
  c=Image.new('RGB',(620,742))
  for i,X in((a,-605),(b,310)):
    p=Image.open(f'rfx/{t}{i}.png');q=Image.new('RGBA',p.size,(90,98,110,255) if t=='day' else (20,26,42,255));q.alpha_composite(p);c.paste(q.convert('RGB').crop((0,930,941,1672)),(X,0))
  return c
P=[(r[3][k],r[3][(k+1)%len(r[3])]) for r in rows for k in range(len(r[3]))]
G=sorted({6,7,8,9,12,17,25,35,39,42,45,47,51})
o=Image.new('RGB',(7*300,4*360))
for j,t in enumerate(('day','night')):
  for n,k in enumerate(G):o.paste(J(t,*P[k]).resize((296,354)),(n%7*300,(n//7+2*j)*360))
o.save('row/fix.png')
