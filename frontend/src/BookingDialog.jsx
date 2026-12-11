// EVENTIX DEMO CHECKOUT V1 — no real payment processing or financial credentials.
import { useRef, useState } from 'react'
import { Ticket, X, Plus, Minus, MapPin, ArrowRight, ShieldCheck, ArrowLeft, Smartphone, CreditCard, Landmark, LoaderCircle } from 'lucide-react'
import './demo-checkout.css'

const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2
}).format(value)
const methods = [
  { id: 'upi', label: 'UPI', detail: 'Sample UPI address', Icon: Smartphone },
  { id: 'card', label: 'Card', detail: 'Fictional test card', Icon: CreditCard },
  { id: 'bank', label: 'Net banking', detail: 'Simulated bank', Icon: Landmark }
]
const fixtures = {
  upi: [['Sample UPI ID', 'eventix@demo (fictional)']],
  card: [['Sample cardholder', 'EVENTIX DEMO'], ['Sample card', 'DEMO •••• 4242'], ['Sample expiry', 'MM/YY (demo)'], ['Sample security code', 'Not required']],
  bank: [['Sample bank', 'EVENTIX Test Bank'], ['Sample account', 'DEMO-ACCOUNT']]
}

export default function BookingDialog({ event, onConfirm, onClose }) {
  const [quantity, setQuantity] = useState(1)
  const [step, setStep] = useState('tickets')
  const [method, setMethod] = useState('upi')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const unavailable = event.seats_available < 1 || new Date(event.date_time).getTime() <= Date.now()
  const invalid = unavailable || quantity < 1 || quantity > event.seats_available
  const total = Math.round(event.ticket_price * 100) * quantity / 100

  async function confirm() {
    if (pending.current || invalid || step !== 'payment') return
    pending.current = true
    setLoading(true)
    setError('')
    try {
      // The existing API is authoritative for seat availability and booking price.
      // Only ticket quantity is sent, never the simulated payment details.
      await onConfirm(quantity)
    } catch (err) {
      setError(err.message || 'Booking failed')
    } finally {
      pending.current = false
      setLoading(false)
    }
  }

  return (
    <div className="demo-checkout-backdrop">
      <section role="dialog" aria-modal="true" aria-label="Ticket checkout" className="demo-checkout">
        <header className="demo-checkout-header">
          <div><span className="demo-kicker">EVENTIX / ACCESS PASS</span><h2>{step === 'tickets' ? 'Reserve your tickets' : 'Demo payment'}</h2></div>
          <button type="button" aria-label="Close checkout" disabled={loading} onClick={onClose} className="demo-icon"><X size={20}/></button>
        </header>
        <div className="demo-steps" aria-label="Checkout progress"><span aria-current={step === 'tickets' ? 'step' : undefined}>01 Tickets</span><span aria-current={step === 'payment' ? 'step' : undefined}>02 Demo payment</span><span>03 Confirmation</span></div>
        <div className="demo-pass">
          <Ticket className="demo-pass-icon" size={130} strokeWidth={.7} aria-hidden="true"/>
          <span className="demo-kicker">{event.category}</span>
          <h3>{event.name}</h3>
          <p><MapPin size={16}/> {event.venue}</p>
          <p>{new Date(event.date_time).toLocaleString('en-IN')}</p>
          <p className="demo-green">{event.seats_available} seats available</p>
        </div>
        {step === 'tickets' ? <div className="demo-quantity">
          <div><strong>General admission</strong><p>{money(event.ticket_price)} per ticket</p></div>
          <div className="demo-counter">
            <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1 || loading} onClick={() => setQuantity(q => q - 1)} className="demo-icon"><Minus size={18}/></button>
            <strong>{quantity}</strong>
            <button type="button" aria-label="Increase quantity" disabled={quantity >= event.seats_available || loading || unavailable} onClick={() => setQuantity(q => q + 1)} className="demo-icon"><Plus size={18}/></button>
          </div>
        </div> : <div className="demo-payment-stage">
          <div className="demo-notice"><ShieldCheck size={20}/><div><strong>DEMO MODE — No real money</strong><p>Choose fictional payment details below. Never enter real card, UPI, PIN or bank information.</p></div></div>
          <fieldset disabled={loading} className="demo-methods"><legend>Select payment method</legend>
            {methods.map(({id,label,detail,Icon}) => <label key={id} className="demo-method"><input type="radio" name="demo-method" value={id} checked={method === id} onChange={() => {setMethod(id);setError('')}}/><Icon size={21}/><span><strong>{label}</strong><small>{detail}</small></span></label>)}
          </fieldset>
          <div className="demo-fields" key={method}>
            {fixtures[method].map(([label,value]) => <label key={label}>{label}<input value={value} readOnly aria-label={label}/></label>)}
          </div>
          <p className="demo-muted">Sample details are pre-filled. No payment information is collected or stored.</p>
        </div>}
        <div className="demo-total"><div><span>{quantity} x {money(event.ticket_price)}</span><strong>Total amount</strong></div><strong data-testid="ticket-total">{money(total)}</strong></div>
        {error && <p role="alert" className="demo-error">{error}</p>}
        {step === 'tickets' ? <button type="button" className="demo-primary" disabled={invalid || loading} onClick={() => {setStep('payment');setError('')}}>Continue to demo payment <ArrowRight size={20}/></button> : <>
          <button type="button" className="demo-primary" disabled={invalid || loading} onClick={confirm}>{loading ? 'Completing demo booking...' : 'Confirm booking — demo payment'} {loading ? <LoaderCircle className="demo-spin" size={20}/> : <ArrowRight size={20}/>}</button>
          <button type="button" className="demo-back" disabled={loading} onClick={() => {setStep('tickets');setError('')}}><ArrowLeft size={16}/> Back to tickets</button>
        </>}
        <p className="demo-footer"><ShieldCheck size={16}/> Simulation only · No money will be charged</p>
      </section>
    </div>
  )
}
