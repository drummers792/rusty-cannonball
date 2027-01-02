import base64,json,os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A={k:'data:image/png;base64,'+base64.b64encode(open(f'{root}/art/{k}.png','rb').read()).decode() for k in ['rusty','bill','sal','wick','admiral','rat']}
import glob
for f in sorted(glob.glob(f'{root}/art/npc_*.png')):
    k=os.path.basename(f)[:-4]
    A[k]='data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode()
for f in sorted(glob.glob(f'{root}/art/enemy_*.png')):
    k=os.path.basename(f)[:-4]
    A[k]='data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode()
for f in sorted(glob.glob(f'{root}/art/sp_*.png')):
    k=os.path.basename(f)[:-4]
    A[k]='data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode()
for k in ['beach','sky','jungle','fort','cave','pier','tavern','deck','cabin','cliff','lighthouse','wreck','grotto','volcano','hold','market','dock','chapel','jail','temple','forge','lamproom','river','minecart','crystal','armoury','dungeon','kelp','sunkentemple','gunroom','crowsnest']:
    with open(f'{root}/art/bg/{k}.jpg','rb') as f:
        A['bg_'+k]='data:image/jpeg;base64,'+base64.b64encode(f.read()).decode()
s=open(f'{root}/src/shell.html').read()
s=s.replace('/*ASSETS*/','const ASSETS='+json.dumps(A)+';').replace('/*GAME*/',open(f'{root}/src/game.js').read())
open(f'{root}/index.html','w').write(s);print(len(s))
