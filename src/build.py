import re
r=lambda f:open(f,encoding='utf-8').read()
ic={'home':'<path d="M14 16H9m10 0h3v-3.200a2 2 0 0 0-1.500-1.900L17 10l-2.700-3.600A2 2 0 0 0 12.700 5.600H7a2 2 0 0 0-1.800 1.100L3 11a4 4 0 0 0-1 2.500V16h3"/><circle cx="7" cy="16.500" r="2"/><circle cx="17" cy="16.500" r="2"/>',
'cal':'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
'wallet':'<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
'box':'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
'grid':'<rect x="3" y="3" width="7" height="7" rx="1.500"/><rect x="14" y="3" width="7" height="7" rx="1.500"/><rect x="3" y="14" width="7" height="7" rx="1.500"/><rect x="14" y="14" width="7" height="7" rx="1.500"/>',
'user':'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>','users':'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M18 14a7 7 0 0 1 4 7"/>',
'chat':'<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/>','ticket':'<path d="M3 9V6h18v3a3 3 0 0 0 0 6v3H3v-3a3 3 0 0 0 0-6zM14 6v12"/>',
'drop':'<path d="M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z"/>','chart':'<path d="M3 3v18h18M18 17V9M13 17V5M8 17v-3"/>','play':'<path d="M6 4l14 8-14 8z"/>',
'gear':'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
'arrow':'<path d="M5 12h14M12 5l7 7-7 7"/>','check':'<path d="M20 6 9 17l-5-5"/>','trash':'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>','plus':'<path d="M5 12h14M12 5v14"/>','edit':'<path d="M17 3a2.800 2.800 0 1 1 4 4L7.500 20.500 2 22l1.500-5.500z"/>'}
nav=[('patio','home','Pátio','',''),('agenda','cal','Agenda','',''),('caixa','wallet','Financeiro','n-cx',''),('relatorios','chart','Gerencial','',''),('comercial','users','<span id="ncom">Comercial</span>','n-est',''),('mais','grid','Mais','','m'),('mensagens','chat','Mensagens','','d'),('planos','ticket','Planos e fidelidade','','d'),('servicos','drop','Serviços','','d'),('equipe','user','Equipe','','d'),('carros','play','Carros animados','','d'),('ajustes','gear','Ajustes','','d')]
h=f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0F2B46">
<title>Lava-jato gestão</title>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
{r('base.css')}{r('extra.css')}</style>
</head>
<body>
<div id="entry"><svg class="wave-b" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 60C100 20 200 100 400 50V120H0Z" fill="#0B6FB3" opacity=".9"/><path d="M0 85C120 55 230 120 400 80V120H0Z" fill="#18c3d6"/></svg><div class="ent" id="ent" style="width:100%"></div></div>
<div class="app"><div id="page"></div></div>
<nav id="nav"><div class="side-brand"><span id="slogo" style="background:none"></span><div><b id="snome" style="font-size:16px;line-height:1.2"></b><small>Gestão completa</small></div></div>
{''.join(f'<button data-p="{p}" class="{c}"><svg class="i"><use href="#i-{i}"/></svg>{n}{f"""<span class="dot hide {d}"></span>""" if d else ""}</button>' for p,i,n,d,c in nav)}</nav>
<div id="modal"></div>
<svg width="0" height="0" style="position:absolute">{''.join(f'<symbol id="i-{k}" viewBox="0 0 24 24">{v}</symbol>' for k,v in ic.items())}</svg>
<script>
@@JS@@</script>
</body>
</html>
'''
js=lambda f:r(f)
local='const NUVEM=false;\n'+js('carros.js')+'\n'+js('dados.js')+'\n'+js('app.js')
sem=lambda t:re.sub(r'/\*LOCAL\*/.*?/\*FIM\*/','',t,flags=re.S)
nuvem='const NUVEM=true;\n'+js('carros.js')+'\n'+sem(js('dados.js'))+'\n'+js('nuvem.js')+'\n'+sem(js('app.js'))+'iniciar();\n'
open('../lava-jato.html','w',encoding='utf-8').write(h.replace('@@JS@@',local))
cab='<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icone-192.png"><link rel="apple-touch-icon" href="/icone-192.png"><meta name="robots" content="noindex">\n</head>'
open('../public/index.html','w',encoding='utf-8').write(h.replace('</head>',cab).replace('@@JS@@',nuvem))
print(len(h.replace('@@JS@@',local)),len(h.replace('@@JS@@',nuvem)))
