import axios from 'axios'
import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { createClient, updateClient } from '../api/clients'
import type { ClientRecord, ClientStatus, CreateClientPayload } from '../api/clients'
import { CLIENT_STATUSES } from '../api/clients'
import { useToast } from '../context/ToastContext'

type Props = {
  open: boolean
  client?: ClientRecord | null
  onClose: () => void
  onSaved: () => void
}

type FormValues = {
  clientName: string
  organizationName: string
  location: string
  businessType: string
  phone: string
  pincode: string
  budget: string
  amount: string
  status: ClientStatus
  timeline: string
  description: string
}

type FormErrors = Partial<Record<keyof FormValues, string>>

const INITIAL: FormValues = {
  clientName: '',
  organizationName: '',
  location: '',
  businessType: '',
  phone: '',
  pincode: '',
  budget: '',
  amount: '',
  status: 'Proposed',
  timeline: '',
  description: '',
}

function validate(_v: FormValues): FormErrors {
  return {}
}

export default function ClientDrawer({ open, client, onClose, onSaved }: Props) {
  const { showToast } = useToast()
  const isEdit = !!client

  const [values, setValues] = useState<FormValues>(INITIAL)
  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      if (client) {
        setValues({
          clientName: client.clientName,
          organizationName: client.organizationName,
          location: client.location,
          businessType: client.businessType,
          phone: client.phone,
          pincode: client.pincode,
          budget: String(client.budget),
          amount: String(client.amount),
          status: client.status,
          timeline: client.timeline,
          description: client.description || '',
        })
      } else {
        setValues(INITIAL)
      }
      setErrors({})
      setTouched({})
    }
  }, [open, client])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const key = e.target.name as keyof FormValues
    const val = e.target.value
    setValues((prev) => ({ ...prev, [key]: val }))
    if (touched[key]) {
      const errs = validate({ ...values, [key]: val })
      setErrors((prev) => ({ ...prev, [key]: errs[key] }))
    }
  }

  function handleBlur(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const key = e.target.name as keyof FormValues
    setTouched((prev) => ({ ...prev, [key]: true }))
    const errs = validate(values)
    setErrors((prev) => ({ ...prev, [key]: errs[key] }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(Object.fromEntries(Object.keys(INITIAL).map((k) => [k, true])))
    const errs = validate(values)
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setIsSubmitting(true)
    try {
      const payload: CreateClientPayload = {
        clientName: values.clientName.trim(),
        organizationName: values.organizationName.trim(),
        location: values.location.trim(),
        businessType: values.businessType.trim(),
        phone: values.phone.trim(),
        pincode: values.pincode.trim(),
        budget: Number(values.budget),
        amount: Number(values.amount),
        status: values.status,
        timeline: values.timeline.trim(),
        description: values.description.trim() || undefined,
      }
      if (isEdit && client) {
        await updateClient(client._id, payload)
        showToast('Lead updated successfully.', 'success')
      } else {
        await createClient(payload)
        showToast('Lead created successfully.', 'success')
      }
      onSaved()
      onClose()
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string })?.message ?? `Failed to ${isEdit ? 'update' : 'create'} lead.`
        showToast(msg, 'error')
      } else {
        showToast('An unexpected error occurred.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!open) return null

  function field(id: keyof FormValues, label: string, type = 'text', placeholder = '') {
    return (
      <div className="brutal-field">
        <label className="brutal-label" htmlFor={id}>{label}</label>
        <input
          id={id} name={id} type={type}
          className={`brutal-input${touched[id] && errors[id] ? ' brutal-input--error' : ''}`}
          value={values[id]} onChange={handleChange} onBlur={handleBlur}
          placeholder={placeholder} disabled={isSubmitting}
        />
        {touched[id] && errors[id] && <span className="brutal-error-msg" role="alert">{errors[id]}</span>}
      </div>
    )
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="client-drawer-title">
        <div className="drawer__header">
          <h2 id="client-drawer-title" className="drawer__title">{isEdit ? 'Edit Lead' : 'New Lead'}</h2>
          <button className="drawer__close" onClick={onClose} aria-label="Close" disabled={isSubmitting}>✕</button>
        </div>
        <form className="drawer__body" onSubmit={handleSubmit} noValidate>
          <div className="drawer__fields">
            {field('clientName', 'Client Name', 'text', 'e.g. Rajesh Kumar')}

            <div className="brutal-row brutal-row--2col">
              {field('organizationName', 'Organization Name', 'text', 'e.g. Tech Solutions Pvt Ltd')}
              {field('businessType', 'Business Type', 'text', 'e.g. IT Services')}
            </div>

            <div className="brutal-row brutal-row--2col">
              <div className="brutal-field">
                <label className="brutal-label" htmlFor="phone">Phone</label>
                <input
                  id="phone" name="phone" type="tel"
                  className={`brutal-input${touched.phone && errors.phone ? ' brutal-input--error' : ''}`}
                  value={values.phone}
                  onChange={(e) => { if (/^\d*$/.test(e.target.value)) handleChange(e) }}
                  onBlur={handleBlur}
                  placeholder="e.g. 9876543210" maxLength={10} disabled={isSubmitting}
                />
                {touched.phone && errors.phone && <span className="brutal-error-msg" role="alert">{errors.phone}</span>}
              </div>
              <div className="brutal-field">
                <label className="brutal-label" htmlFor="pincode">Pincode</label>
                <input
                  id="pincode" name="pincode" type="text"
                  className={`brutal-input${touched.pincode && errors.pincode ? ' brutal-input--error' : ''}`}
                  value={values.pincode}
                  onChange={(e) => { if (/^\d*$/.test(e.target.value)) handleChange(e) }}
                  onBlur={handleBlur}
                  placeholder="e.g. 560001" maxLength={6} disabled={isSubmitting}
                />
                {touched.pincode && errors.pincode && <span className="brutal-error-msg" role="alert">{errors.pincode}</span>}
              </div>
            </div>

            <div className="brutal-row brutal-row--2col">
              {field('location', 'Location', 'text', 'e.g. Bangalore, India')}
              {field('timeline', 'Timeline', 'text', 'e.g. 3 months')}
            </div>

            <div className="brutal-row brutal-row--2col">
              {field('amount', 'Amount (₹)', 'number', 'e.g. 350000')}
              {field('budget', 'Budget (₹)', 'number', 'e.g. 500000')}
            </div>

            <div className="brutal-field">
              <label className="brutal-label" htmlFor="status">Status</label>
              <select
                id="status" name="status"
                className="brutal-input brutal-select"
                value={values.status}
                onChange={handleChange} onBlur={handleBlur}
                disabled={isSubmitting || values.status === 'Started'}
              >
                {CLIENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="brutal-field">
              <label className="brutal-label" htmlFor="description">Description</label>
              <textarea
                id="description" name="description"
                className={`brutal-input brutal-textarea${touched.description && errors.description ? ' brutal-input--error' : ''}`}
                value={values.description}
                onChange={handleChange} onBlur={handleBlur}
                placeholder="Additional notes about the client…"
                rows={3}
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="drawer__footer">
            <button type="button" className="brutal-btn brutal-btn--ghost-dark" onClick={onClose} disabled={isSubmitting}>Cancel</button>
            <button type="submit" className="brutal-btn brutal-btn--primary" disabled={isSubmitting}>
              {isSubmitting
                ? <span className="brutal-btn__loading"><span className="brutal-spinner brutal-spinner--sm" aria-hidden="true" /> Saving…</span>
                : isEdit ? 'Update Lead' : 'Save Lead'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
