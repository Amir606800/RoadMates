import { useEffect, useState } from 'react'
import { listAdminUsers,setAdminUserActive } from '../api/admin.js'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from '../components/Icon.jsx'

const pageSize=50
export default function AdminUsersPage() {
  const {user:me}=useAuth(); const [query,setQuery]=useState(''); const [search,setSearch]=useState(''); const [role,setRole]=useState(''); const [active,setActive]=useState(''); const [offset,setOffset]=useState(0); const [result,setResult]=useState(null); const [loading,setLoading]=useState(true); const [error,setError]=useState(''); const [retry,setRetry]=useState(0); const [busy,setBusy]=useState('')
  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError('')
    listAdminUsers({q:search,role,active,limit:pageSize,offset},{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setResult(data)}).catch(err=>{if(err.name!=='AbortError')setError(err.message||'Could not load accounts.')}).finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return ()=>controller.abort()
  },[search,role,active,offset,retry])
  async function toggle(account) {
    const action=account.is_active?'deactivate':'reactivate'
    if(!window.confirm(`${action[0].toUpperCase()+action.slice(1)} ${account.first_name} ${account.last_name}'s account?`))return
    setBusy(account.id);setError('')
    try { const updated=await setAdminUserActive(account.id,!account.is_active);setResult(current=>({...current,users:current.users.map(u=>u.id===updated.id?updated:u)})) }
    catch(err) { setError(err.message||'Could not update this account.');setRetry(v=>v+1) }
    finally { setBusy('') }
  }
  function submit(event){event.preventDefault();setOffset(0);setSearch(query.trim())}
  const users=result?.users||[]
  return <>
    <div className="admin-page-heading"><div><span className="eyebrow">PEOPLE</span><h1>Accounts</h1><p>Find users, review their roles, and manage account access.</p></div><span className="admin-count-pill">{result?.pagination?.has_more?'50+':result?.users?.length??0} on this page</span></div>
    <section className="admin-panel admin-data-panel">
      <form className="admin-filter-bar" onSubmit={submit}><label className="admin-search"><Icon name="search" size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, email, or phone" aria-label="Search name, email, or phone"/></label><select value={role} onChange={e=>{setRole(e.target.value);setOffset(0)}} aria-label="Filter by role"><option value="">All roles</option><option value="client">Client</option><option value="driver">Driver</option><option value="admin">Admin</option></select><select value={active} onChange={e=>{setActive(e.target.value);setOffset(0)}} aria-label="Filter by account status"><option value="">All accounts</option><option value="true">Active</option><option value="false">Deactivated</option></select><button className="button" type="submit">Search</button></form>
      {error&&<div className="admin-alert" role="alert">{error}<button onClick={()=>setRetry(v=>v+1)}>Try again</button></div>}
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Person</th><th>Role</th><th>Joined</th><th>Status</th><th><span className="sr-only">Account actions</span></th></tr></thead><tbody>
        {loading?<tr><td colSpan="5" className="admin-table-loading">Loading accounts…</td></tr>:users.length?users.map(account=><tr key={account.id}><td><span className="admin-table-person"><span className="admin-person-mark">{account.first_name?.[0]}{account.last_name?.[0]}</span><span><strong>{account.first_name} {account.last_name}</strong><small>{account.email} · {account.phone||'No phone'}</small></span></span></td><td><span className="admin-role-list">{account.roles.map(value=><span className={`admin-role admin-role--${value}`} key={value}>{value}</span>)}</span></td><td>{new Date(account.created_at).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})}</td><td><span className={`admin-state ${account.is_active?'active':'inactive'}`}><i/>{account.is_active?'Active':'Deactivated'}</span></td><td className="admin-actions"><button className={account.is_active?'admin-action-button danger':'admin-action-button'} disabled={busy===account.id||account.id===me.id} title={account.id===me.id?'You cannot change your own account here':undefined} onClick={()=>toggle(account)}>{busy===account.id?'Saving…':account.is_active?'Deactivate':'Reactivate'}</button></td></tr>):<tr><td colSpan="5" className="admin-table-empty">No accounts match these filters.</td></tr>}
      </tbody></table></div>
      <div className="admin-pagination"><span>Showing {users.length?offset+1:0}–{offset+users.length} accounts</span><div><button className="button button-secondary" disabled={offset===0||loading} onClick={()=>setOffset(v=>Math.max(0,v-pageSize))}>Previous</button><button className="button button-secondary" disabled={!result?.pagination.has_more||loading} onClick={()=>setOffset(v=>v+pageSize)}>Next</button></div></div>
    </section>
  </>
}
