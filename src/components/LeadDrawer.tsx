import axios from 'axios'
import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { updateLead } from '../api/leads'
import type { Lead, LeadStatus, UpdateLeadPayload } from '../api/leads'
import { LEAD_STATUSES } from '../api/leads'
import { useToast } from '../context/ToastContext'

type Props = {
  open: boolean
  lead?: Lead | null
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
  status: LeadStatus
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
  status: 'Pending',
  timeline: '',
  description: '',
}

function validate(v: FormValues): FormErrors {
  const e: FormErrors = {}
  if (!v.clientName.trim()) e.clientName = 'Client name is required'
  if (!v.organizationName.trim()) e.organizationName = 'Organization name is required'
  if (!v.location.trim()) e.location = 'Location is required'
  if (!v.businessType.trim()) e.businessType = 'Business type is required'
  if (!v.phone.trim()) e.phone = 'Phone is required'
  if (!v.pincode.trim()) e.pincode = 'Pincode is required'
  if (!v.budget.trim()) e.budget = 'Budget is required'
  else if (isNaN(Number(v.budget)) || Number(v.budget) < 0) e.budget = 'Enter a valid budget'
  if (!v.amount.trim()) e.amount = 'Amount is required'
  else if (isNaN(Number(v.amount)) || Number(v.amount) < 0) e.amount = 'Enter a valid amount'
  if (!v.timeline.trim()) e.timeline = 'Timeline is required'
  return e
}

export default function LeadDrawer({ open, lead, onClose, onSaved }: Props) {
  const { showToast } = useToast()

  const [values, setValues] = useState<FormValues>(INITIAL)
  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (open && lead) {
      setValues({
        clientName: lead.clientName,
        organizationName: lead.organizationName,
        location: lead.location,
        businessType: lead.businessType,
        phone: lead.phone,
        pincode: lead.pincode,
        budget: String(lead.budget),
        amount: String(lead.amount),
        status: lead.status,
        timeline: lead.timeline,
        description: lead.description || '',
      })
      setErrors({})
      setTouched({})
    }
  }, [open, lead])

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
      const payload: UpdateLeadPayload = {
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

      if (lead) {
        await updateLead(lead._id, payload)
        showToast('Lead updated successfully.', 'success')
      }

      onSaved()
      onClose()
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string })?.message ?? 'Failed to update lead.'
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
        <label className="brutal-label" htmlFor={id}>{label} <span className="brutal-required">*</span></label>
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
      <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="lead-drawer-title">
        <div className="drawer__header">
          <h2 id="lead-drawer-title" className="drawer__title">Edit Lead</h2>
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
              {field('phone', 'Phone', 'tel', 'e.g. +91 98765 43210')}
              {field('pincode', 'Pincode', 'text', 'e.g. 560001')}
            </div>

            <div className="brutal-row brutal-row--2col">
              {field('location', 'Location', 'text', 'e.g. Bangalore, India')}
              {field('timeline', 'Timeline', 'text', 'e.g. 3 months')}
            </div>

            <div className="brutal-row brutal-row--2col">
              {field('budget', 'Budget (₹)', 'number', 'e.g. 500000')}
              {field('amount', 'Amount (₹)', 'number', 'e.g. 350000')}
            </div>

            <div className="brutal-field">
              <label className="brutal-label" htmlFor="status">Status</label>
              <select
                id="status" name="status"
                className="brutal-input brutal-select"
                value={values.status} onChange={handleChange} onBlur={handleBlur}
                disabled={isSubmitting}
              >
                {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="brutal-field">
              <label className="brutal-label" htmlFor="description">Description</label>
              <textarea
                id="description" name="description"
                className={`brutal-input brutal-textarea${touched.description && errors.description ? ' brutal-input--error' : ''}`}
                value={values.description} onChange={handleChange} onBlur={handleBlur}
                placeholder="Additional notes…" rows={3} disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="drawer__footer">
            <button type="button" className="brutal-btn brutal-btn--ghost-dark" onClick={onClose} disabled={isSubmitting}>Cancel</button>
            <button type="submit" className="brutal-btn brutal-btn--primary" disabled={isSubmitting}>
              {isSubmitting
                ? <span className="brutal-btn__loading"><span className="brutal-spinner brutal-spinner--sm" aria-hidden="true" /> Saving…</span>
                : 'Update Lead'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
