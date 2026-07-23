import axios from 'axios'
import { useState } from 'react'
import type { ChangeEvent, FocusEvent, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api/requester'
import FormField from '../components/FormField'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

type FormValues = { email: string; password: string }
type FormErrors = Partial<Record<keyof FormValues, string>>

export default function LoginPage() {
  const navigate = useNavigate()
  const { setRequester } = useAuth()
  const { showToast } = useToast()

  const [values, setValues] = useState<FormValues>({ email: '', password: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPwd, setShowPwd] = useState(false)

  function validate(name: keyof FormValues, value: string): string {
    if (name === 'email') {
      if (!value.trim()) return 'Email is required'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter a valid email address'
    }
    if (name === 'password' && !value) return 'Password is required'
    return ''
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const key = e.target.name as keyof FormValues
    const val = e.target.value
    setValues((prev) => ({ ...prev, [key]: val }))
    if (touched[key]) setErrors((prev) => ({ ...prev, [key]: validate(key, val) }))
  }

  function handleBlur(e: FocusEvent<HTMLInputElement>) {
    const key = e.target.name as keyof FormValues
    setTouched((prev) => ({ ...prev, [key]: true }))
    setErrors((prev) => ({ ...prev, [key]: validate(key, values[key]) }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const emailErr = validate('email', values.email)
    const passErr = validate('password', values.password)
    setErrors({ email: emailErr, password: passErr })
    setTouched({ email: true, password: true })
    if (emailErr || passErr) return

    setIsSubmitting(true)
    try {
      const result = await login(values)
      setRequester(result.user)
      showToast(`Welcome back, ${result.user.firstName}!`, 'success')
      navigate('/dashboard', { replace: true })
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status
        const msg = (err.response?.data as { message?: string })?.message ?? 'Login failed.'
        if (status === 401) setErrors({ password: 'Invalid email or password' })
        showToast(msg, 'error')
      } else {
        showToast('An unexpected error occurred.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="brutal-page">
      <div className="brutal-card brutal-card--auth brutal-card--narrow">
        <div className="brutal-card__header">
          <div className="brutal-logo">
            <span className="brutal-logo__icon">◈</span>
            <span className="brutal-logo__text">FreelancerCRM</span>
          </div>
          <h1 className="brutal-heading">Sign In</h1>
          <p className="brutal-subtext">Enter your credentials to access your account</p>
        </div>

        <form className="brutal-form" onSubmit={handleSubmit} noValidate>
          <FormField
            id="email" label="Email Address" type="email" value={values.email}
            onChange={handleChange} onBlur={handleBlur}
            error={touched.email ? errors.email : ''}
            placeholder="jane@example.com" autoComplete="email" required disabled={isSubmitting}
          />

          <div className={`brutal-field${touched.password && errors.password ? ' brutal-field--error' : ''}`}>
            <label className="brutal-label" htmlFor="password">
              Password <span className="brutal-required" aria-hidden="true">*</span>
            </label>
            <div className="brutal-input-wrap">
              <input
                id="password" name="password"
                type={showPwd ? 'text' : 'password'}
                value={values.password}
                onChange={handleChange} onBlur={handleBlur}
                placeholder="Your password"
                autoComplete="current-password" required disabled={isSubmitting}
                aria-invalid={!!(touched.password && errors.password)}
                aria-describedby={touched.password && errors.password ? 'password-error' : undefined}
                className={`brutal-input${touched.password && errors.password ? ' brutal-input--error' : ''}`}
              />
              <button type="button" className="brutal-toggle-password"
                onClick={() => setShowPwd((s) => !s)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}>
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
            {touched.password && errors.password && (
              <span id="password-error" className="brutal-error-msg" role="alert">{errors.password}</span>
            )}
          </div>

          <button
            type="submit"
            className="brutal-btn brutal-btn--primary brutal-btn--full"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? <span className="brutal-btn__loading"><span className="brutal-spinner brutal-spinner--sm" aria-hidden="true" /> Signing In…</span>
              : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
