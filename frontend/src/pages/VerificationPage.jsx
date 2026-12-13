import { useState } from 'react'
import { Link } from 'react-router-dom'
import { applyToDrive } from '../api/driverApplications.js'
import { buildDriverApplication } from '../api/driverApplicationPayload.js'
import { useApp } from '../context/AppContext.jsx'
import { validateVerification } from '../utils/validation.js'
import Field from '../components/Field.jsx'
import Icon from '../components/Icon.jsx'
import VerificationStatus from '../components/VerificationStatus.jsx'

const carMakes = ['Acura', 'Alfa Romeo', 'Aston Martin', 'Audi', 'BAIC', 'Bentley', 'BMW', 'BYD', 'Cadillac', 'Changan', 'Chery', 'Chevrolet', 'Chrysler', 'Citroën', 'Dacia', 'Daewoo', 'Daihatsu', 'Dodge', 'Dongfeng', 'Ducati', 'Ferrari', 'Fiat', 'Ford', 'Geely', 'Genesis', 'GMC', 'Great Wall', 'Harley-Davidson', 'Haval', 'Honda', 'Hyundai', 'Infiniti', 'Isuzu', 'JAC', 'Jaguar', 'Jeep', 'Kawasaki', 'Kia', 'KTM', 'Lamborghini', 'Land Rover', 'Lexus', 'Lincoln', 'Maserati', 'Mazda', 'Mercedes-Benz', 'Mini', 'Mitsubishi', 'Nissan', 'Opel', 'Peugeot', 'Porsche', 'Renault', 'Rolls-Royce', 'Royal Enfield', 'Skoda', 'Subaru', 'Suzuki', 'Tesla', 'Toyota', 'Triumph', 'Vespa', 'Volkswagen', 'Volvo', 'Yamaha', 'Other']
const carColors = ['Beige', 'Black', 'Blue', 'Brown', 'Gold', 'Gray', 'Green', 'Maroon', 'Orange', 'Red', 'Silver', 'White', 'Yellow', 'Other']

