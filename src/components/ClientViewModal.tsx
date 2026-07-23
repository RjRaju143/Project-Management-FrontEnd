import { useEffect } from 'react'
import type { ClientRecord } from '../api/clients'

type Props = { open: boolean; client: ClientRecord | null; onClose: () => void }

function fmt(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export default function ClientViewModal({ open, client, onClose }: Props) {
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !client) return null

  const items: { label: string; value: string; full?: boolean }[] = [
    { label: 'Client Name', value: client.clientName },
    { label: 'Organization', value: client.organizationName },
    { label: 'Business Type', value: client.businessType },
    { label: 'Phone', value: client.phone },
    { label: 'Location', value: client.location },
    { label: 'Pincode', value: client.pincode },
    { label: 'Budget', value: fmt(client.budget) },
    { label: 'Amount', value: fmt(client.amount) },
    { label: 'Status', value: client.status },
    { label: 'Timeline', value: client.timeline },
    { label: 'User', value: `${client.user.firstName} ${client.user.lastName}` },
    { label: 'Created At', value: fmtDate(client.createdAt) },
    { label: 'Description', value: client.description || '—', full: true },
  ]

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="client-view-title">
        <div className="modal__header">
          <h2 id="client-view-title" className="modal__title">Lead Details</h2>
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
