import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminOverview,listAdminRides } from '../api/admin.js'
import { listDriverApplications } from '../api/driverApplications.js'
import Icon from '../components/Icon.jsx'

const metrics=[['users','users','People in RoadMates','/admin/users'],['active_users','check','Active accounts','/admin/users'],['drivers','car','Verified drivers','/admin/applications'],['pending_applications','shield','Applications to review','/admin/applications'],['published_rides','road','Published rides','/admin/rides'],['completed_rides','check','Completed rides','/admin/rides']]

export default function AdminDashboardPage() {
  const [overview,setOverview]=useState(null); const [applications,setApplications]=useState([]); const [rides,setRides]=useState([]); const [loading,setLoading]=useState(true); const [error,setError]=useState(''); const [retry,setRetry]=useState(0)
  useEffect(()=>{
    const controller=new AbortController(); setLoading(true); setError('')
    Promise.all([getAdminOverview({signal:controller.signal}),listDriverApplications('pending',0,{signal:controller.signal}),listAdminRides('published',5,0,{signal:controller.signal})])
      .then(([stats,apps,rideResult])=>{if(!controller.signal.aborted){setOverview(stats);setApplications(apps.applications.slice(0,5));setRides(rideResult.rides)}})
      .catch(err=>{if(err.name!=='AbortError')setError(err.message||'Could not load the dashboard.')})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return ()=>controller.abort()
  },[retry])
  return <>
    <div className="admin-page-heading"><div><span className="eyebrow">OVERVIEW</span><h1>Platform overview</h1><p>Here is what is happening across RoadMates.</p></div><span className="admin-date">{new Intl.DateTimeFormat(undefined,{dateStyle:'full'}).format(new Date())}</span></div>
    {error&&<div className="admin-alert" role="alert">{error}<button onClick={()=>setRetry(v=>v+1)}>Reload</button></div>}
    <section className="admin-metrics" aria-label="Platform overview" aria-busy={loading}>
      {metrics.map(([key,icon,label,to])=><Link className="admin-metric" to={to} key={key}><span className="admin-metric-icon"><Icon name={icon} size={20}/></span><span className="admin-metric-value">{loading?'—':overview?.[key]??0}</span><span className="admin-metric-label">{label}</span></Link>)}
    </section>
    <div className="admin-dashboard-grid">
      <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Driver applications</h2><p>Pending identity and vehicle reviews</p></div><Link to="/admin/applications">All applications<Icon name="chevron" size={15}/></Link></div>
        {loading?<p className="admin-table-loading">Loading…</p>:applications.length?<div className="admin-compact-list">{applications.map(app=><Link to={`/admin/applications/${app.id}`} className="admin-compact-row" key={app.id}><span className="admin-person-mark">{app.first_name?.[0]}{app.last_name?.[0]}</span><span className="admin-compact-main"><strong>{app.first_name} {app.last_name}</strong><small>{app.car_make} {app.car_model} · {app.car_plate}</small></span><span className="badge pending">Review</span><Icon name="chevron" size={16}/></Link>)}</div>:<p className="admin-empty-inline">No applications waiting for review.</p>}
      </section>
      <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Published rides</h2><p>Currently listed for passengers</p></div><Link to="/admin/rides">All rides<Icon name="chevron" size={15}/></Link></div>
        {loading?<p className="admin-table-loading">Loading…</p>:rides.length?<div className="admin-compact-list">{rides.map(ride=><div className="admin-compact-row" key={ride.id}><span className="admin-ride-mark"><Icon name="car" size={18}/></span><span className="admin-compact-main"><strong>{ride.from_district.name_az} to {ride.to_district.name_az}</strong><small>{ride.driver.first_name} {ride.driver.last_name} · {ride.vehicle_make} {ride.vehicle_model}</small></span><span className="admin-ride-seats">{ride.seats_available}/{ride.seats_total} seats</span></div>)}</div>:<p className="admin-empty-inline">No published rides right now.</p>}
      </section>
    </div>
    <section className="admin-quick-actions"><h2>Quick actions</h2><div><Link to="/admin/applications"><Icon name="shield" size={19}/>Review driver applications<Icon name="arrow" size={16}/></Link><Link to="/admin/users"><Icon name="users" size={19}/>Find or manage an account<Icon name="arrow" size={16}/></Link><Link to="/admin/rides"><Icon name="car" size={19}/>Review published rides<Icon name="arrow" size={16}/></Link></div></section>
  </>
}
