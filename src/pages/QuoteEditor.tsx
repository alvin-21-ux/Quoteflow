import { useMemo, useRef, useState, type FormEvent } from 'react';
import { SERVICE_INFO, SERVICE_ORDER } from '../constants';
import { Icon } from '../components/Icon';
import { useToast } from '../components/Toast';
import { EmptyState, Field, NumberField, PageHeader, Stepper, Totals } from '../components/ui';
import { formatMoney } from '../lib/format';
import { calculateQuote } from '../lib/pricing';
import { href, navigate, paths } from '../lib/router';
import { useStore } from '../store';
import type { AddOn, Quote, QuoteDraft, ServiceType } from '../types';

interface FormState {
  name: string;
  email: string;
  phone: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  service: ServiceType;
  /** add-on id -> quantity. Missing key = not selected. */
  addOns: Record<string, number>;
  discountPercent: number;
  preferredDate: string;
  notes: string;
}

type Errors = Partial<Record<'name' | 'email' | 'address', string>>;

const EMPTY: FormState = {
  name: '',
  email: '',
  phone: '',
  address: '',
  bedrooms: 3,
  bathrooms: 2,
  service: 'standard',
  addOns: {},
  discountPercent: 0,
  preferredDate: '',
  notes: '',
};

function fromQuote(q: Quote): FormState {
  return {
    name: q.customer.name,
    email: q.customer.email,
    phone: q.customer.phone,
    address: q.customer.address,
    bedrooms: q.bedrooms,
    bathrooms: q.bathrooms,
    service: q.service,
    addOns: Object.fromEntries(q.addOns.map((a) => [a.id, a.qty])),
    discountPercent: q.discountPercent,
    preferredDate: q.preferredDate,
    notes: q.notes,
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function QuoteEditor({ quoteId, fromId }: { quoteId?: string; fromId?: string }) {
  const { data, createQuote, updateQuote } = useStore();
  const toast = useToast();
  const { settings } = data;

  const editing = quoteId ? data.quotes.find((q) => q.id === quoteId) : undefined;
  const source = editing ?? (fromId ? data.quotes.find((q) => q.id === fromId) : undefined);

  const [form, setForm] = useState<FormState>(() => (source ? fromQuote(source) : EMPTY));
  const [errors, setErrors] = useState<Errors>({});
  const summaryRef = useRef<HTMLElement>(null);

  const patch = (changes: Partial<FormState>) => {
    setForm((f) => ({ ...f, ...changes }));
    // Clear a field's error as soon as the person edits it.
    setErrors((prev) => {
      const next = { ...prev };
      if ('name' in changes) delete next.name;
      if ('email' in changes) delete next.email;
      if ('address' in changes) delete next.address;
      return next;
    });
  };

  // Only keep add-ons that still exist in Settings.
  const selectedAddOns = useMemo(
    () =>
      settings.addOns
        .filter((a) => form.addOns[a.id] !== undefined)
        .map((a) => ({ id: a.id, qty: form.addOns[a.id] })),
    [settings.addOns, form.addOns],
  );

  const priced = useMemo(
    () =>
      calculateQuote(
        {
          service: form.service,
          bedrooms: form.bedrooms,
          bathrooms: form.bathrooms,
          addOns: selectedAddOns,
          discountPercent: form.discountPercent,
        },
        settings,
      ),
    [form.service, form.bedrooms, form.bathrooms, form.discountPercent, selectedAddOns, settings],
  );

  if (quoteId && !editing) {
    return (
      <div className="card">
        <EmptyState icon="file" title="Quote not found">
          <p>This quote may have been deleted.</p>
          <a className="btn btn-primary" href={href(paths.quotes)}>
            Back to quotes
          </a>
        </EmptyState>
      </div>
    );
  }

  const toggleAddOn = (a: AddOn) => {
    setForm((f) => {
      const next = { ...f.addOns };
      if (next[a.id] !== undefined) delete next[a.id];
      else next[a.id] = 1;
      return { ...f, addOns: next };
    });
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!form.name.trim()) e.name = 'Enter the customer’s name.';
    if (!form.address.trim()) e.address = 'Enter the property address.';
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email address.';
    return e;
  };

  const submit = (after: 'view' | 'list') => {
    const e = validate();
    setErrors(e);
    const firstKey = (['name', 'email', 'address'] as const).find((k) => e[k]);
    if (firstKey) {
      document.getElementById(`f-${firstKey}`)?.focus();
      toast('Please fix the highlighted fields.', 'error');
      return;
    }

    const draft: QuoteDraft = {
      customer: {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      },
      bedrooms: form.bedrooms,
      bathrooms: form.bathrooms,
      service: form.service,
      addOns: selectedAddOns,
      discountPercent: form.discountPercent,
      notes: form.notes.trim(),
      preferredDate: form.preferredDate,
    };

    const saved = editing ? updateQuote(editing.id, draft) : createQuote(draft);
    if (!saved) return;
    toast(editing ? `${saved.number} updated.` : `${saved.number} created.`);
    navigate(after === 'view' ? paths.quote(saved.id) : paths.quotes);
  };

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    submit('view');
  };

  const title = editing ? `Edit ${editing.number}` : fromId && source ? 'Duplicate quote' : 'New quote';

  return (
    <>
      <PageHeader
        title={title}
        subtitle="Fill in the details — the estimate updates as you go."
        actions={
          <a className="btn btn-ghost" href={href(editing ? paths.quote(editing.id) : paths.quotes)}>
            <Icon name="arrow-left" size={18} />
            Cancel
          </a>
        }
      />

      <form className="editor-grid" onSubmit={onSubmit} noValidate>
        <div className="editor-main">
          {/* 1. Customer */}
          <section className="card">
            <h2 className="card-title">
              <span className="step-no">1</span> Customer &amp; property
            </h2>
            <div className="form-grid">
              <Field label="Customer name" htmlFor="f-name" required error={errors.name}>
                <input
                  id="f-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="Jane Smith"
                  autoComplete="off"
                />
              </Field>
              <Field label="Email" htmlFor="f-email" error={errors.email}>
                <input
                  id="f-email"
                  className="input"
                  type="email"
                  value={form.email}
                  onChange={(e) => patch({ email: e.target.value })}
                  placeholder="jane@example.com"
                  autoComplete="off"
                />
              </Field>
              <Field label="Phone" htmlFor="f-phone" hint="Optional">
                <input
                  id="f-phone"
                  className="input"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => patch({ phone: e.target.value })}
                  placeholder="(555) 123-4567"
                  autoComplete="off"
                />
              </Field>
              <Field label="Preferred service date" htmlFor="f-date" hint="Optional">
                <input
                  id="f-date"
                  className="input"
                  type="date"
                  value={form.preferredDate}
                  onChange={(e) => patch({ preferredDate: e.target.value })}
                />
              </Field>
              <Field
                label="Property address"
                htmlFor="f-address"
                required
                error={errors.address}
                className="span-2"
              >
                <input
                  id="f-address"
                  className="input"
                  value={form.address}
                  onChange={(e) => patch({ address: e.target.value })}
                  placeholder="123 Main St, Austin, TX 78701"
                  autoComplete="off"
                />
              </Field>
            </div>
          </section>

          {/* 2. Home size */}
          <section className="card">
            <h2 className="card-title">
              <span className="step-no">2</span> Home size
            </h2>
            <div className="form-grid">
              <Field label="Bedrooms" htmlFor="f-beds" hint="Use 0 for a studio.">
                <Stepper
                  id="f-beds"
                  label="bedrooms"
                  value={form.bedrooms}
                  onChange={(n) => patch({ bedrooms: Math.round(n) })}
                  min={0}
                  max={15}
                />
              </Field>
              <Field label="Bathrooms" htmlFor="f-baths" hint="Half baths count as 0.5.">
                <Stepper
                  id="f-baths"
                  label="bathrooms"
                  value={form.bathrooms}
                  onChange={(n) => patch({ bathrooms: Math.round(n * 2) / 2 })}
                  min={0}
                  max={15}
                  step={0.5}
                />
              </Field>
            </div>
          </section>

          {/* 3. Service type */}
          <section className="card">
            <h2 className="card-title">
              <span className="step-no">3</span> Type of cleaning
            </h2>
            <div className="service-grid" role="radiogroup" aria-label="Type of cleaning">
              {SERVICE_ORDER.map((s) => {
                const rate = settings.services[s];
                const on = form.service === s;
                return (
                  <label key={s} className={`service-card${on ? ' is-on' : ''}`}>
                    <input
                      type="radio"
                      name="service"
                      value={s}
                      checked={on}
                      onChange={() => patch({ service: s })}
                    />
                    <span className="service-top">
                      <strong>{SERVICE_INFO[s].label}</strong>
                      <span className="radio-dot" aria-hidden="true">
                        {on && <Icon name="check" size={14} />}
                      </span>
                    </span>
                    <span className="service-blurb">{SERVICE_INFO[s].blurb}</span>
                    <span className="service-price">
                      From {formatMoney(rate.base)}
                      <small>
                        {' '}
                        + {formatMoney(rate.perBedroom)}/bed · {formatMoney(rate.perBathroom)}/bath
                      </small>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* 4. Add-ons */}
          <section className="card">
            <h2 className="card-title">
              <span className="step-no">4</span> Optional extras
            </h2>
            {settings.addOns.length === 0 ? (
              <p className="muted">
                You haven’t added any extras yet. Add oven, fridge or window cleaning in{' '}
                <a className="link" href={href(paths.settings)}>
                  Settings
                </a>
                .
              </p>
            ) : (
              <div className="addon-grid">
                {settings.addOns.map((a) => {
                  const qty = form.addOns[a.id];
                  const on = qty !== undefined;
                  return (
                    <div key={a.id} className={`addon${on ? ' is-on' : ''}`}>
                      <label className="addon-main">
                        <input type="checkbox" checked={on} onChange={() => toggleAddOn(a)} />
                        <span className="check-box" aria-hidden="true">
                          <Icon name="check" size={14} />
                        </span>
                        <span className="addon-text">
                          <strong>{a.name}</strong>
                          <small>
                            {formatMoney(a.price)}
                            {a.unit === 'each' ? ` per ${a.unitLabel || 'item'}` : ''}
                          </small>
                        </span>
                      </label>
                      {on && a.unit === 'each' && (
                        <Stepper
                          label={`${a.unitLabel || 'item'} count for ${a.name}`}
                          value={qty}
                          onChange={(n) => patch({ addOns: { ...form.addOns, [a.id]: Math.max(1, Math.round(n)) } })}
                          min={1}
                          max={200}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 5. Discount & notes */}
          <section className="card">
            <h2 className="card-title">
              <span className="step-no">5</span> Discount &amp; notes
            </h2>
            <div className="form-grid">
              <Field label="Discount" htmlFor="f-discount" hint="Optional — e.g. new-customer or referral discount.">
                <NumberField
                  id="f-discount"
                  value={form.discountPercent}
                  onChange={(n) => patch({ discountPercent: n })}
                  min={0}
                  max={100}
                  step={1}
                  suffix="%"
                />
              </Field>
              <Field
                label="Notes for the customer"
                htmlFor="f-notes"
                hint="Printed on the estimate (access instructions, pets, special requests)."
                className="span-2"
              >
                <textarea
                  id="f-notes"
                  className="input textarea"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => patch({ notes: e.target.value })}
                />
              </Field>
            </div>
          </section>
        </div>

        {/* Live summary */}
        <aside className="editor-side">
          <section className="card summary" ref={summaryRef} aria-labelledby="summary-title">
            <h2 id="summary-title" className="card-title">
              Estimate summary
            </h2>
            <p className="muted small summary-for">
              {form.name.trim() || 'New customer'} · {SERVICE_INFO[form.service].label}
            </p>
            <ul className="lines">
              {priced.lineItems.map((l) => (
                <li key={l.id}>
                  <div>
                    <span>{l.label}</span>
                    {l.detail && <small>{l.detail}</small>}
                  </div>
                  <span>{formatMoney(l.amount)}</span>
                </li>
              ))}
            </ul>
            <Totals totals={priced.totals} />

            <div className="summary-actions">
              <button type="submit" className="btn btn-primary btn-block">
                <Icon name="check" size={18} />
                {editing ? 'Save & view estimate' : 'Create estimate'}
              </button>
              <button type="button" className="btn btn-secondary btn-block" onClick={() => submit('list')}>
                Save &amp; close
              </button>
            </div>
          </section>
        </aside>

        {/* Mobile: always-visible running total */}
        <button
          type="button"
          className="floating-total no-print"
          onClick={() => summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          aria-label="Jump to estimate summary"
        >
          <span>Total</span>
          <strong>{formatMoney(priced.totals.total)}</strong>
        </button>
      </form>
    </>
  );
}
