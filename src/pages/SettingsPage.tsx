import axios from 'axios'
import { useCallback, useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { getActivities, getInvites, inviteUser } from '../api/requester'
import type { ActivityListParams, ActivityRecord, InviteRecord } from '../api/requester'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

type MenuItem = 'profile' | 'invitations' | 'activity'

type InviteFormValues = {
  firstName: string
  lastName: string
  username: string
  email: string
  userType: 'admin' | 'user'
}

type FormErrors = Partial<Record<keyof InviteFormValues, string>>

const INITIAL_INVITE: InviteFormValues = {
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  userType: 'user',
}

function validateInvite(v: InviteFormValues): FormErrors {
  const e: FormErrors = {}
  if (!v.firstName.trim()) e.firstName = 'First name is required'
  if (!v.lastName.trim()) e.lastName = 'Last name is required'
  if (!v.username.trim()) e.username = 'Username is required'
  else if (v.username.trim().length < 3) e.username = 'Must be at least 3 characters'
  if (!v.email.trim()) e.email = 'Email is required'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = 'Enter a valid email'
  return e
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit' })
}

function getActionBadgeClass(action: string): string {
  switch (action) {
    case 'created': return 'badge--green'
    case 'updated': return 'badge--blue'
    case 'deleted': return 'badge--red'
    case 'followed_up': return 'badge--purple'
    default: return 'badge--gray'
  }
}

export default function SettingsPage() {
  const { requester } = useAuth()
  const { showToast } = useToast()
  const isAdmin = requester?.userType === 'admin'

  const [activeMenu, setActiveMenu] = useState<MenuItem>('profile')

  // Invite modal state
  const [inviteModalOpen, setInviteModalOpen] = useState(false)
  const [inviteValues, setInviteValues] = useState<InviteFormValues>(INITIAL_INVITE)
  const [inviteErrors, setInviteErrors] = useState<FormErrors>({})
  const [inviteTouched, setInviteTouched] = useState<Partial<Record<keyof InviteFormValues, boolean>>>({})
  const [isInviting, setIsInviting] = useState(false)
  const [inviteLink, setInviteLink] = useState<string | null>(null)

  // Invites list state
  const [invites, setInvites] = useState<InviteRecord[]>([])
  const [invitesLoading, setInvitesLoading] = useState(false)

  // Activity state
  const [activities, setActivities] = useState<ActivityRecord[]>([])
  const [activityPagination, setActivityPagination] = useState({ total: 0, page: 1, limit: 30, totalPages: 1 })
  const [activityLoading, setActivityLoading] = useState(false)
  const [activityPage, setActivityPage] = useState(1)
  const [activityEntityFilter, setActivityEntityFilter] = useState('')
  const [activityActionFilter, setActivityActionFilter] = useState('')

  const fetchInvites = useCallback(async () => {
    setInvitesLoading(true)
    try {
      const result = await getInvites()
      setInvites(result.invites)
    } catch {
      // silently fail
    } finally {
      setInvitesLoading(false)
    }
  }, [])

  const fetchActivities = useCallback(async (params: ActivityListParams) => {
    setActivityLoading(true)
    try {
      const result = await getActivities(params)
      setActivities(result.activities)
      setActivityPagination(result.pagination)
    } catch {
      // silently fail
    } finally {
      setActivityLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isAdmin && activeMenu === 'invitations') {
      fetchInvites()
    }
  }, [isAdmin, activeMenu, fetchInvites])

  useEffect(() => {
    if (isAdmin && activeMenu === 'activity') {
      fetchActivities({
        page: activityPage,
        limit: 30,
        entity: activityEntityFilter || undefined,
        action: activityActionFilter || undefined,
      })
    }
  }, [isAdmin, activeMenu, activityPage, activityEntityFilter, activityActionFilter, fetchActivities])

  function openInviteModal() {
    setInviteValues(INITIAL_INVITE)
    setInviteErrors({})
    setInviteTouched({})
    setInviteLink(null)
    setInviteModalOpen(true)
  }

  function closeInviteModal() {
    if (!isInviting) setInviteModalOpen(false)
  }

  function handleInviteChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const key = e.target.name as keyof InviteFormValues
    const val = e.target.value
    setInviteValues((prev) => ({ ...prev, [key]: val }))
    if (inviteTouched[key]) {
      const errs = validateInvite({ ...inviteValues, [key]: val })
      setInviteErrors((prev) => ({ ...prev, [key]: errs[key] }))
    }
  }

  function handleInviteBlur(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const key = e.target.name as keyof InviteFormValues
    setInviteTouched((prev) => ({ ...prev, [key]: true }))
    const errs = validateInvite(inviteValues)
    setInviteErrors((prev) => ({ ...prev, [key]: errs[key] }))
  }

  async function handleInviteSubmit(e: FormEvent) {
    e.preventDefault()
    setInviteTouched(Object.fromEntries(Object.keys(INITIAL_INVITE).map((k) => [k, true])))
    const errs = validateInvite(inviteValues)
    setInviteErrors(errs)
    if (Object.keys(errs).length > 0) return

    setIsInviting(true)
    try {
      const result = await inviteUser({
        firstName: inviteValues.firstName.trim(),
        lastName: inviteValues.lastName.trim(),
        username: inviteValues.username.trim(),
        email: inviteValues.email.trim(),
        userType: inviteValues.userType,
      })
      setInviteLink(result.inviteLink)
      showToast(`Invitation sent to ${inviteValues.email}!`, 'success')
      fetchInvites()
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string })?.message ?? 'Failed to send invitation.'
        showToast(msg, 'error')
      } else {
        showToast('An unexpected error occurred.', 'error')
      }
    } finally {
      setIsInviting(false)
    }
  }

  function copyInviteLink() {
    if (inviteLink) {
      navigator.clipboard.writeText(inviteLink)
      showToast('Invite link copied to clipboard!', 'success')
    }
  }

  function getInviteStatus(inv: InviteRecord): { label: string; className: string } {
    if (inv.accepted) return { label: 'Accepted', className: 'badge badge--green' }
    if (new Date(inv.expiresAt) < new Date()) return { label: 'Expired', className: 'badge badge--red' }
    return { label: 'Pending', className: 'badge badge--yellow' }
  }

  const initials = `${requester?.firstName?.[0] ?? ''}${requester?.lastName?.[0] ?? ''}`.toUpperCase()

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your account and team</p>
        </div>
      </div>

      <div className="settings-layout">
        {/* Sidebar Menu */}
        <nav className="settings-menu" aria-label="Settings navigation">
          <button
            className={`settings-menu-item${activeMenu === 'profile' ? ' settings-menu-item--active' : ''}`}
            onClick={() => setActiveMenu('profile')}
          >
            <span className="settings-menu-icon">👤</span>
            <span className="settings-menu-label">Profile</span>
          </button>
          {isAdmin && (
            <button
              className={`settings-menu-item${activeMenu === 'invitations' ? ' settings-menu-item--active' : ''}`}
              onClick={() => setActiveMenu('invitations')}
            >
              <span className="settings-menu-icon">✉️</span>
              <span className="settings-menu-label">Invitations</span>
            </button>
          )}
          {isAdmin && (
            <button
              className={`settings-menu-item${activeMenu === 'activity' ? ' settings-menu-item--active' : ''}`}
              onClick={() => setActiveMenu('activity')}
            >
              <span className="settings-menu-icon">📋</span>
              <span className="settings-menu-label">Activity</span>
            </button>
          )}
        </nav>

        {/* Content Area */}
        <div className="settings-content">

          {/* Profile Section */}
          {activeMenu === 'profile' && (
            <div className="settings-panel">
              <div className="settings-panel-header">
                <h2 className="settings-panel-title">Profile</h2>
                <p className="settings-panel-desc">Your personal account information</p>
              </div>

              <div className="settings-profile-block">
                <div className="settings-avatar-section">
                  <div className="settings-avatar">{initials}</div>
                  <div className="settings-avatar-info">
                    <h3 className="settings-avatar-name">{requester?.firstName} {requester?.lastName}</h3>
                    <span className={`settings-role-badge settings-role-badge--${requester?.userType}`}>
                      {requester?.userType === 'admin' ? '⚡ Admin' : '● User'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="settings-fields-group">
                <div className="settings-field-row">
                  <div className="settings-field">
                    <label className="settings-field-label">First Name</label>
                    <div className="settings-field-value">{requester?.firstName}</div>
                  </div>
                  <div className="settings-field">
                    <label className="settings-field-label">Last Name</label>
                    <div className="settings-field-value">{requester?.lastName}</div>
                  </div>
                </div>

                <div className="settings-field-row">
                  <div className="settings-field">
                    <label className="settings-field-label">Username</label>
                    <div className="settings-field-value">@{requester?.username}</div>
                  </div>
                  <div className="settings-field">
                    <label className="settings-field-label">Email Address</label>
                    <div className="settings-field-value">{requester?.email}</div>
                  </div>
                </div>

                <div className="settings-field-row">
                  <div className="settings-field">
                    <label className="settings-field-label">Account Type</label>
                    <div className="settings-field-value" style={{ textTransform: 'capitalize' }}>{requester?.userType}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Invitations Section */}
          {activeMenu === 'invitations' && isAdmin && (
            <div className="settings-panel settings-panel--wide">
              <div className="settings-panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 className="settings-panel-title">Invitations</h2>
                  <p className="settings-panel-desc">All invitations you have sent and their current status.</p>
                </div>
                <button className="brutal-btn brutal-btn--primary brutal-btn--sm" onClick={openInviteModal}>
                  + Invite User
                </button>
              </div>

              {invitesLoading ? (
                <div className="settings-invites-loading">
                  <div className="brutal-spinner brutal-spinner--sm" /> Loading…
                </div>
              ) : invites.length === 0 ? (
                <div className="settings-invites-empty-state">
                  <p className="settings-invites-empty">No invitations sent yet.</p>
                  <button className="brutal-btn brutal-btn--primary brutal-btn--sm" onClick={openInviteModal}>
                    + Send Your First Invite
                  </button>
                </div>
              ) : (
                <div className="settings-invites-table-wrap">
                  <table className="settings-invites-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Username</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Invited On</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invites.map((inv) => {
                        const status = getInviteStatus(inv)
                        return (
                          <tr key={inv.id}>
                            <td className="settings-invites-td--bold">{inv.firstName} {inv.lastName}</td>
                            <td>{inv.email}</td>
                            <td>@{inv.username}</td>
                            <td style={{ textTransform: 'capitalize' }}>{inv.userType}</td>
                            <td><span className={status.className}>{status.label}</span></td>
                            <td>{formatDate(inv.createdAt)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Activity Section */}
          {activeMenu === 'activity' && isAdmin && (
            <div className="settings-panel settings-panel--wide">
              <div className="settings-panel-header">
                <h2 className="settings-panel-title">Activity Log</h2>
                <p className="settings-panel-desc">Track all actions performed by team members — creates, edits, deletes, and follow-ups.</p>
              </div>

              <div className="settings-activity-filters">
                <select
                  className="table-status-select"
                  value={activityEntityFilter}
                  onChange={(e) => { setActivityEntityFilter(e.target.value); setActivityPage(1) }}
                  aria-label="Filter by type"
                >
                  <option value="">All Types</option>
                  <option value="lead">Lead</option>
                  <option value="project">Project</option>
                </select>
                <select
                  className="table-status-select"
                  value={activityActionFilter}
                  onChange={(e) => { setActivityActionFilter(e.target.value); setActivityPage(1) }}
                  aria-label="Filter by action"
                >
                  <option value="">All Actions</option>
                  <option value="created">Created</option>
                  <option value="updated">Updated</option>
                  <option value="deleted">Deleted</option>
                  <option value="followed_up">Followed Up</option>
                </select>
              </div>

              {activityLoading ? (
                <div className="settings-invites-loading">
                  <div className="brutal-spinner brutal-spinner--sm" /> Loading activity…
                </div>
              ) : activities.length === 0 ? (
                <p className="settings-invites-empty">No activity recorded yet.</p>
              ) : (
                <>
                  <div className="settings-invites-table-wrap">
                    <table className="settings-invites-table">
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Action</th>
                          <th>Type</th>
                          <th>Record</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activities.map((act) => (
                          <tr key={act._id}>
                            <td className="settings-invites-td--bold">
                              {act.user.firstName} {act.user.lastName}
                              <span style={{ display: 'block', fontSize: '.7rem', color: 'var(--brutal-gray-dark)' }}>@{act.user.username}</span>
                            </td>
                            <td>
                              <span className={`badge ${getActionBadgeClass(act.action)}`}>
                                {act.action.replace('_', ' ')}
                              </span>
                            </td>
                            <td style={{ textTransform: 'capitalize' }}>{act.entity}</td>
                            <td>{act.entityName || '—'}</td>
                            <td>{formatDate(act.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {activityPagination.totalPages > 1 && (
                    <div className="table-pagination" style={{ marginTop: '1rem' }}>
                      <button className="brutal-btn brutal-btn--ghost-dark brutal-btn--sm" disabled={activityPage === 1} onClick={() => setActivityPage((p) => p - 1)}>← Prev</button>
                      <span className="table-pagination__info">Page {activityPagination.page} of {activityPagination.totalPages}</span>
                      <button className="brutal-btn brutal-btn--ghost-dark brutal-btn--sm" disabled={activityPage === activityPagination.totalPages} onClick={() => setActivityPage((p) => p + 1)}>Next →</button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Invite User Modal */}
      {inviteModalOpen && (
        <>
          <div className="modal-backdrop" onClick={closeInviteModal} />
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="invite-modal-title">
            <div className="modal__header">
              <h2 id="invite-modal-title" className="modal__title">Invite User</h2>
              <button className="modal__close" onClick={closeInviteModal} disabled={isInviting}>✕</button>
            </div>

            {inviteLink ? (
              <div className="modal__body" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
                <p style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '.5rem' }}>✓ Invitation Sent!</p>
                <p style={{ fontSize: '.875rem', color: 'var(--brutal-gray-dark)' }}>
                  The invite link has been sent to the user's email. Check the server console for details.
                </p>
              </div>
            ) : (
              <form onSubmit={handleInviteSubmit} noValidate>
                <div className="modal__body">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="brutal-row brutal-row--2col">
                      <div className="brutal-field">
                        <label className="brutal-label" htmlFor="firstName">First Name <span className="brutal-required">*</span></label>
                        <input
                          id="firstName" name="firstName" type="text"
                          className={`brutal-input${inviteTouched.firstName && inviteErrors.firstName ? ' brutal-input--error' : ''}`}
                          value={inviteValues.firstName} onChange={handleInviteChange} onBlur={handleInviteBlur}
                          placeholder="e.g. Rajesh" disabled={isInviting}
                        />
                        {inviteTouched.firstName && inviteErrors.firstName && (
                          <span className="brutal-error-msg" role="alert">{inviteErrors.firstName}</span>
                        )}
                      </div>
                      <div className="brutal-field">
                        <label className="brutal-label" htmlFor="lastName">Last Name <span className="brutal-required">*</span></label>
                        <input
                          id="lastName" name="lastName" type="text"
                          className={`brutal-input${inviteTouched.lastName && inviteErrors.lastName ? ' brutal-input--error' : ''}`}
                          value={inviteValues.lastName} onChange={handleInviteChange} onBlur={handleInviteBlur}
                          placeholder="e.g. Kumar" disabled={isInviting}
                        />
                        {inviteTouched.lastName && inviteErrors.lastName && (
                          <span className="brutal-error-msg" role="alert">{inviteErrors.lastName}</span>
                        )}
                      </div>
                    </div>

                    <div className="brutal-row brutal-row--2col">
                      <div className="brutal-field">
                        <label className="brutal-label" htmlFor="username">Username <span className="brutal-required">*</span></label>
                        <input
                          id="username" name="username" type="text"
                          className={`brutal-input${inviteTouched.username && inviteErrors.username ? ' brutal-input--error' : ''}`}
                          value={inviteValues.username} onChange={handleInviteChange} onBlur={handleInviteBlur}
                          placeholder="e.g. rajesh.kumar" disabled={isInviting}
                        />
                        {inviteTouched.username && inviteErrors.username && (
                          <span className="brutal-error-msg" role="alert">{inviteErrors.username}</span>
                        )}
                      </div>
                      <div className="brutal-field">
                        <label className="brutal-label" htmlFor="userType">Role <span className="brutal-required">*</span></label>
                        <select
                          id="userType" name="userType"
                          className="brutal-input brutal-select"
                          value={inviteValues.userType}
                          onChange={handleInviteChange} onBlur={handleInviteBlur}
                          disabled={isInviting}
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    </div>

                    <div className="brutal-field">
                      <label className="brutal-label" htmlFor="email">Email Address <span className="brutal-required">*</span></label>
                      <input
                        id="email" name="email" type="email"
                        className={`brutal-input${inviteTouched.email && inviteErrors.email ? ' brutal-input--error' : ''}`}
                        value={inviteValues.email} onChange={handleInviteChange} onBlur={handleInviteBlur}
                        placeholder="e.g. rajesh@company.com" disabled={isInviting}
                      />
                      {inviteTouched.email && inviteErrors.email && (
                        <span className="brutal-error-msg" role="alert">{inviteErrors.email}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="modal__footer">
                  <button type="button" className="brutal-btn brutal-btn--ghost-dark brutal-btn--sm" onClick={closeInviteModal} disabled={isInviting}>Cancel</button>
                  <button type="submit" className="brutal-btn brutal-btn--primary brutal-btn--sm" disabled={isInviting}>
                    {isInviting
                      ? <span className="brutal-btn__loading"><span className="brutal-spinner brutal-spinner--sm" aria-hidden="true" /> Sending…</span>
                      : '📧 Send Invitation'}
                  </button>
                </div>
              </form>
            )}

            {inviteLink && (
              <div className="modal__footer">
                <button className="brutal-btn brutal-btn--primary brutal-btn--sm" onClick={closeInviteModal}>Done</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
