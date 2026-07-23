import axios from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { getLeads, updateLead } from '../api/leads'
import type { Lead, LeadListParams, LeadStatus } from '../api/leads'
import { LEAD_STATUSES } from '../api/leads'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import LeadDrawer from '../components/LeadDrawer'
import LeadViewModal from '../components/LeadViewModal'
import StatusOverrideModal from '../components/StatusOverrideModal'
import { useToast } from '../context/ToastContext'

const STATUS_CLASSES: Record<LeadStatus, string> = {
  Pending:    'badge badge--blue',
  Started:    'badge badge--green',
  'On Hold':  'badge badge--yellow',
  Completed:  'badge badge--purple',
  Closed:     'badge badge--red',
}

function formatAmount(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit' })
}

export default function LeadsPage() {
  const { showToast } = useToast()

  const [leads, setLeads] = useState<Lead[]>([])
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<LeadStatus | ''>('')
  const [page, setPage] = useState(1)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<Lead | null>(null)
  const [viewLead, setViewLead] = useState<Lead | null>(null)
  const [deletingLead, setDeletingLead] = useState<Lead | null>(null)
  const [overrideLead, setOverrideLead] = useState<Lead | null>(null)
  const [overrideStatus, setOverrideStatus] = useState<LeadStatus | null>(null)

  const fetchLeads = useCallback(async (params: LeadListParams) => {
    setIsLoading(true)
    try {
      const result = await getLeads(params)
      setLeads(result.leads)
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
    fetchLeads({ page, limit: 20, search: search || undefined, status: statusFilter || undefined })
  }, [page, search, statusFilter, fetchLeads])

  useEffect(() => { refresh() }, [refresh])

  function openEdit(lead: Lead) { setEditingLead(lead); setDrawerOpen(true) }

  async function handleStatusChange(lead: Lead, newStatus: LeadStatus) {
    if (lead.status === 'Completed' && newStatus !== 'Completed') {
      setOverrideLead(lead)
      setOverrideStatus(newStatus)
      return
    }
    try {
      await updateLead(lead._id, { status: newStatus })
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
          <h1 className="page-title">Project Management</h1>
          <p className="page-subtitle">
            {isLoading ? 'Loading…' : `${pagination.total} total record${pagination.total !== 1 ? 's' : ''}`}
          </p>
        </div>
        <div className="page-header__actions">
          <div className="table-search-wrap">
            <input
              type="text" className="table-search-input"
              placeholder="Search client, org, location…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              aria-label="Search leads"
            />
            {search && <button className="table-search-clear" onClick={() => { setSearch(''); setPage(1) }} aria-label="Clear search">✕</button>}
          </div>
          <select
            className="table-status-select"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as LeadStatus | ''); setPage(1) }}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {hasActiveFilter && (
            <button className="brutal-btn brutal-btn--ghost-dark brutal-btn--sm" onClick={() => { setSearch(''); setStatusFilter(''); setPage(1) }}>✕ Clear</button>
          )}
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
                <th className="leads-table__th">Started Date</th>
                <th className="leads-table__th">Completed Date</th>
                <th className="leads-table__th">User</th>
                <th className="leads-table__th leads-table__th--actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={14} className="leads-table__empty">
                    {hasActiveFilter ? 'No leads match your filters.' : 'No leads yet. Use Follow Up on a client to create leads.'}
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead._id} className="leads-table__row">
                    <td className="leads-table__td leads-table__td--bold">{lead.clientName}</td>
                    <td className="leads-table__td">{lead.organizationName}</td>
                    <td className="leads-table__td">{lead.location}</td>
                    <td className="leads-table__td">{lead.businessType}</td>
                    <td className="leads-table__td">{lead.phone}</td>
                    <td className="leads-table__td">{lead.pincode}</td>
                    <td className="leads-table__td leads-table__td--mono">{formatAmount(lead.budget)}</td>
                    <td className="leads-table__td leads-table__td--mono">{formatAmount(lead.amount)}</td>
                    <td className="leads-table__td">
                      <select
                        className={`table-status-inline ${STATUS_CLASSES[lead.status]}`}
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead, e.target.value as LeadStatus)}
                        aria-label={`Status for ${lead.clientName}`}
                      >
                        {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="leads-table__td">{lead.timeline}</td>
                    <td className="leads-table__td leads-table__td--date">{lead.startedAt ? formatDate(lead.startedAt) : '–'}</td>
                    <td className="leads-table__td leads-table__td--date">{lead.completedAt ? formatDate(lead.completedAt) : '–'}</td>
                    <td className="leads-table__td">{lead.user.username}</td>
                    <td className="leads-table__td leads-table__td--actions">
                      <div className="action-buttons">
                        <button className="action-btn action-btn--view" onClick={() => setViewLead(lead)} title="View" aria-label={`View ${lead.clientName}`}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        </button>
                        <button className="action-btn action-btn--edit" onClick={() => openEdit(lead)} title="Edit" aria-label={`Edit ${lead.clientName}`}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button className="action-btn action-btn--delete" onClick={() => setDeletingLead(lead)} title="Delete" aria-label={`Delete ${lead.clientName}`}>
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

      <LeadDrawer open={drawerOpen} lead={editingLead} onClose={() => { setDrawerOpen(false); setEditingLead(null) }} onSaved={refresh} />
      <LeadViewModal open={!!viewLead} lead={viewLead} onClose={() => setViewLead(null)} />
      <DeleteConfirmModal open={!!deletingLead} lead={deletingLead} onClose={() => setDeletingLead(null)} onDeleted={refresh} />
      <StatusOverrideModal
        open={!!overrideLead}
        lead={overrideLead}
        newStatus={overrideStatus}
        onClose={() => { setOverrideLead(null); setOverrideStatus(null) }}
        onSaved={refresh}
      />
    </div>
  )
}
