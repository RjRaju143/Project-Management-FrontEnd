import { useEffect } from 'react'
import type { Lead } from '../api/leads'

type Props = { open: boolean; lead: Lead | null; onClose: () => void }

function fmt(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export default function LeadViewModal({ open, lead, onClose }: Props) {
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !lead) return null

  const items: { label: string; value: string; full?: boolean }[] = [
    { label: 'Client Name', value: lead.clientName },
    { label: 'Organization', value: lead.organizationName },
    { label: 'Business Type', value: lead.businessType },
    { label: 'Phone', value: lead.phone },
    { label: 'Location', value: lead.location },
    { label: 'Pincode', value: lead.pincode },
    { label: 'Budget', value: fmt(lead.budget) },
    { label: 'Amount', value: fmt(lead.amount) },
    { label: 'Status', value: lead.status },
    { label: 'Timeline', value: lead.timeline },
    { label: 'User', value: `${lead.user.firstName} ${lead.user.lastName}` },
    { label: 'Created At', value: fmtDate(lead.createdAt) },
    { label: 'Description', value: lead.description || '—', full: true },
    ...(lead.statusChangeReason ? [{ label: 'Status Change Reason', value: lead.statusChangeReason, full: true }] : []),
  ]

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="lead-view-title">
        <div className="modal__header">
          <h2 id="lead-view-title" className="modal__title">Lead Details</h2>
          <button className="modal__close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal__body">
          <div className="detail-grid">
            {items.map(({ label, value, full }) => (
              <div key={label} className={`detail-item${full ? ' detail-item--full' : ''}`}>
                <span className="detail-label">{label}</span>
                <span className="detail-value">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
