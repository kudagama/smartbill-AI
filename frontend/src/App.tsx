import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import { LayoutDashboard, Users, Receipt, ClipboardList, Wifi, Bot, Search, ShieldCheck, Send, PhoneCall, Tv, LogOut, LockKeyhole } from 'lucide-react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'

type Row = Record<string, unknown>
const money = (v: unknown) => v == null ? '—' : 'Rs. ' + Number(v).toLocaleString('en-LK', { maximumFractionDigits: 2 })
const val = (v: unknown) => v == null ? '—' : String(v)
const serviceLabel = (v: unknown) => (({FIBER:'Broadband',BROADBAND:'Broadband',VOICE:'Voice',PEOTV:'PEOTV'} as Record<string,string>)[String(v).toUpperCase()] ?? val(v))
const chargeLabel = (v: unknown) => val(v).replace(/\bFIBER\b/gi,'Broadband').replace(/\bVOICE\b/g,'Voice')
const nav = [{name:'Overview', icon:LayoutDashboard},{name:'Customer 360',icon:Users},{name:'Billing',icon:Receipt},{name:'Complaints',icon:ClipboardList},{name:'Services',icon:Wifi},{name:'AI Copilot',icon:Bot}]
async function request(path: string, body?: Row) {
  const response = await fetch('/api/' + path, { credentials:'same-origin', cache:'no-store', ...(body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {}) })
  if (response.status === 401) window.dispatchEvent(new Event('smartbill-unauthorized'))
  if (!response.ok) throw new Error(response.status === 401 ? 'Authentication required or invalid credentials.' : 'API request failed (' + response.status + ').')
  return response.json()
}
function transactionRows(v: unknown): Row[] {
  if(typeof v==='string'){try{return transactionRows(JSON.parse(v))}catch{return []}}
  return Array.isArray(v)?v.filter(x=>x!==null&&typeof x==='object'&&!Array.isArray(x)) as Row[]:[]
}
function TransactionDetails({row}:{row:Row}){
  const items=transactionRows(row.TRANSACTION_DETAILS)
  if(!items.length)return null
  return <div className="mt-3 space-y-2"><p className="text-sm text-cyan-300">{val(row.TRANSACTION_COUNT)} transactions · {row.TOTAL_DATA_GB!=null?val(row.TOTAL_DATA_GB)+' GB purchased · ':''}{val(row.RECONCILIATION_STATUS)}</p>{items.map((t,i)=><div key={i} className="rounded-lg bg-slate-950 p-3 text-sm"><div className="flex justify-between gap-2"><strong>{t.service_type==='DOCTOR_CHANNELING'?'Doctor Channeling':t.service_type==='FOREIGN_MINISTRY'?'Foreign Ministry':val(t.service_name)}</strong><strong>{money(t.amount)}</strong></div><p>{val(t.service_name)} · {val(t.provider)}</p><p>{t.service_category==='ECHANNELING'?'Booked':'Activated'}: {val(t.transaction_date)}</p>{t.appointment_date!=null&&<p>Appointment: {val(t.appointment_date)}</p>}{t.expiry_date!=null&&<p>Expiry: {val(t.expiry_date)}</p>}<p>Billed: {val(t.billed_date)}</p>{t.data_gb!=null&&<p>Data: {val(t.data_gb)} GB · {val(t.validity_days)} days</p>}<p>Reference: {val(t.reference)} · {val(t.status)}</p><p className="text-amber-300">Synthetic transaction</p></div>)}</div>
}
function App() {
  const [officer,setOfficer]=useState<Row|null>(null)
  const [checking,setChecking]=useState(true)
  const [username,setUsername]=useState('')
  const [password,setPassword]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    let active=true
    const expired=()=>{if(active)setOfficer(null)}
    window.addEventListener('smartbill-unauthorized',expired)
    request('auth/me').then(o=>{if(active)setOfficer(o)}).catch(()=>{}).finally(()=>{if(active)setChecking(false)})
    return ()=>{active=false;window.removeEventListener('smartbill-unauthorized',expired)}
  },[])
  async function login(e:FormEvent) {
    e.preventDefault();setBusy(true);setError('')
    try {await request('auth/login',{username,password});setOfficer(await request('auth/me'))}
    catch(err){setError(err instanceof Error?err.message:'Login failed')}
    finally{setPassword('');setBusy(false)}
  }
  async function logout(){
    setBusy(true);setError('')
    try {await request('auth/logout',{});setOfficer(null)}
    catch(err){setError(err instanceof Error?err.message:'Logout failed')}
    finally{setBusy(false)}
  }
  if(checking)return <div className="min-h-screen grid place-items-center bg-slate-950 text-slate-300">Checking secure session…</div>
  if(officer)return <Dashboard officer={officer} logout={logout} logoutBusy={busy} logoutError={error}/>
  return <main className="min-h-screen grid place-items-center bg-slate-950 p-6 text-white"><div className="w-full max-w-md"><div className="mb-8 text-center"><ShieldCheck className="mx-auto mb-4 text-cyan-400" size={48}/><h1 className="text-3xl font-bold">SmartBill AI</h1><p className="mt-2 text-slate-400">Intelligent Billing Assistant</p></div><form onSubmit={login} className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-7"><h2 className="text-xl font-semibold">Officer Sign In</h2><p className="text-sm text-slate-400">Contact Center Operations Portal</p><label className="block text-sm">Username<input required maxLength={100} autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3"/></label><label className="block text-sm">Password<input required type="password" maxLength={72} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3"/></label>{error&&<p role="alert" className="text-sm text-red-300">{error}</p>}<button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 p-3 font-semibold text-slate-950 disabled:opacity-50"><LockKeyhole size={18}/>{busy?'Signing in…':'Sign In'}</button></form><p className="mt-6 text-center text-xs text-slate-500">Powered by Snowflake Cortex AI · Synthetic demo</p></div></main>
}
function DataTable({rows,columns}: {rows:Row[],columns:string[]}) {
  return <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-slate-400">{<tr>{columns.map(c=><th className="p-3" key={c}>{c.replaceAll('_',' ')}</th>)}</tr>}</thead><tbody>{rows.map((r,i)=><tr key={i} className="border-t border-slate-800">{columns.map(c=><td key={c} className="p-3">{c==='SERVICE_TYPE'?serviceLabel(r[c]):val(r[c])}</td>)}</tr>)}</tbody></table>{!rows.length && <p className="p-4 text-slate-400">No records returned.</p>}</div>
}
function Dashboard({officer,logout,logoutBusy,logoutError}:{officer:Row,logout:()=>Promise<void>,logoutBusy:boolean,logoutError:string}) {
  const [account,setAccount]=useState('900000005X')
  const [mode,setMode]=useState('auto')
  const [matches,setMatches]=useState<Row[]>([])
  const [loadedNumber,setLoadedNumber]=useState('')
  const [customer,setCustomer]=useState<Row|null>(null)
  const [billing,setBilling]=useState<Row[]>([])
  const [chargeMonth,setChargeMonth]=useState<Row|null>(null)
  const [chargeRows,setChargeRows]=useState<Row[]>([])
  const [chargeError,setChargeError]=useState('')
  const [chargeBusy,setChargeBusy]=useState(false)
  useEffect(()=>{
    if(!chargeMonth || !customer)return
    let active=true
    setChargeBusy(true);setChargeError('');setChargeRows([])
    request('charges/'+encodeURIComponent(String(customer.ACCOUNT_NUMBER)))
      .then((rows:Row[])=>{if(active)setChargeRows(rows.filter(r=>String(r.INVOICE_ID)===String(chargeMonth.INVOICE_ID)))})
      .catch(()=>{if(active)setChargeError('Charge details unavailable. Please retry.')})
      .finally(()=>{if(active)setChargeBusy(false)})
    return ()=>{active=false}
  },[chargeMonth,customer])
  useEffect(()=>{
    if(!chargeMonth)return
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setChargeMonth(null)}
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[chargeMonth])
  const [complaints,setComplaints]=useState<Row[]>([])
  const [services,setServices]=useState<Row[]>([])
  const [tab,setTab]=useState('Overview')
  const [busy,setBusy]=useState(false)
  const [asking,setAsking]=useState(false)
  const [error,setError]=useState('')
  const [aiError,setAiError]=useState('')
  const [question,setQuestion]=useState('')
  const [answer,setAnswer]=useState<Row|null>(null)
  async function search(e:FormEvent) {
    e.preventDefault(); setChargeMonth(null); setBusy(true); setError(''); setCustomer(null); setBilling([]); setComplaints([]); setServices([]); setAnswer(null); setAiError(''); setMatches([]); setLoadedNumber('')
    try {
      const number=account.trim().toUpperCase()
      const rows:Row[]=await request('customers/search?'+new URLSearchParams({number,mode}))
      const unique=[...new Map(rows.map(r=>[String(r.INTERNAL_ACCOUNT_NUMBER),r])).values()]
      if(!unique.length) throw new Error('No matching demo account found.')
      if(unique.length>1){setMatches(unique);return}
      await loadAccount(unique[0])
    } catch(err) {setError(err instanceof Error ? err.message : 'Request failed')} finally {setBusy(false)}
  }
  async function loadAccount(match:Row) {
    setBusy(true);setError('');setCustomer(null);setAnswer(null)
    try {
      const id=encodeURIComponent(String(match.INTERNAL_ACCOUNT_NUMBER))
      const [c,b,r,s]=await Promise.all(['customers','billing','complaints','services'].map(p=>request(p+'/'+id)))
      setCustomer(c);setBilling(b);setComplaints(r);setServices(s);setLoadedNumber(String(match.SEARCH_NUMBER));setMatches([])
    } catch(err) {setError(err instanceof Error ? err.message : 'Request failed')} finally {setBusy(false)}
  }
  async function ask(e:FormEvent) {
    e.preventDefault(); if(!customer || !question.trim())return
    setAsking(true);setAnswer(null);setAiError('')
    try {setAnswer(await request('ai/ask',{account_number:customer.ACCOUNT_NUMBER,question:question.trim()}))}
    catch(err){setAiError(err instanceof Error ? err.message : 'AI request failed')} finally{setAsking(false)}
  }
  const panel='rounded-2xl border border-slate-800 bg-slate-900 p-5'
  return <div className="min-h-screen bg-slate-950 text-slate-100 lg:flex">
    <aside className="border-b border-slate-800 bg-slate-900 p-5 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-r">
      <div className="mb-8 flex items-center gap-3"><div className="rounded-xl bg-cyan-500 p-2 text-slate-950"><Bot size={26}/></div><div><h1 className="text-xl font-bold">SmartBill AI</h1><p className="text-xs text-slate-400">Contact center intelligence</p></div></div>
      <p className="mb-3 text-xs tracking-widest text-slate-500">WORKSPACE</p>
      <nav className="flex flex-wrap gap-2 lg:flex-col">{nav.map(({name,icon:Icon})=><button key={name} onClick={()=>setTab(name)} className={'flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm '+(tab===name?'bg-cyan-500/15 text-cyan-300':'text-slate-400 hover:bg-slate-800')}><Icon size={18}/>{name}</button>)}</nav>
      <div className="mt-8 rounded-xl border border-slate-800 p-3"><p className="font-semibold">{val(officer.FULL_NAME)}</p><p className="text-xs text-slate-400">{val(officer.OFFICER_CODE)} · {val(officer.ROLE)}</p><p className="text-xs text-slate-400">{val(officer.DEPARTMENT)}</p><button disabled={logoutBusy} onClick={()=>void logout()} className="mt-3 flex items-center gap-2 text-sm text-cyan-300"><LogOut size={16}/> Sign out</button>{logoutError&&<p role="alert" className="text-xs text-red-300">{logoutError}</p>}</div><div className="mt-8 flex gap-2 text-xs text-slate-500"><PhoneCall size={16}/> Live call assist · Planned</div>
    </aside>
    <main className="min-w-0 flex-1 p-4 md:p-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-cyan-400">Agent workspace</p><h2 className="mt-1 text-3xl font-semibold">{tab}</h2></div><span className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs text-slate-300"><ShieldCheck size={16}/> Synthetic demo · Read only</span></header>
      <form onSubmit={search} className={panel+' mb-5 grid gap-3 md:grid-cols-[auto_1fr_auto] md:items-end'}>
        <label className="text-sm text-slate-400">Search type<select value={mode} disabled={busy||asking} onChange={e=>{setMode(e.target.value);setMatches([])}} className="mt-2 block w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"><option value="auto">Auto</option><option value="account">Account number</option><option value="phone">Telephone number</option></select></label><label className="text-sm text-slate-400">Account / telephone number<input required maxLength={10} pattern={mode==="phone"?"0[0-9]{9}":"([0-9]{10}|[0-9]{9}X)"} value={account} disabled={busy||asking} onChange={e=>{setAccount(e.target.value.toUpperCase());setMatches([])}} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"/></label>
        <button disabled={busy||asking} className="flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 disabled:opacity-50"><Search size={18}/>{busy?'Loading…':'Search'}</button>
      </form>
      {error&&<p role="alert" className="mb-5 rounded-lg border border-red-900 p-4 text-red-300">{error}</p>}
      {matches.length>0&&<section className={panel+' mb-5'}><h3 className="mb-3 font-semibold">Multiple accounts match. Select the correct account.</h3>{matches.map(m=><button disabled={busy} key={String(m.INTERNAL_ACCOUNT_NUMBER)} onClick={()=>void loadAccount(m)} className="mr-2 mb-2 rounded-lg border border-cyan-700 p-3">{val(m.CUSTOMER_ID)} · {val(m.INTERNAL_ACCOUNT_NUMBER)}</button>)}</section>}
      {!customer?<div className={panel+' py-16 text-center text-slate-400'}>{busy?'Retrieving Snowflake records…':'Search a demo account to begin.'}</div>:<>
        <p className="mb-4 text-sm text-slate-400">Loaded account: <strong className="text-cyan-300">{loadedNumber}</strong> · {val(customer.BILL_MONTH)}</p>
        {(tab==='Overview'||tab==='Customer 360')&&<><div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Total payable',money(customer.TOTAL_PAYABLE)],['Arrears',money(customer.ARREARS)],['Active services',val(customer.ACTIVE_SERVICES)],['Open complaints',val(customer.OPEN_SR)]].map(([label,value])=><div className={panel} key={label}><p className="text-sm text-slate-400">{label}</p><p className="mt-3 text-2xl font-semibold">{value}</p></div>)}</div><div className={panel+' mb-5'}><h3 className="mb-3 font-semibold">Account details</h3><DataTable rows={[customer]} columns={['CUSTOMER_ID','CUSTOMER_TYPE','ACCOUNT_STATUS','BILL_STATUS','LAST_PAYMENT_DATE','LAST_PAYMENT_AMOUNT']}/></div></>}
        {(tab==='Overview'||tab==='Billing')&&<section className={panel+' mb-5'}><h3 className="mb-4 font-semibold">Monthly billing comparison</h3><div className="h-64"><ResponsiveContainer width="100%" height="100%"><LineChart data={[...billing].reverse().map(r=>({month:val(r.BILL_MONTH).slice(0,7),payable:Number(r.TOTAL_PAYABLE),charges:Number(r.CHARGES_FOR_PERIOD)}))}><CartesianGrid stroke="#263449" strokeDasharray="3 3"/><XAxis dataKey="month" stroke="#94a3b8"/><YAxis stroke="#94a3b8"/><Tooltip contentStyle={{background:'#0f172a',border:'1px solid #334155'}}/><Line name="Total payable" dataKey="payable" stroke="#22d3ee" strokeWidth={3}/><Line name="Period charges" dataKey="charges" stroke="#a78bfa" strokeWidth={2}/></LineChart></ResponsiveContainer></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-slate-400"><tr>{['Month','Total payable','Bill change','Additional charges','Primary reason','Details'].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{billing.map(r=><tr key={String(r.INVOICE_ID)} className="border-t border-slate-800"><td className="p-3">{val(r.BILL_MONTH)}</td><td className="p-3">{money(r.TOTAL_PAYABLE)}</td><td className="p-3">{money(r.TOTAL_BILL_CHANGE)}</td><td className="p-3"><button className="text-cyan-300 underline" onClick={()=>{setChargeRows([]);setChargeBusy(true);setChargeError('');setChargeMonth(r)}}>{money(Number(r.ADDON_CHARGES??0)+Number(r.USAGE_CHARGES??0))}</button></td><td className="p-3">{val(r.PRIMARY_BILLING_REASON)}</td><td className="p-3"><button className="rounded border border-cyan-700 px-3 py-2" onClick={()=>{setChargeRows([]);setChargeBusy(true);setChargeError('');setChargeMonth(r)}}>View breakdown</button></td></tr>)}</tbody></table></div></section>}
        {tab==='Complaints'&&<section className={panel}><h3 className="mb-3 font-semibold">CRM complaint intelligence</h3><DataTable rows={complaints} columns={['SR_NUMBER','COMPLAINT_CATEGORY','SR_STATUS','DISPUTED_AMOUNT','APPROVED_AMOUNT','POSTED_AMOUNT','RECOMMENDED_ACTION']}/></section>}
        {(tab==='Overview'||tab==='Customer 360'||tab==='Services')&&<section className={panel+' mb-5'}><h3 className="mb-4 font-semibold">Main services</h3><div className="grid gap-3 sm:grid-cols-3">{[{name:'Voice',Icon:PhoneCall},{name:'PEOTV',Icon:Tv},{name:'Broadband',Icon:Wifi}].map(({name,Icon})=>{const records=services.filter(r=>serviceLabel(r.SERVICE_TYPE)===name);return <div key={name} className="rounded-xl border border-slate-700 p-4"><Icon className="mb-3 text-cyan-300"/><h4 className="font-semibold">{name}</h4>{records.length?records.map((r,i)=><p key={i} className={'mt-2 text-sm '+(r.CURRENT_STATUS==='ACTIVE'?'text-emerald-300':'text-amber-300')}>{val(r.CURRENT_STATUS)}</p>):<p className="mt-2 text-sm text-slate-400">Not recorded</p>}</div>})}</div></section>}
        {tab==='Services'&&<section className={panel}><h3 className="mb-3 font-semibold">Service and reconnection eligibility</h3><p className="mb-3 text-sm text-amber-300">Demo policy only. No service actions are performed.</p><DataTable rows={services} columns={['SERVICE_TYPE','CURRENT_STATUS','ELIGIBILITY_STATUS','REMAINING_COOLDOWN_DAYS','NEXT_ELIGIBLE_DATE','REQUIRES_APPROVAL']}/></section>}
        {(tab==='Overview'||tab==='AI Copilot')&&<section className={panel}><h3 className="mb-3 flex items-center gap-2 font-semibold"><Bot className="text-cyan-400"/> SmartBill AI Copilot</h3><p className="mb-4 text-sm text-slate-400">Ask about the loaded demo account. Verify AI explanations before advising customers.</p><form onSubmit={ask} className="flex gap-2"><input required maxLength={500} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Why has my bill increased?" className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 p-3"/><button aria-label="Ask AI" disabled={asking||busy||!question.trim()} className="rounded-lg bg-cyan-400 px-4 text-slate-950 disabled:opacity-50"><Send size={18}/></button></form>{asking&&<p className="mt-4 text-slate-400">Analyzing account evidence…</p>}{aiError&&<p role="alert" className="mt-4 text-red-300">{aiError}</p>}{answer&&<div className="mt-4 rounded-xl bg-slate-950 p-4"><p className="mb-2 text-xs text-cyan-300">{val(answer.SELECTED_AGENT??answer.selected_agent)} · {val(answer.status??answer.STATUS)}</p><p className="whitespace-pre-wrap text-sm leading-relaxed">{typeof (answer.ai_response??answer.AI_RESPONSE)==='string'?String(answer.ai_response??answer.AI_RESPONSE).replace(/\bFIBER\b/g,'Broadband'):JSON.stringify(answer.ai_response??answer.AI_RESPONSE??answer,null,2)}</p></div>}</section>}
      </>}
      {chargeMonth&&<div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4" onClick={()=>setChargeMonth(null)}><section role="dialog" aria-modal="true" aria-label="Invoice charge breakdown" onClick={e=>e.stopPropagation()} className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5"><header className="flex items-center justify-between gap-4"><div><h3 className="text-xl font-semibold">Invoice charge breakdown</h3><p className="text-sm text-slate-400">{val(chargeMonth.BILL_MONTH)} · Synthetic demo</p></div><button autoFocus className="rounded border border-slate-600 px-3 py-2" onClick={()=>setChargeMonth(null)}>Close</button></header><div className="my-4 grid gap-3 sm:grid-cols-2"><div>Usage / other services (source category): <strong>{money(chargeMonth.USAGE_CHARGES)}</strong></div><div>Add-ons: <strong>{money(chargeMonth.ADDON_CHARGES)}</strong></div></div>{chargeBusy?<p>Loading invoice details…</p>:chargeError?<p role="alert" className="text-red-300">{chargeError}</p>:chargeRows.length===0?<p>No itemized records available.</p>:<div className="space-y-3">{chargeRows.map(r=><div key={String(r.DETAIL_ID)} className="rounded-xl border border-slate-700 p-3"><div className="flex justify-between gap-3"><strong>{chargeLabel(r.DISPLAY_CHARGE_NAME??r.PACKAGE_NAME??r.CHARGE_DESCRIPTION)}</strong><strong>{money(r.CHARGE_CATEGORY==='TAX'?r.TOTAL_AMOUNT:r.CHARGE_AMOUNT)}</strong></div><p className="text-sm text-slate-400">{r.DISPLAY_CHARGE_CATEGORY==='ECHANNELING'?'Other billable charges · eChanneling':val(r.DISPLAY_CHARGE_CATEGORY??r.CHARGE_CATEGORY)}</p>{r.PACKAGE_NAME!=null?<div className="mt-2 text-sm"><p>{val(r.DATA_GB)} GB per bundle · {val(r.VALIDITY_DAYS)} days</p><p>Demo allocation: {val(r.DEMO_PACKAGE_UNITS)} × {money(r.PUBLISHED_PRICE)} (demo catalogue unit price)</p><p className="text-amber-300">Illustrative package allocation, not a real subscription.</p><a className="text-cyan-300 underline" href={String(r.SOURCE_URL)} target="_blank" rel="noreferrer">SLT official package reference</a></div>:r.CHARGE_CATEGORY==='ADDON'?<p className="text-sm">Specific package not recorded.</p>:null}<TransactionDetails row={r}/></div>)}</div>}<p className="mt-4 text-xs text-slate-400">Invoice amounts are synthetic. Tax and arrears are separate from additional charges.</p></section></div>}
    </main>
  </div>
}
export default App
