import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { SessionLoading } from '../components/RequireAuth.jsx'
import Field from '../components/Field.jsx'
import Icon from '../components/Icon.jsx'

export default function AdminLoginPage() {
  const auth=useAuth()
  const navigate=useNavigate()
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [message,setMessage]=useState('')
  const [submitting,setSubmitting]=useState(false)
  if(auth.status==='loading') return <SessionLoading />
  if(auth.user?.roles.includes('admin')) return <Navigate to="/admin" replace />

  async function submit(event) {
    event.preventDefault()
    if(submitting) return
    setSubmitting(true); setMessage('')
    try {
      const session=await auth.login({email:email.trim().toLowerCase(),password})
      if(!session.user.roles.includes('admin')) {
        await auth.logout().catch(()=>{})
        setMessage('This account does not have administrator access.')
        return
      }
      navigate('/admin',{replace:true})
    } catch(error) { setMessage(error.message||'We could not sign in. Please try again.') }
    finally { setSubmitting(false) }
  }

  return <main className="admin-login-page">
    <section className="admin-login-brand"><Link className="brand" to="/admin/login"><span className="brand-mark"><Icon name="road" size={22}/></span>RoadMates</Link><span className="admin-login-kicker">ADMINISTRATION</span></section>
    <section className="admin-login-card">
      <div className="admin-login-icon"><Icon name="shield" size={26}/></div>
      <p className="eyebrow">ROADMATES OPERATIONS</p>
      <h1>Admin sign in</h1>
      <p className="admin-login-copy">Manage driver verification, accounts, and rides from your workspace.</p>
      <form className="stack" onSubmit={submit}>
        <Field id="admin-login-email" label="Work email"><input id="admin-login-email" type="email" autoComplete="username" autoCapitalize="none" spellCheck="false" value={email} onChange={(event)=>setEmail(event.target.value)} required maxLength={254}/></Field>
        <Field id="admin-login-password" label="Password"><input id="admin-login-password" type="password" autoComplete="current-password" value={password} onChange={(event)=>setPassword(event.target.value)} required maxLength={72}/></Field>
        {message&&<p className="field-error" role="alert">{message}</p>}
        <button className="button admin-login-submit" disabled={submitting}>{submitting?'Signing in…':'Sign in to dashboard'}<Icon name="arrow" size={18}/></button>
      </form>
      <Link className="admin-login-back" to="/login">Back to RoadMates</Link>
    </section>
    <p className="admin-login-foot">Administrator accounts are provisioned by the RoadMates team.</p>
  </main>
}