function ApplicationForm() {
  const { user, application, acceptApplication, reloadApplication } = useApp()
  const [values, setValues] = useState(() => ({ phone: application?.contact_phone || user.phone, name: application?.first_name || user.name, surname: application?.last_name || user.surname, pin: '', ...user.car }))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  function change(event) { setValues({ ...values, [event.target.name]: event.target.value }); setErrors({ ...errors, [event.target.name]: '' }) }
  async function submit(event) {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validateVerification(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) { document.getElementById(`verify-${Object.keys(nextErrors)[0]}`)?.focus(); return }
    const payload = buildDriverApplication(values)
    setValues((current) => ({ ...current, pin: '' }))
    setSubmitting(true); setError('')
    try { acceptApplication(await applyToDrive(payload)) }
    catch (err) {
      setError(err.message || 'We could not submit your application. Please re-enter your PIN and try again.')
      if (err.status === 409) await reloadApplication().catch(() => {})
    } finally { setSubmitting(false) }
  }
  function field(name, label, props = {}) {
    return <Field id={`verify-${name}`} name={name} label={label} value={values[name]} error={errors[name]} onChange={change} disabled={submitting} required {...props} />
  }
  return <form className="stack verification-form" noValidate onSubmit={submit}>
    <section className="card stack"><div className="form-section-title"><span>01</span><div><h2>About you</h2><p>All fields are required.</p></div></div>
      {field('phone', 'Contact phone', { type: 'tel', autoComplete: 'tel', placeholder: '+994 50 000 00 00', maxLength: 25 })}
      <div className="form-grid">{field('name', 'Name', { autoComplete: 'given-name', maxLength: 60 })}{field('surname', 'Surname', { autoComplete: 'family-name', maxLength: 60 })}</div>
      {field('pin', 'Personal identification number (FIN)', { type: 'password', autoComplete: 'off', autoCapitalize: 'characters', spellCheck: false, maxLength: 7, placeholder: '7 letters and numbers', hint: 'FINs are checked against other accounts and encrypted for administrator review.' })}
    </section>
    <section className="card stack"><div className="form-section-title"><span>02</span><div><h2>Your vehicle</h2><p>Tell passengers what to expect when they meet you.</p></div></div>
      <div className="form-grid"><Field id="verify-brand" label="Brand" error={errors.brand}><select id="verify-brand" name="brand" value={values.brand} onChange={change} disabled={submitting} required><option value="">Choose a brand</option>{carMakes.map((make) => <option key={make}>{make}</option>)}</select></Field>{field('model', 'Model', { placeholder: 'Corolla', maxLength: 50 })}</div>
      <div className="form-grid"><Field id="verify-vehicleType" label="Vehicle type" error={errors.vehicleType}><select id="verify-vehicleType" name="vehicleType" value={values.vehicleType} onChange={change} disabled={submitting} required><option value="car">Car (1–5 passenger seats)</option><option value="van">Van / minibus (1–8 passenger seats)</option><option value="motorcycle">Motorcycle (1–2 passenger seats)</option></select></Field>{field('year', 'Year', { type: 'number', min: 1980, max: new Date().getFullYear() + 1, inputMode: 'numeric' })}</div>
      <div className="form-grid"><Field id="verify-color" label="Color" error={errors.color}><select id="verify-color" name="color" value={values.color} onChange={change} disabled={submitting} required><option value="">Choose a color</option>{carColors.map((color) => <option key={color}>{color}</option>)}</select></Field>{field('seats', 'Passenger seats', { type: 'number', min: 1, max: values.vehicleType === 'van' ? 8 : values.vehicleType === 'motorcycle' ? 2 : 5, inputMode: 'numeric', hint: 'Seats available to passengers, excluding the driver.' })}</div>
      {field('plate', 'Azerbaijani plate number', { placeholder: '10-AA-123', maxLength: 9, autoCapitalize: 'characters', hint: 'Format: two digits, two letters, three digits.' })}
    </section>
    {error && <p className="field-error" role="alert">{error}</p>}
    <button className="button full-width" disabled={submitting}>{submitting ? 'Submitting application…' : 'Submit for verification'}<Icon name="arrow" size={18} /></button>
  </form>
}

export default function VerificationPage() {
  const { user, application, applicationStatus, applicationError, reloadApplication, isVerified, setRole } = useApp()
  const [checking, setChecking] = useState(false)
  async function check() { setChecking(true); try { await reloadApplication() } catch {} finally { setChecking(false) } }
  const canApply = !isVerified && (!application || application.status === 'rejected')
  return <>
    <Link to="/profile" className="back-link"><Icon name="arrowLeft" size={17} />Your profile</Link>
    <section className="page-intro"><span className="eyebrow">TAKE THE WHEEL</span><h1>Good drives.<br />Start with trust.</h1><p>A few details help us keep every journey safe.</p></section>
    {applicationStatus === 'loading' ? <div className="card" role="status">Checking your application…</div> : <>
      {applicationStatus === 'error' ? <div className="card stack"><p className="field-error" role="alert">{applicationError}</p><button className="button button-secondary" disabled={checking} onClick={check}>Try again</button></div> : <>
        <VerificationStatus verification={user.verification} />
        {canApply ? <ApplicationForm key={application?.id || user.id} /> : <div className="stack verification-form">
          {application && <section className="card stack"><h2>Your application</h2><p>{application.first_name} {application.last_name}</p><p className="text-sm muted">{application.contact_phone}</p><p>{application.car_color} {application.car_make} {application.car_model} · {application.car_year}</p><p className="text-sm muted">{application.vehicle_type} · {application.car_plate} · {application.seats} passenger seats</p></section>}
          {isVerified ? <Link className="button full-width" to="/driver/drives" onClick={() => setRole('driver')}>Manage your drives<Icon name="arrow" size={18} /></Link> : <><p className="field-hint">Your status updates automatically. Driver access unlocks after approval.</p><button className="button button-secondary full-width" onClick={check} disabled={checking}>{checking ? 'Checking…' : 'Check application status'}</button></>}
        </div>}
      </>}
    </>}
  </>
}
