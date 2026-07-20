'use client'

import type { ReactNode } from 'react'
import { Icon } from './icons'

export function Card({
  title,
  sub,
  icon,
  children,
  style,
}: {
  title: string
  sub?: string
  icon?: ReactNode
  children: ReactNode
  style?: React.CSSProperties
}) {
  return (
    <div className="card" style={style}>
      <div className="card-header">
        <div className="card-header-icon">{icon ?? <Icon.pencil />}</div>
        <div className="card-header-text">
          <h3>{title}</h3>
          {sub ? <p>{sub}</p> : null}
        </div>
      </div>
      {children}
    </div>
  )
}

interface FieldProps {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
  required?: boolean
  maxLength?: number
  max?: string
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  autoComplete?: string
  span?: boolean
  icon?: ReactNode
  readOnly?: boolean
  disabled?: boolean
}

export function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
  maxLength,
  max,
  inputMode,
  autoComplete,
  span,
  icon,
  readOnly,
  disabled,
}: FieldProps) {
  return (
    <div className={`field${span ? ' span-2' : ''}`}>
      <label htmlFor={id}>
        {label}
        {required ? <span className="req"> *</span> : null}
      </label>
      <div className="field-wrap">
        {icon ?? <Icon.pencil />}
        <input
          type={type}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          readOnly={readOnly}
          disabled={disabled}
          maxLength={maxLength}
          inputMode={inputMode}
          max={max}
          autoComplete={autoComplete}
        />
      </div>
    </div>
  )
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  required,
  placeholder = 'Select…',
  span,
  icon,
  disabled,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  required?: boolean
  placeholder?: string
  span?: boolean
  icon?: ReactNode
  disabled?: boolean
}) {
  return (
    <div className={`field${span ? ' span-2' : ''}`}>
      <label htmlFor={id}>
        {label}
        {required ? <span className="req"> *</span> : null}
      </label>
      <div className="field-wrap select-wrap">
        {icon ?? <Icon.pencil />}
        <select
          id={id}
          value={value}
          required={required}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

export function TextareaField({
  id,
  label,
  value,
  onChange,
  placeholder,
  required,
  span,
  disabled,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
  span?: boolean
  disabled?: boolean
}) {
  return (
    <div className={`field${span ? ' span-2' : ''}`}>
      <label htmlFor={id}>
        {label}
        {required ? <span className="req"> *</span> : null}
      </label>
      <textarea
        id={id}
        className="kyc-ta"
        rows={2}
        value={value}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

export function Alert({
  tone,
  children,
}: {
  tone: 'error' | 'success' | 'info' | 'warning'
  children: ReactNode
}) {
  const IconEl =
    tone === 'success'
      ? Icon.successCircle
      : tone === 'warning'
        ? Icon.warningTriangle
        : tone === 'info'
          ? Icon.infoCircle
          : Icon.errorCircle
  return (
    <div className={`alert alert-${tone}`} role="alert">
      <IconEl />
      <span>{children}</span>
    </div>
  )
}
