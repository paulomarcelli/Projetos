(()=>{
const modal=$('spotify'), login=$('login'), kind=$('topKind'), range=$('topRange')
const id=window.starletClientId
for(const [key,[label]] of Object.entries(spotifyRanges))range.add(new Option(label,key))
const redirect=native?'studio.starlet.recap://callback':location.origin+'/'
const storage=native?localStorage:sessionStorage
const notice=text=>$('notice').textContent=text
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const random=()=>encode(crypto.getRandomValues(new Uint8Array(32)))
let preview=null,session=null,version=0
function controls(busy=false){
 if(session && session.expires<=Date.now())session=null
 $('importar').textContent=session?'Ver ranking do Spotify':'Entrar com Spotify'
 $('disconnect').hidden=!session
 login.hidden=!!preview
 login.textContent=session?'Tentar novamente':'Entrar com Spotify'
 login.disabled=kind.disabled=range.disabled=busy
 $('use').hidden=!preview
}
function clear(){
 preview=null;$('result').replaceChildren();notice('')
}
function open(){
 clear();controls()
 if(!modal.open)modal.showModal()
}
$('back').onclick=()=>modal.close()
modal.onclose=()=>{version++;clear();controls()}
$('disconnect').onclick=()=>{
 session=null;storage.removeItem('spotifyPending');modal.close();controls()
 $('info').textContent='Sessão do Starlet encerrada. Seu rascunho foi mantido.'
}
async function authorize(){
 login.disabled=$('importar').disabled=true
 try{
  const verifier=random(),state=random()
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
  const params=new URLSearchParams({client_id:id,response_type:'code',redirect_uri:redirect,scope:'user-top-read',state,code_challenge_method:'S256',code_challenge:encode(new Uint8Array(hash))})
  storage.setItem('spotifyPending',JSON.stringify({id,verifier,state,at:Date.now(),kind:kind.value,range:range.value}))
  const url='https://accounts.spotify.com/authorize?'+params
  if(native)native.authorize(url)
  else location.assign(url)
 }catch{open();notice('Não foi possível abrir o login. Atualize o navegador.')}
 finally{login.disabled=$('importar').disabled=false}
}
$('importar').onclick=async()=>{
 await window.studioReady
 controls()
 range.value=rangeKey(s.spotifyRange)
 kind.value=s.kind===1?'artists':'tracks'
 if(session){open();loadRanking()}else authorize()
}
login.onclick=()=>{controls();if(session)loadRanking();else authorize()}
kind.onchange=range.onchange=()=>{if(session)loadRanking()}
async function get(url,opts){
 const res=await fetch(url,{...opts,cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000)})
 if(!res.ok){
  const error=Error(({401:'Sessão expirada. Entre novamente.',403:'Esta conta ainda não tem acesso ao Starlet no Spotify.',429:'Limite de consultas atingido. Tente novamente mais tarde.'})[res.status]||'Não foi possível conectar ao Spotify. Tente novamente.')
  error.status=res.status
  throw error
 }
 return res.json()
}
async function loadRanking(req,code){
 const current=++version
 const key=rangeKey(range.value),type=kind.value
 clear();controls(true);notice('Buscando seu ranking…')
 try{
  if(req){
   const body=new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:redirect,client_id:id,code_verifier:req.verifier})
   const token=await get('https://accounts.spotify.com/api/token',{method:'POST',body})
   if(version!==current)return
   if(!token.access_token)throw Error('Spotify não concedeu acesso.')
   session={access:token.access_token,expires:Date.now()+(Number(token.expires_in)||3600)*1000}
  }
  if(!session)throw Error('Sessão expirada. Entre novamente.')
  const result=await get('https://api.spotify.com/v1/me/top/'+type+'?time_range='+key+'&limit=5',{headers:{Authorization:'Bearer '+session.access}})
  if(version!==current||!modal.open)return
  const names=result.items.map(x=>x.name).filter(Boolean).slice(0,5)
  if(!names.length)throw Error('O Spotify ainda não tem um ranking para esta conta.')
  preview={names,kind:type,range:key}
  notice('Spotify · '+spotifyRanges[key][1]+'. Aplicar substituirá a lista atual.')
  names.forEach((name,i)=>{const p=document.createElement('p');p.textContent=(i+1)+'. '+name;$('result').append(p)})
 }catch(e){
  if(version!==current)return
  if([401,403].includes(e.status))session=null
  notice(e.name==='Error'?e.message:'Falha na conexão com o Spotify. Tente de novo.')
 }finally{if(current===version)controls()}
}
async function receive(){
 await window.studioReady
 const value=native?native.takeSpotify():location.href
 if(!value)return
 const query=new URL(value).searchParams
 if(!query.has('code')&&!query.has('error'))return
 if(!native)history.replaceState(null,'','/')
 const req=JSON.parse(storage.getItem('spotifyPending')||'null')
 open()
 if(req?.id!==id||!req.state||query.get('state')!==req.state||Date.now()-req.at>600000){notice('Sessão inválida ou expirada. Conecte novamente.');return}
 storage.removeItem('spotifyPending')
 if(query.has('error')){notice('Autorização cancelada. O ranking foi mantido.');return}
 range.value=rangeKey(req.range);kind.value=req.kind
 await loadRanking(req,query.get('code'))
}
$('use').onclick=()=>{
 if(!preview)return
 s.tracks=blank();preview.names.forEach((n,i)=>s.tracks[i]=[n,''])
 s.kind=preview.kind==='artists'?1:0;s.month=true;s.spotifyRange=preview.range;s.spotify=true;s.counts=false
 modal.close();sync();change()
}
window.spotifyReturn=receive
receive()
})()
