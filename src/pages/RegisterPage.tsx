import axios from 'axios'
import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getInviteInfo, registerUser } from '../api/requester'
import type { InviteInfo } from '../api/requester'
import { useToast } from '../context/ToastContext'

export default function RegisterPage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [invite, setInvite] = useState<InviteInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [touched, setTouched] = useState({ password: false, confirmPassword: false })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [registered, setRegistered] = useState(false)

  useEffect(() => {
    if (!token) {
      setError('Invalid invite link')
      setIsLoading(false)
      return
    }
    getInviteInfo(token)
      .then(({ invite: inv }) => setInvite(inv))
      .catch((err) => {
        if (axios.isAxiosError(err)) {
          setError((err.response?.data as { message?: string })?.message ?? 'Invalid or expired invite link')
        } else {
          setError('Failed to verify invite link')
        }
      })
      .finally(() => setIsLoading(false))
  }, [token])

  function getPasswordError(): string {
    if (!password) return 'Password is required'
    if (password.length < 6) return 'Must be at least 6 characters'
    return ''
  }

  function getConfirmError(): string {
    if (!confirmPassword) return 'Please confirm your password'
    if (confirmPassword !== password) return 'Passwords do not match'
    return ''
  }

  function handleBlur(field: 'password' | 'confirmPassword') {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched({ password: true, confirmPassword: true })

    const pwdErr = getPasswordError()
    const confirmErr = getConfirmError()
    if (pwdErr || confirmErr) return

    setIsSubmitting(true)
    try {
      await registerUser({ token: token!, password })
      setRegistered(true)
      showToast('Registration successful! You can now sign in.', 'success')
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string })?.message ?? 'Registration failed.'
        showToast(msg, 'error')
      } else {
        showToast('An unexpected error occurred.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="brutal-page">
        <div className="brutal-card brutal-card--narrow" style={{ padding: '3rem', textAlign: 'center' }}>
          <div className="brutal-spinner" style={{ margin: '0 auto 1rem' }} />
          <p style={{ fontWeight: 600 }}>Verifying invite link…</p>
        </div>
      </div>
    )
  }

  // Error state (invalid/expired token)
  if (error) {
    return (
      <div className="brutal-page">
        <div className="brutal-card brutal-card--narrow">
          <div className="brutal-card__header" style={{ background: 'var(--brutal-red)' }}>
            <div className="brutal-logo">
              <span className="brutal-logo__icon">◈</span>
              <span className="brutal-logo__text">FreelancerCRM</span>
            </div>
            <h1 className="brutal-heading">Invalid Invite</h1>
            <p className="brutal-subtext">{error}</p>
          </div>
          <div style={{ padding: '2rem 2.5rem', textAlign: 'center' }}>
            <p style={{ marginBottom: '1.5rem', color: 'var(--brutal-gray-dark)' }}>
              This invite link is invalid or has expired. Please ask your admin to send a new invitation.
            </p>
            <button
              className="brutal-btn brutal-btn--primary"
              onClick={() => navigate('/login')}
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Success state
  if (registered) {
    return (
      <div className="brutal-page">
        <div className="brutal-card brutal-card--narrow">
          <div className="brutal-card__header" style={{ background: 'var(--brutal-green)' }}>
            <div className="brutal-logo">
              <span className="brutal-logo__icon">◈</span>
              <span className="brutal-logo__text">FreelancerCRM</span>
            </div>
            <h1 className="brutal-heading">You're In! 🎉</h1>
            <p className="brutal-subtext">Your account has been created successfully</p>
          </div>
          <div style={{ padding: '2rem 2.5rem', textAlign: 'center' }}>
            <p style={{ marginBottom: '1.5rem', fontWeight: 600 }}>
              Welcome, {invite?.firstName}! Your account is ready.
            </p>
            <button
              className="brutal-btn brutal-btn--primary brutal-btn--full"
              onClick={() => navigate('/login')}
            >
              Sign In Now
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Registration form
  const pwdErr = touched.password ? getPasswordError() : ''
  const confirmErr = touched.confirmPassword ? getConfirmError() : ''

  return (
    <div className="brutal-page">
      <div className="brutal-card brutal-card--narrow">
        <div className="brutal-card__header">
          <div className="brutal-logo">
            <span className="brutal-logo__icon">◈</span>
            <span className="brutal-logo__text">FreelancerCRM</span>
          </div>
          <h1 className="brutal-heading">Set Up Your Account</h1>
          <p className="brutal-subtext">You've been invited to join the team</p>
        </div>

        <div style={{ padding: '1.5rem 2.5rem', borderBottom: 'var(--brutal-border)', background: '#f8f7f4' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--brutal-gray-dark)' }}>Name</span>
              <p style={{ fontWeight: 700, margin: '.25rem 0 0' }}>{invite?.firstName} {invite?.lastName}</p>
            </div>
            <div>
              <span style={{ fontSize: '.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--brutal-gray-dark)' }}>Username</span>
              <p style={{ fontWeight: 700, margin: '.25rem 0 0' }}>@{invite?.username}</p>
            </div>
            <div>
              <span style={{ fontSize: '.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--brutal-gray-dark)' }}>Email</span>
              <p style={{ fontWeight: 700, margin: '.25rem 0 0' }}>{invite?.email}</p>
            </div>
            <div>
              <span style={{ fontSize: '.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--brutal-gray-dark)' }}>Role</span>
              <p style={{ fontWeight: 700, margin: '.25rem 0 0', textTransform: 'capitalize' }}>{invite?.userType}</p>
            </div>
          </div>
        </div>

        <form className="brutal-form" style={{ padding: '2rem 2.5rem' }} onSubmit={handleSubmit} noValidate>
          <p style={{ fontSize: '.875rem', color: 'var(--brutal-gray-dark)', marginBottom: '.5rem' }}>
            Choose a password to complete your registration.
          </p>

          <div className={`brutal-field${pwdErr ? ' brutal-field--error' : ''}`}>
            <label className="brutal-label" htmlFor="password">
              Password <span className="brutal-required" aria-hidden="true">*</span>
            </label>
            <div className="brutal-input-wrap">
              <input
                id="password" name="password"
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                onBlur={() => handleBlur('password')}
                placeholder="Minimum 6 characters"
                disabled={isSubmitting}
                className={`brutal-input${pwdErr ? ' brutal-input--error' : ''}`}
                aria-invalid={!!pwdErr}
              />
              <button
                type="button" className="brutal-toggle-password"
                onClick={() => setShowPwd((s) => !s)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
              >
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
            {pwdErr && <span className="brutal-error-msg" role="alert">{pwdErr}</span>}
          </div>

          <div className={`brutal-field${confirmErr ? ' brutal-field--error' : ''}`}>
            <label className="brutal-label" htmlFor="confirmPassword">
              Confirm Password <span className="brutal-required" aria-hidden="true">*</span>
            </label>
            <input
              id="confirmPassword" name="confirmPassword"
              type={showPwd ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
              onBlur={() => handleBlur('confirmPassword')}
              placeholder="Re-enter your password"
              disabled={isSubmitting}
              className={`brutal-input${confirmErr ? ' brutal-input--error' : ''}`}
              aria-invalid={!!confirmErr}
            />
            {confirmErr && <span className="brutal-error-msg" role="alert">{confirmErr}</span>}
          </div>

          <button
            type="submit"
            className="brutal-btn brutal-btn--primary brutal-btn--full"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? <span className="brutal-btn__loading"><span className="brutal-spinner brutal-spinner--sm" aria-hidden="true" /> Creating Account…</span>
              : 'Complete Registration'}
          </button>
        </form>
      </div>
    </div>
  )
}
