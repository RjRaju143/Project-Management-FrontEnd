import axios from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getClients, followUpClient, updateClient } from '../api/clients'
import type { ClientListParams, ClientRecord, ClientStatus } from '../api/clients'
import { CLIENT_STATUSES } from '../api/clients'
import ClientDeleteModal from '../components/ClientDeleteModal'
import ClientDrawer from '../components/ClientDrawer'
import ClientViewModal from '../components/ClientViewModal'
import { useToast } from '../context/ToastContext'

const STATUS_CLASSES: Record<ClientStatus, string> = {
  Inactive: 'badge badge--gray',
  Active:   'badge badge--green',
  Proposed: 'badge badge--blue',
  'On Hold':'badge badge--yellow',
  Started:  'badge badge--purple',
  Closed:   'badge badge--red',
}

function formatAmount(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit' })
}

export default function ClientsPage() {
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [clients, setClients] = useState<ClientRecord[]>([])
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ClientStatus | ''>('')
  const [page, setPage] = useState(1)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null)
  const [viewClient, setViewClient] = useState<ClientRecord | null>(null)
  const [deletingClient, setDeletingClient] = useState<ClientRecord | null>(null)

  const fetchClients = useCallback(async (params: ClientListParams) => {
    setIsLoading(true)
    try {
      const result = await getClients(params)
      setClients(result.clients)
      setPagination(result.pagination)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        showToast((err.response?.data as { message?: string })?.message ?? 'Failed to load leads.', 'error')
      } else {
        showToast('Failed to load leads.', 'error')
      }
    } finally {
      setIsLoading(false)
    }
  }, [showToast])

  const refresh = useCallback(() => {
    fetchClients({ page, limit: 20, search: search || undefined, status: statusFilter || undefined })
  }, [page, search, statusFilter, fetchClients])

  useEffect(() => { refresh() }, [refresh])

  function openCreate() { setEditingClient(null); setDrawerOpen(true) }
  function openEdit(c: ClientRecord) { setEditingClient(c); setDrawerOpen(true) }

  async function handleFollowUp(c: ClientRecord) {
    try {
      await followUpClient(c._id)
      await updateClient(c._id, { status: 'Started' })
      showToast(`Follow-up lead created for ${c.organizationName}`, 'success')
      navigate('/leads')
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string })?.message ?? 'Failed to create follow-up lead.'
        showToast(msg, 'error')
      } else {
        showToast('Failed to create follow-up lead.', 'error')
      }
    }
  }

  async function handleStatusChange(c: ClientRecord, newStatus: ClientStatus) {
    try {
      await updateClient(c._id, { status: newStatus })
      refresh()
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        showToast((err.response?.data as { message?: string })?.message ?? 'Failed to update status.', 'error')
      } else {
        showToast('Failed to update status.', 'error')
      }
    }
  }

  const hasActiveFilter = search !== '' || statusFilter !== ''

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Lead Management</h1>
          <p className="page-subtitle">
            {isLoading ? 'Loading…' : `${pagination.total} total record${pagination.total !== 1 ? 's' : ''}`}
          </p>
        </div>
        <div className="page-header__actions">
          <div className="table-search-wrap">
            <input
              type="text" className="table-search-input"
              placeholder="Search lead, org, location…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              aria-label="Search leads"
            />
            {search && <button className="table-search-clear" onClick={() => { setSearch(''); setPage(1) }} aria-label="Clear search">✕</button>}
          </div>
          <select
            className="table-status-select"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as ClientStatus | ''); setPage(1) }}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {CLIENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {hasActiveFilter && (
            <button className="brutal-btn brutal-btn--ghost-dark brutal-btn--sm" onClick={() => { setSearch(''); setStatusFilter(''); setPage(1) }}>✕ Clear</button>
          )}
          <button className="brutal-btn brutal-btn--primary brutal-btn--sm" onClick={openCreate}>+ Add Lead</button>
        </div>
      </div>

      <div className="table-wrap">
        {isLoading ? (
          <div className="table-loading"><div className="brutal-spinner" /><span>Loading leads…</span></div>
        ) : (
          <table className="leads-table">
            <thead>
              <tr className="leads-table__head-row">
                <th className="leads-table__th">Client Name</th>
                <th className="leads-table__th">Organization</th>
                <th className="leads-table__th">Location</th>
                <th className="leads-table__th">Business Type</th>
                <th className="leads-table__th">Phone</th>
                <th className="leads-table__th">Pincode</th>
                <th className="leads-table__th">Budget</th>
                <th className="leads-table__th">Amount</th>
                <th className="leads-table__th">Status</th>
                <th className="leads-table__th">Timeline</th>
                <th className="leads-table__th">User</th>
                <th className="leads-table__th">Created At</th>
                <th className="leads-table__th leads-table__th--actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 ? (
                <tr>
                  <td colSpan={13} className="leads-table__empty">
                    {hasActiveFilter ? 'No leads match your filters.' : 'No leads yet. Add your first lead to get started.'}
                  </td>
                </tr>
              ) : (
                clients.map((c) => (
                  <tr key={c._id} className="leads-table__row">
                    <td className="leads-table__td leads-table__td--bold">{c.clientName}</td>
                    <td className="leads-table__td">{c.organizationName}</td>
                    <td className="leads-table__td">{c.location}</td>
                    <td className="leads-table__td">{c.businessType}</td>
                    <td className="leads-table__td">{c.phone}</td>
                    <td className="leads-table__td">{c.pincode}</td>
                    <td className="leads-table__td leads-table__td--mono">{formatAmount(c.budget)}</td>
                    <td className="leads-table__td leads-table__td--mono">{formatAmount(c.amount)}</td>
                    <td className="leads-table__td">
                      <select
                        className={`table-status-inline ${STATUS_CLASSES[c.status]}`}
                        value={c.status}
                        onChange={(e) => handleStatusChange(c, e.target.value as ClientStatus)}
                        disabled={c.status === 'Started'}
                        aria-label={`Status for ${c.clientName}`}
                      >
                        {CLIENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="leads-table__td">{c.timeline}</td>
                    <td className="leads-table__td">{c.user.username}</td>
                    <td className="leads-table__td leads-table__td--date">{formatDate(c.createdAt)}</td>
                    <td className="leads-table__td leads-table__td--actions">
                      <div className="action-buttons">
                        <button className="action-btn action-btn--view" onClick={() => setViewClient(c)} title="View" aria-label={`View ${c.clientName}`}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        </button>
                        <button className="action-btn action-btn--edit" onClick={() => openEdit(c)} title="Edit" aria-label={`Edit ${c.clientName}`}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button className="action-btn action-btn--followup" onClick={() => handleFollowUp(c)} title="Follow Up" aria-label={`Follow up ${c.clientName}`} disabled={c.status !== 'Started' || c.followedUp}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13"/><path d="M22 2L15 22 11 13 2 9l20-7z"/></svg>
                        </button>
                        <button className="action-btn action-btn--delete" onClick={() => setDeletingClient(c)} title="Delete" aria-label={`Delete ${c.clientName}`}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {!isLoading && pagination.totalPages > 1 && (
        <div className="table-pagination">
          <button className="brutal-btn brutal-btn--ghost-dark brutal-btn--sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>← Prev</button>
          <span className="table-pagination__info">Page {pagination.page} of {pagination.totalPages}</span>
          <button className="brutal-btn brutal-btn--ghost-dark brutal-btn--sm" disabled={page === pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next →</button>
        </div>
      )}

      <ClientDrawer open={drawerOpen} client={editingClient} onClose={() => { setDrawerOpen(false); setEditingClient(null) }} onSaved={refresh} />
      <ClientViewModal open={!!viewClient} client={viewClient} onClose={() => setViewClient(null)} />
      <ClientDeleteModal open={!!deletingClient} client={deletingClient} onClose={() => setDeletingClient(null)} onDeleted={refresh} />
    </div>
  )
}
