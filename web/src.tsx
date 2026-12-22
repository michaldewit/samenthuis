import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
type Task={day:string,slot:string,due:number,id:string,title:string,minutes:number,status:string,who:string|null,version:number}
type State={session:{Actor:string,Name:string,Epoch:string,CSRF:string},tasks:Task[]}
const api='/api/v1/'
function App(){
 const [state,set]=useState<State>(),[message,notify]=useState('')
 async function refresh(){
  try{const r=await fetch(api+'snapshot')
   if(r.ok)set(await r.json())
   else if(r.status===401)set(undefined)
   else notify('Ophalen mislukt')
  }catch{notify('Geen verbinding')}
 }
 useEffect(()=>{void refresh()},[])
 useEffect(()=>{if(!state)return
 const stream=new EventSource(api+'events');stream.onmessage=refresh
 return ()=>stream.close()
 },[state?.session.Actor])
 async function send(path:string,body:object){
 try{const r=await fetch(api+path,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':state?.session.CSRF||''},body:JSON.stringify(body)})
 notify(r.ok?'':path==='session'?'Aanmelden mislukt. Probeer het straks opnieuw.':'Controleer de laatste stand.')
 await refresh()
 }catch{notify('Geen verbinding')}
 }
 function act(t:Task,Kind:string){return send('actions',{ID:crypto.randomUUID(),Kind,Target:t.id,Version:t.version,Epoch:state!.session.Epoch})}
 return <main><header>SamenThuis {state&&<button onClick={()=>send('logout',{})}>Uitloggen</button>}</header>
 <p role="status">{message}</p>
 {!state?<form onSubmit={e=>{e.preventDefault();void send('session',Object.fromEntries(new FormData(e.currentTarget)))}}>
 <h1>Welkom thuis</h1><label>Naam<input name="Name" autoComplete="username" required/></label><label>Wachtwoord<input name="Password" type="password" autoComplete="current-password" required/></label><button>Aanmelden</button></form>:
 <><h1>Vandaag</h1><p>Welkom, {state.session.Name}</p>
 {state.tasks.map(t=><article key={t.id}><b>{t.title}</b><p>{t.who||'Samen'} · {t.minutes} min</p>
 <small>{t.day} · {t.slot} {t.due>Date.now()?' · gepland '+new Date(t.due).toLocaleString('nl-NL'):''}</small><br/>
 {t.status==='open'?<><button onClick={()=>act(t,'done')}>Afvinken</button><details><summary>Opties</summary>
 <button onClick={()=>act(t,'take')}>Overnemen</button><button onClick={()=>act(t,'later')}>Morgen</button><button onClick={()=>act(t,'skip')}>Overslaan</button></details></>:<><strong>{t.status==='done'?'✓ Klaar':'Overgeslagen'}</strong> <button onClick={()=>act(t,'undo')}>Ongedaan maken</button></>}</article>)}</>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
