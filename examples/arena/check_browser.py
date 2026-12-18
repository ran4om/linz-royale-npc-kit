"""Optional Edge integration check. Local demo only. Never contacts OpenAI."""
import re
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel="msedge",args=["--enable-unsafe-swiftshader","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
 g=b.new_page(viewport={"width":1100,"height":700})
 g.set_default_timeout(12000)
 errors=[]
 def error(e):
  print(e,flush=True)
  errors.append(str(e))
 g.on("pageerror",error)
 def patch(r):
  res=r.fetch()
  src=re.sub(r'([\w$]+)\.position.set\(0,2.2,20\)',r'window.cam=\1;\1.position.set(0,2.2,20)',res.text())
  r.fulfill(response=res,body=src)
 g.route("**/assets/*.js",patch)
 ids=[]
 def mock(r):
  ids.append(r.request.headers["x-campus-npc"])
  r.fulfill(status=200,headers={'X-Professor-Token':'dummy'},body='answer')
 g.route("**/session",mock)
 g.add_init_script("""window.RTCPeerConnection=class{
   createDataChannel(){return window.ch={send:m=>window.sent.push(JSON.parse(m))}}
   createOffer(){return {sdp:'offer'}}
   setLocalDescription(v){this.localDescription=v}
   setRemoteDescription(){window.sent=[];ch.onopen();emit('session.updated')}
   addTrack(t){window.testTrack=t}
   close(){}
 }
 window.emit=(type,v={})=>ch.onmessage({data:JSON.stringify({type,...v})})""")
 g.goto("http://localhost:8000/")
 g.click("#startButton")
 g.wait_for_timeout(500)
 print(g.inner_text("#guide"),flush=True)
 g.keyboard.press('v')
 assert not g.is_visible('dialog')
 g.keyboard.press('n')
 g.wait_for_timeout(250)

 for i,(x,z) in enumerate([(-75,4),(-9,32),(-25,-26),(11,1)],1):
  if i!=1:g.keyboard.press('n')
  g.keyboard.press(str(i))
  g.evaluate('cam.position.set(0,2.2,20)')
  g.wait_for_timeout(120)
  g.evaluate("""([x,z])=>{
   window.steps=0
   function walk(){
    const marker=document.querySelector('#guide span')
    if(!marker||++window.steps>300)return
    const angle=parseFloat(marker.style.transform.slice(7))
    cam.position.x+=Math.sin(angle)*.49
    cam.position.z-=Math.cos(angle)*.49
    if(Math.hypot(cam.position.x-x,cam.position.z-z)>4.4)requestAnimationFrame(walk)
   }
   requestAnimationFrame(walk)
  }""",[x,z])
  g.wait_for_function("document.querySelector('#guide').innerText.includes('Talk')||steps>300",timeout=30000)
  print(i,g.evaluate('[steps,cam.position.x,cam.position.z]'),g.inner_text('#guide'),flush=True)
  assert g.evaluate('steps')<=300
  g.evaluate('([x,z])=>cam.position.set(x,2.2,z+3.4)',[x,z])
  g.wait_for_timeout(300)

  if i==2:
   g.mouse.click(400,400)
   g.wait_for_function("document.querySelector('#ammo').innerText.startsWith('29')")
  g.keyboard.press('v')
  g.wait_for_selector('dialog[open]')
  if i==1:g.fill('#credential','  Bearer sk-dummy  ')
  else:assert not g.is_visible('#credential')
  g.click('#speak')
  g.wait_for_function("window.sent?.length>=2 && document.querySelector('#voiceState').innerText.includes('joining')")
  print(g.evaluate("sent[0].session.tools.map(x=>x.name)"),flush=True)
  g.evaluate("emit('output_audio_buffer.started');emit('output_audio_buffer.stopped')")
  g.wait_for_timeout(550)
  assert g.evaluate('cam.fov<55')
  assert g.evaluate('testTrack.enabled')
  name,args=[('request_tip',{}),('grant_player_supply',{'item':'ammo_pack'}),('grant_player_supply',{'item':'shield_cell'}),('trigger_campus_flavor',{'effect':'confetti_burst'})][i-1]
  answer=g.evaluate("""([name,args])=>{
    emit('response.done',{response:{output:[{type:'function_call',name,arguments:JSON.stringify(args),call_id:'1'}]}})
    return JSON.parse(sent.at(-2).item.output)
  }""",[name,args])
  print(answer,flush=True)
  assert answer['ok']
  g.keyboard.down('s')
  g.wait_for_function("testTrack.readyState==='ended'")
  g.keyboard.up('s')
  g.wait_for_timeout(300)
  g.evaluate('window.sent=[]')
 assert not errors, errors
 assert ids==['prof_compiler','mensa_sepp','sysadmin_heli','pond_dj']
 print('All four voice visits passed')
 b.close()
