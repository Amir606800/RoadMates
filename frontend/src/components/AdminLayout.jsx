import { useEffect,useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from './Icon.jsx'

const links=[['Overview','road','/admin'],['Driver applications','shield','/admin/applications'],['People','users','/admin/users'],['Rides','car','/admin/rides']]

export default function AdminLayout() {
  const auth=useAuth(); const navigate=useNavigate(); const [error,setError]=useState(''); const [loggingOut,setLoggingOut]=useState(false)
  useEffect(()=>{document.title='Admin console · RoadMates'},[])
  async function signOut() {
    if(loggingOut) return
    setLoggingOut(true); setError('')
    try { await auth.logout(); navigate('/admin/login',{replace:true}) }
    catch(err) { setError(err.message||'Could not sign out. Please try again.') }
    finally { setLoggingOut(false) }
  }
  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <Link className="admin-brand" to="/admin"><span className="brand-mark"><Icon name="road" size={21}/></span><span>RoadMates<small>ADMIN CONSOLE</small></span></Link>
      <p className="admin-nav-label">WORKSPACE</p>
      <nav className="admin-nav" aria-label="Administration">
        {links.map(([label,icon,to])=><NavLink end={to==='/admin'} to={to} key={to} className={({isActive})=>`admin-nav-link ${isActive?'active':''}`}><Icon name={icon} size={18}/><span>{label}</span></NavLink>)}
      </nav>
      <div className="admin-sidebar-bottom"><div className="admin-session"><span className="admin-avatar">{auth.user.first_name?.[0]||'A'}</span><span><strong>{auth.user.first_name} {auth.user.last_name}</strong><small>Administrator</small></span></div><button className="admin-signout" onClick={signOut} disabled={loggingOut}><Icon name="logout" size={17}/>{loggingOut?'Signing out…':'Sign out'}</button>{error&&<p className="field-error" role="alert">{error}</p>}</div>
    </aside>
    <main className="admin-main" id="admin-content"><header className="admin-topbar"><div><span>RoadMates</span><b>/</b><strong>Administration</strong></div><span className="admin-status"><i/>System workspace</span></header><div className="admin-content"><Outlet/></div></main>
  </div>
}
