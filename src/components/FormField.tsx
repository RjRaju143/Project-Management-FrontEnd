import type { ChangeEvent, FocusEvent } from 'react'

type FormFieldProps = {
  id: string
  label: string
  type?: string
  value: string
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void
  error?: string
  placeholder?: string
  autoComplete?: string
  required?: boolean
  disabled?: boolean
}

export default function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  placeholder,
  autoComplete,
  required = false,
  disabled = false,
}: FormFieldProps) {
  return (
    <div className={`brutal-field${error ? ' brutal-field--error' : ''}`}>
      <label className="brutal-label" htmlFor={id}>
        {label}
        {required && (
          <span className="brutal-required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`brutal-input${error ? ' brutal-input--error' : ''}`}
      />
      {error && (
        <span id={`${id}-error`} className="brutal-error-msg" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
