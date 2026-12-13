const labels = { car: 'Car', van: 'Van / minibus', motorcycle: 'Motorcycle' }

export default function VehiclePreview({ type = 'car', make = '', model = '', seats = 1 }) {
  const name = [make, model].filter(Boolean).join(' ') || labels[type] || labels.car
  return <div className={`vehicle-preview vehicle-preview--${type}`} role="img" aria-label={`${name}, ${seats} passenger seat${seats === 1 ? '' : 's'}`}>
    <svg viewBox="0 0 140 72" aria-hidden="true">
      {type === 'van' ? <><path d="M27 11h63q9 0 14 9l15 20v17H20V19q0-8 7-8Z" /><path className="vehicle-glass" d="M31 17h56v18H27V21q0-4 4-4Zm63 1q4 1 7 6l8 11H94V18Z" /><rect x="32" y="43" width="72" height="7" rx="3" /></>
        : type === 'motorcycle' ? <><circle cx="37" cy="49" r="12" /><circle cx="105" cy="49" r="12" /><path d="m37 49 20-22 14 22h34L89 29H69l-8-8H49l9 8-21 20Zm36-22h20l12 22" /><path className="vehicle-detail" d="M66 24h16m-22 7 16 18" /></>
          : <><path d="M20 44 28 26q3-7 12-8l24-3 24 3q8 1 12 8l9 18 7 3v12H15V47l5-3Z" /><path className="vehicle-glass" d="m36 25 27-4 1 17H28l6-11q1-2 2-2Zm32-4 18 3q5 1 7 5l5 9H68V21Z" /><rect x="36" y="43" width="67" height="7" rx="3" /></>}
      <circle className="vehicle-wheel" cx={type === 'motorcycle' ? 37 : 36} cy="58" r={type === 'motorcycle' ? 7 : 8} /><circle className="vehicle-wheel" cx={type === 'motorcycle' ? 105 : 104} cy="58" r={type === 'motorcycle' ? 7 : 8} />
    </svg>
    <div className="vehicle-preview__meta"><strong>{name}</strong><span>{seats} passenger seat{seats === 1 ? '' : 's'}</span></div>
    <div className="vehicle-preview__seats" aria-hidden="true">{Array.from({ length: seats }, (_, index) => <span key={index}>{index + 1}</span>)}</div>
  </div>
}
