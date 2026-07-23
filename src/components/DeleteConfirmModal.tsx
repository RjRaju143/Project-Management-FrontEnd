import axios from 'axios'
import { useEffect, useState } from 'react'
import { deleteLead } from '../api/leads'
import type { Lead } from '../api/leads'
import { useToast } from '../context/ToastContext'

type Props = {
  open: boolean
  lead: Lead | null
  onClose: () => void
  onDeleted: () => void
}

export default function DeleteConfirmModal({ open, lead, onClose, onDeleted }: Props) {
  const { showToast } = useToast()
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  async function handleDelete() {
    if (!lead) return
    setIsDeleting(true)
    try {
      await deleteLead(lead._id)
      showToast('Lead deleted successfully.', 'success')
      onDeleted()
      onClose()
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string })?.message ?? 'Failed to delete lead.'
        showToast(msg, 'error')
      } else {
        showToast('Failed to delete lead.', 'error')
      }
    } finally {
      setIsDeleting(false)
    }
  }

  if (!open || !lead) return null

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="modal modal--sm" role="alertdialog" aria-modal="true" aria-labelledby="delete-modal-title">
        <div className="modal__header modal__header--danger">
          <h2 id="delete-modal-title" className="modal__title">Delete Lead</h2>
          <button className="modal__close" onClick={onClose} aria-label="Close" disabled={isDeleting}>✕</button>
        </div>
        <div className="modal__body">
          <p className="modal__text">
            Are you sure you want to delete <strong>{lead.clientName}</strong>? This action cannot be undone.
          </p>
        </div>
        <div className="modal__footer">
          <button
            className="brutal-btn brutal-btn--ghost-dark"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            className="brutal-btn brutal-btn--danger"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting
              ? <span className="brutal-btn__loading"><span className="brutal-spinner brutal-spinner--sm" aria-hidden="true" /> Deleting…</span>
              : 'Delete'}
          </button>
        </div>
      </div>
    </>
  )
}
