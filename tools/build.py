import base64,json,os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A={k:'data:image/png;base64,'+base64.b64encode(open(f'{root}/art/{k}.png','rb').read()).decode() for k in ['rusty','bill','sal','wick','admiral','rat']}
s=open(f'{root}/src/shell.html').read()
s=s.replace('/*ASSETS*/','const ASSETS='+json.dumps(A)+';').replace('/*GAME*/',open(f'{root}/src/game.js').read())
open(f'{root}/index.html','w').write(s);print(len(s))
