import { useEffect, useRef, useState, type ReactNode } from 'react';
import { STATUS_LABEL } from '../constants';
import { clamp, formatMoney } from '../lib/format';
import type { QuoteStatus, QuoteTotals } from '../types';
import { Icon, type IconName } from './Icon';

/* ---------- Page header ---------- */

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

/* ---------- Status badge ---------- */

export function StatusBadge({ status }: { status: QuoteStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status]}</span>;
}

/* ---------- Empty state ---------- */

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={26} />
      </div>
      <h3>{title}</h3>
      {children && <div className="empty-body">{children}</div>}
    </div>
  );
}

/* ---------- Form field wrapper ---------- */

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`field${error ? ' has-error' : ''}${className ? ` ${className}` : ''}`}>
      <label htmlFor={htmlFor}>
        {label}
        {required && <span className="req" aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="hint">{hint}</p>}
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* ---------- Number input that lets people type freely ---------- */

interface NumberFieldProps {
  id?: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  ariaLabel?: string;
  className?: string;
}

export function NumberField({
  id,
  value,
  onChange,
  min = 0,
  max = 1_000_000,
  step = 1,
  prefix,
  suffix,
  ariaLabel,
  className,
}: NumberFieldProps) {
  const [text, setText] = useState(String(value));

  // Re-sync when the value is changed from outside (e.g. a stepper button),
  // but don't clobber what the person is in the middle of typing.
  useEffect(() => {
    if (parseFloat(text) !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const input = (
    <input
      id={id}
      className={`input${prefix ? ' has-prefix' : ''}${suffix ? ' has-suffix' : ''}${className ? ` ${className}` : ''}`}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      value={text}
      aria-label={ariaLabel}
      onChange={(e) => {
        setText(e.target.value);
        const n = parseFloat(e.target.value);
        if (!Number.isNaN(n)) onChange(clamp(n, min, max));
      }}
      onBlur={() => setText(String(value))}
      onFocus={(e) => e.target.select()}
    />
  );

  if (!prefix && !suffix) return input;
  return (
    <div className="input-affix">
      {prefix && <span className="affix affix-prefix">{prefix}</span>}
      {input}
      {suffix && <span className="affix affix-suffix">{suffix}</span>}
    </div>
  );
}

/* ---------- − 3 + stepper ---------- */

export function Stepper({
  id,
  value,
  onChange,
  min = 0,
  max = 20,
  step = 1,
  label,
}: {
  id?: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
}) {
  const bump = (delta: number) => {
    const next = Math.round((value + delta) * 100) / 100;
    onChange(clamp(next, min, max));
  };
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="stepper-btn"
        onClick={() => bump(-step)}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        <span aria-hidden="true">−</span>
      </button>
      <NumberField
        id={id}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        ariaLabel={label}
        className="stepper-input"
      />
      <button
        type="button"
        className="stepper-btn"
        onClick={() => bump(step)}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}

/* ---------- Totals block (subtotal / discount / tax / total) ---------- */

export function Totals({ totals }: { totals: QuoteTotals }) {
  return (
    <dl className="totals">
      <div className="totals-row">
        <dt>Subtotal</dt>
        <dd>{formatMoney(totals.subtotal)}</dd>
      </div>
      {totals.discount > 0 && (
        <div className="totals-row discount">
          <dt>Discount ({totals.discountPercent}%)</dt>
          <dd>−{formatMoney(totals.discount)}</dd>
        </div>
      )}
      {totals.taxRate > 0 && (
        <div className="totals-row">
          <dt>Tax ({totals.taxRate}%)</dt>
          <dd>{formatMoney(totals.tax)}</dd>
        </div>
      )}
      <div className="totals-row grand">
        <dt>Total</dt>
        <dd>{formatMoney(totals.total)}</dd>
      </div>
    </dl>
  );
}

/* ---------- Confirm dialog ---------- */

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="modal-backdrop no-print" onMouseDown={onCancel}>
      <div
        className="modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title">{title}</h2>
        <div className="modal-body">{message}</div>
        <div className="modal-actions">
          <button ref={cancelRef} type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
