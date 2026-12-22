import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import {get,set as save,del} from 'idb-keyval'
import {pending,enqueue,remove,type Action} from './queue'
if('serviceWorker' in navigator)void navigator.serviceWorker.register('/sw.js')
let serial=Promise.resolve()
function run(fn:()=>Promise<void>){serial=serial.then(fn).catch(()=>alert('Opslag mislukt. Controleer de laatste stand.'));return serial}
type Task={day:string,slot:string,due:number,id:string,title:string,minutes:number,status:string,who:string|null,version:number}
type State={items:{id:string,label:string,quantity:string,version:number,state:string}[],session:{Actor:string,Name:string,Epoch:string,CSRF:string},tasks:Task[]}
const api='/api/v1/'
function App(){
 const [state,set]=useState<State>(),[message,notify]=useState('')
 const [queue,show]=useState<Action[]>([]),[conflict,check]=useState(false)
 function refresh(){return run(async()=>{
 let r:Response
 try{r=await fetch(api+'snapshot')}catch{
 const actor=localStorage.getItem('active')
 if(actor){set(await get('state:'+actor));show(await pending(actor))}
 notify('Offline · laatste bevestigde stand');return}
 if(r.status===401){localStorage.removeItem('active');set(undefined);show([]);return}
 if(!r.ok){notify('Ophalen mislukt');return}
 const data:State=await r.json(),actor=data.session.Actor
 set(data);notify('');check(false)
 await save('state:'+actor,{...data,session:{...data.session,CSRF:''}})
 localStorage.setItem('active',actor)
 const q=await pending(actor);show(q)
 for(const a of q){
 if(a.Epoch!==data.session.Epoch){check(true);return}
 let result:Response
 try{result=await fetch(api+'actions',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':data.session.CSRF},body:JSON.stringify(a)})}catch{notify('Offline');return}
 if(!result.ok){check([400,409].includes(result.status));notify('Controleer de laatste stand.');return}
 await remove(actor,a.ID);show(await pending(actor))
 }
 if(q.length)void refresh()
 })}
 useEffect(()=>{void refresh();const reload=()=>void refresh()
 window.addEventListener('online',reload);window.addEventListener('focus',reload)
 window.addEventListener('storage',()=>location.reload())
 const timer=setInterval(reload,30000);return ()=>clearInterval(timer)},[])
 useEffect(()=>{if(!state)return
 const stream=new EventSource(api+'events');stream.onmessage=()=>void refresh()
 return ()=>stream.close()
 },[state?.session.Actor])
 async function send(path:string,body:object){
 if(path==='logout'){
 const actor=state!.session.Actor
 if((await pending(actor)).length){notify('Synchroniseer eerst de wachtrij.');return}
 localStorage.removeItem('active');await del('state:'+actor);set(undefined)
 }
 try{const r=await fetch(api+path,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':state?.session.CSRF||''},body:JSON.stringify(body)})
 notify(r.ok?'':path==='session'?'Aanmelden mislukt. Probeer het straks opnieuw.':'Controleer de laatste stand.')
 await refresh()
 }catch{notify('Geen verbinding')}
 }
 function act(t:{id:string,version:number},Kind:string,Quantity?:string){
 const a={ID:crypto.randomUUID(),Kind,Target:t.id,Version:t.version,Epoch:state!.session.Epoch,Quantity}
 if(!['done','buy','add'].includes(Kind))return send('actions',a)
 const actor=state!.session.Actor
 return run(async()=>{await enqueue(actor,a);show(await pending(actor));void refresh()})
 }
 return <main><header>SamenThuis {state&&<button disabled={queue.length>0||!state.session.CSRF} onClick={()=>send('logout',{})}>Uitloggen</button>}</header>
 <p role="status">{message}</p>
 {!state?<form onSubmit={e=>{e.preventDefault();void send('session',Object.fromEntries(new FormData(e.currentTarget)))}}>
 <h1>Welkom thuis</h1><label>Naam<input name="Name" autoComplete="username" required/></label><label>Wachtwoord<input name="Password" type="password" autoComplete="current-password" required/></label><button>Aanmelden</button></form>:
 <>{queue.length>0&&<aside>{queue.length} wachtend · {queue.map(a=>a.Kind==='add'?a.Target:a.Kind==='buy'?'Aankoop':'Afronding').join(', ')}
 {conflict&&<button onClick={async()=>{if(confirm('Deze actie definitief verwijderen?')){await remove(state.session.Actor,queue[0].ID);void refresh()}}}>Conflict controleren · eerste actie verwerpen</button>}</aside>}
 <details><summary>Boodschappen · {state.items.filter(x=>x.state==='open').length}</summary>
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void act({id:String(f.get('label')),version:0},'add',String(f.get('qty')));e.currentTarget.reset()}}>
 <input aria-label="Product" placeholder="Product" name="label" required maxLength={80}/><input aria-label="Hoeveelheid" name="qty" placeholder="Hoeveelheid" maxLength={32}/><button>Toevoegen</button></form>
 {state.items.filter(x=>x.state==='open').map(x=><p key={x.id}><button onClick={()=>act(x,'buy')}>Gekocht</button> {x.label} · {x.quantity}</p>)}
 <h3>Opnieuw toevoegen</h3>{state.items.filter(x=>x.state==='bought').map(x=><button key={x.id} onClick={()=>act({id:x.label,version:0},'add',x.quantity)}>+ {x.label} {x.quantity}</button>)}
 </details><h1>Vandaag</h1><p>Welkom, {state.session.Name}</p>
 {state.tasks.map(t=><article key={t.id}><b>{t.title}</b><p>{t.who||'Samen'} · {t.minutes} min</p>
 <small>{t.day} · {t.slot} {t.due>Date.now()?' · gepland '+new Date(t.due).toLocaleString('nl-NL'):''}</small><br/>
 {t.status==='open'?<><button disabled={queue.some(a=>a.Target===t.id)} onClick={()=>act(t,'done')}>Afvinken</button><details><summary>Opties</summary>
 <button onClick={()=>act(t,'take')}>Overnemen</button><button onClick={()=>act(t,'later')}>Morgen</button><button onClick={()=>act(t,'skip')}>Overslaan</button></details></>:<><strong>{t.status==='done'?'✓ Klaar':'Overgeslagen'}</strong> <button onClick={()=>act(t,'undo')}>Ongedaan maken</button></>}</article>)}</>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
