import axios from 'axios'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { updateLead } from '../api/leads'
import type { Lead, LeadStatus } from '../api/leads'
import { useToast } from '../context/ToastContext'

type Props = {
  open: boolean
  lead: Lead | null
  newStatus: LeadStatus | null
  onClose: () => void
  onSaved: () => void
}

export default function StatusOverrideModal({ open, lead, newStatus, onClose, onSaved }: Props) {
  const { showToast } = useToast()
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (open) { setReason(''); setError('') }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!reason.trim()) {
      setError('Please provide a reason for changing the status')
      return
    }
    if (!lead || !newStatus) return

    setIsSubmitting(true)
    try {
      await updateLead(lead._id, { status: newStatus, statusChangeReason: reason.trim() })
      showToast('Status updated successfully.', 'success')
      onSaved()
      onClose()
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string })?.message ?? 'Failed to update status.'
        showToast(msg, 'error')
      } else {
        showToast('Failed to update status.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!open || !lead || !newStatus) return null

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="modal modal--sm" role="dialog" aria-modal="true" aria-labelledby="override-title">
        <div className="modal__header">
          <h2 id="override-title" className="modal__title">Change Status</h2>
          <button className="modal__close" onClick={onClose} aria-label="Close" disabled={isSubmitting}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal__body">
            <p className="modal__text" style={{ marginBottom: '1rem' }}>
              Changing status from <strong>Completed</strong> to <strong>{newStatus}</strong>. Please provide a reason:
            </p>
            <div className="brutal-field">
              <textarea
                className={`brutal-input brutal-textarea${error ? ' brutal-input--error' : ''}`}
                value={reason}
                onChange={(e) => { setReason(e.target.value); setError('') }}
                placeholder="Enter reason for status change…"
                rows={3}
                disabled={isSubmitting}
                autoFocus
              />
              {error && <span className="brutal-error-msg" role="alert">{error}</span>}
            </div>
          </div>
          <div className="modal__footer">
            <button type="button" className="brutal-btn brutal-btn--ghost-dark" onClick={onClose} disabled={isSubmitting}>Cancel</button>
            <button type="submit" className="brutal-btn brutal-btn--primary" disabled={isSubmitting}>
              {isSubmitting
                ? <span className="brutal-btn__loading"><span className="brutal-spinner brutal-spinner--sm" aria-hidden="true" /> Updating…</span>
                : 'Confirm Change'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
