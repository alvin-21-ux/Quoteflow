import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { SERVICE_INFO, SERVICE_ORDER } from '../constants';
import { Icon } from '../components/Icon';
import { useToast } from '../components/Toast';
import { ConfirmDialog, Field, NumberField, PageHeader } from '../components/ui';
import { downloadFile } from '../lib/download';
import { toDateInputValue, uid } from '../lib/format';
import { parseAppData } from '../lib/storage';
import { useStore } from '../store';
import type { AddOn, AppData, BusinessProfile, ServiceRate, ServiceType, Settings as SettingsType } from '../types';

type PendingAction = 'sample' | 'clear' | { import: AppData } | null;

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export function Settings() {
  const { data, updateSettings, replaceData, resetToSample, clearQuotes } = useStore();
  const toast = useToast();
  const [draft, setDraft] = useState<SettingsType>(() => clone(data.settings));
  const [pending, setPending] = useState<PendingAction>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(data.settings),
    [draft, data.settings],
  );

  const setBusiness = (key: keyof BusinessProfile, value: string) =>
    setDraft((d) => ({ ...d, business: { ...d.business, [key]: value } }));

  const setRate = (service: ServiceType, key: keyof ServiceRate, value: number) =>
    setDraft((d) => ({
      ...d,
      services: { ...d.services, [service]: { ...d.services[service], [key]: value } },
    }));

  const setAddOn = (id: string, changes: Partial<AddOn>) =>
    setDraft((d) => ({
      ...d,
      addOns: d.addOns.map((a) => (a.id === id ? { ...a, ...changes } : a)),
    }));

  const addAddOn = () =>
    setDraft((d) => ({
      ...d,
      addOns: [...d.addOns, { id: uid('addon'), name: 'New extra', price: 25, unit: 'flat', unitLabel: '' }],
    }));

  const removeAddOn = (id: string) =>
    setDraft((d) => ({ ...d, addOns: d.addOns.filter((a) => a.id !== id) }));

  const save = () => {
    const cleaned: SettingsType = {
      ...draft,
      business: { ...draft.business, name: draft.business.name.trim() || 'My Cleaning Business' },
      addOns: draft.addOns.map((a) => ({ ...a, name: a.name.trim() || 'Extra service' })),
      validDays: Math.max(1, Math.round(draft.validDays)),
    };
    updateSettings(cleaned);
    setDraft(cleaned);
    toast('Settings saved.');
  };

  const discard = () => {
    setDraft(clone(data.settings));
    toast('Changes discarded.', 'info');
  };

  const exportBackup = () => {
    downloadFile(
      `quoteflow-backup-${toDateInputValue(new Date())}.json`,
      JSON.stringify(data, null, 2),
      'application/json',
    );
    toast('Backup downloaded.');
  };

  const onPickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseAppData(JSON.parse(String(reader.result)));
        if (!parsed) throw new Error('bad shape');
        setPending({ import: parsed });
      } catch {
        toast('That file isn’t a valid QuoteFlow backup.', 'error');
      }
    };
    reader.onerror = () => toast('Couldn’t read that file.', 'error');
    reader.readAsText(file);
  };

  const runPending = () => {
    if (pending === 'sample') {
      resetToSample();
      toast('Sample data restored.');
    } else if (pending === 'clear') {
      clearQuotes();
      toast('All quotes deleted.');
    } else if (pending) {
      replaceData(pending.import);
      toast(`Imported ${pending.import.quotes.length} quotes.`);
    }
    setPending(null);
  };

  // When stored settings change (restore, sample data, saved, other tab), show what's stored.
  useEffect(() => {
    setDraft(clone(data.settings));
  }, [data.settings]);

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Set your business details and prices. Everything is saved in this browser."
      />

      {/* Business */}
      <section className="card">
        <h2 className="card-title">Business details</h2>
        <p className="muted small card-intro">Shown at the top of every estimate you print or email.</p>
        <div className="form-grid">
          <Field label="Business name" htmlFor="s-name">
            <input
              id="s-name"
              className="input"
              value={draft.business.name}
              onChange={(e) => setBusiness('name', e.target.value)}
            />
          </Field>
          <Field label="Owner / contact name" htmlFor="s-owner">
            <input
              id="s-owner"
              className="input"
              value={draft.business.ownerName}
              onChange={(e) => setBusiness('ownerName', e.target.value)}
            />
          </Field>
          <Field label="Business email" htmlFor="s-email">
            <input
              id="s-email"
              className="input"
              type="email"
              value={draft.business.email}
              onChange={(e) => setBusiness('email', e.target.value)}
            />
          </Field>
          <Field label="Business phone" htmlFor="s-phone">
            <input
              id="s-phone"
              className="input"
              type="tel"
              value={draft.business.phone}
              onChange={(e) => setBusiness('phone', e.target.value)}
            />
          </Field>
          <Field label="Business address" htmlFor="s-address" className="span-2">
            <input
              id="s-address"
              className="input"
              value={draft.business.address}
              onChange={(e) => setBusiness('address', e.target.value)}
            />
          </Field>
        </div>
      </section>

      {/* Service prices */}
      <section className="card">
        <h2 className="card-title">Cleaning prices</h2>
        <p className="muted small card-intro">
          Price = base rate + (bedrooms × per-bedroom rate) + (bathrooms × per-bathroom rate) + extras.
        </p>
        <div className="rate-table">
          <div className="rate-head">
            <span>Service</span>
            <span>Base rate</span>
            <span>Per bedroom</span>
            <span>Per bathroom</span>
          </div>
          {SERVICE_ORDER.map((s) => (
            <div className="rate-row" key={s}>
              <strong>{SERVICE_INFO[s].label}</strong>
              {(['base', 'perBedroom', 'perBathroom'] as const).map((k) => (
                <label key={k} className="rate-cell">
                  <span className="rate-mobile-label">
                    {k === 'base' ? 'Base rate' : k === 'perBedroom' ? 'Per bedroom' : 'Per bathroom'}
                  </span>
                  <NumberField
                    value={draft.services[s][k]}
                    onChange={(n) => setRate(s, k, n)}
                    min={0}
                    step={1}
                    prefix="$"
                    ariaLabel={`${SERVICE_INFO[s].label} ${k}`}
                  />
                </label>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Add-ons */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Optional extras</h2>
            <p className="muted small card-intro">
              Charge a flat price, or a price per item (per window, per load of laundry…).
            </p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={addAddOn}>
            <Icon name="plus" size={18} />
            Add extra
          </button>
        </div>

        {draft.addOns.length === 0 ? (
          <p className="muted">No extras yet. Click “Add extra” to create one.</p>
        ) : (
          <ul className="addon-edit-list">
            {draft.addOns.map((a) => (
              <li className="addon-edit" key={a.id}>
                <Field label="Name" htmlFor={`ao-name-${a.id}`}>
                  <input
                    id={`ao-name-${a.id}`}
                    className="input"
                    value={a.name}
                    onChange={(e) => setAddOn(a.id, { name: e.target.value })}
                  />
                </Field>
                <Field label="Price" htmlFor={`ao-price-${a.id}`}>
                  <NumberField
                    id={`ao-price-${a.id}`}
                    value={a.price}
                    onChange={(n) => setAddOn(a.id, { price: n })}
                    prefix="$"
                    step={1}
                  />
                </Field>
                <Field label="Charged" htmlFor={`ao-unit-${a.id}`}>
                  <select
                    id={`ao-unit-${a.id}`}
                    className="input select"
                    value={a.unit}
                    onChange={(e) =>
                      setAddOn(a.id, {
                        unit: e.target.value === 'each' ? 'each' : 'flat',
                        unitLabel: e.target.value === 'each' ? a.unitLabel || 'item' : a.unitLabel,
                      })
                    }
                  >
                    <option value="flat">Once (flat price)</option>
                    <option value="each">Per item</option>
                  </select>
                </Field>
                <Field label="Item name" htmlFor={`ao-label-${a.id}`} hint={a.unit === 'each' ? 'e.g. window' : ' '}>
                  <input
                    id={`ao-label-${a.id}`}
                    className="input"
                    value={a.unitLabel}
                    disabled={a.unit !== 'each'}
                    placeholder={a.unit === 'each' ? 'window' : '—'}
                    onChange={(e) => setAddOn(a.id, { unitLabel: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  className="icon-btn danger addon-remove"
                  aria-label={`Remove ${a.name}`}
                  title="Remove"
                  onClick={() => removeAddOn(a.id)}
                >
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Estimate options */}
      <section className="card">
        <h2 className="card-title">Estimate options</h2>
        <div className="form-grid three">
          <Field
            label="Minimum charge"
            htmlFor="s-min"
            hint="Smaller jobs are raised to this amount."
          >
            <NumberField
              id="s-min"
              value={draft.minimumCharge}
              onChange={(n) => setDraft((d) => ({ ...d, minimumCharge: n }))}
              prefix="$"
              step={5}
            />
          </Field>
          <Field label="Sales tax" htmlFor="s-tax" hint="Leave at 0 if you don’t charge tax.">
            <NumberField
              id="s-tax"
              value={draft.taxRate}
              onChange={(n) => setDraft((d) => ({ ...d, taxRate: n }))}
              max={30}
              step={0.25}
              suffix="%"
            />
          </Field>
          <Field label="Estimate valid for" htmlFor="s-valid">
            <NumberField
              id="s-valid"
              value={draft.validDays}
              onChange={(n) => setDraft((d) => ({ ...d, validDays: Math.round(n) }))}
              min={1}
              max={365}
              suffix="days"
            />
          </Field>
          <Field
            label="Terms & notes on every estimate"
            htmlFor="s-terms"
            className="span-all"
          >
            <textarea
              id="s-terms"
              className="input textarea"
              rows={4}
              value={draft.terms}
              onChange={(e) => setDraft((d) => ({ ...d, terms: e.target.value }))}
            />
          </Field>
        </div>
        <p className="note">
          <Icon name="clock" size={16} />
          Price changes apply to new quotes and to quotes you edit. Saved quotes keep the prices they were
          created with.
        </p>
      </section>

      {/* Data */}
      <section className="card">
        <h2 className="card-title">Your data</h2>
        <p className="muted small card-intro">
          QuoteFlow stores everything in this browser only — nothing is uploaded. Download a backup
          regularly, especially before clearing your browser data or switching devices.
        </p>
        <div className="btn-row">
          <button type="button" className="btn btn-secondary" onClick={exportBackup}>
            <Icon name="download" size={18} />
            Download backup
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={18} />
            Restore from backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            onChange={onPickFile}
          />
          <button type="button" className="btn btn-secondary" onClick={() => setPending('sample')}>
            <Icon name="refresh" size={18} />
            Load sample data
          </button>
          <button type="button" className="btn btn-danger-outline" onClick={() => setPending('clear')}>
            <Icon name="trash" size={18} />
            Delete all quotes
          </button>
        </div>
      </section>

      {/* Sticky save bar */}
      <div className={`save-bar no-print${dirty ? ' is-visible' : ''}`} aria-hidden={!dirty}>
        <span>You have unsaved changes</span>
        <div className="btn-row">
          <button type="button" className="btn btn-ghost" onClick={discard} tabIndex={dirty ? 0 : -1}>
            Discard
          </button>
          <button type="button" className="btn btn-primary" onClick={save} tabIndex={dirty ? 0 : -1}>
            <Icon name="check" size={18} />
            Save settings
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={pending !== null}
        danger={pending === 'clear'}
        title={
          pending === 'clear'
            ? 'Delete all quotes?'
            : pending === 'sample'
              ? 'Replace your data with sample data?'
              : 'Restore this backup?'
        }
        confirmLabel={pending === 'clear' ? 'Delete all' : pending === 'sample' ? 'Load sample data' : 'Restore backup'}
        message={
          pending === 'clear' ? (
            <p>Every quote will be permanently removed. Your prices and business details are kept.</p>
          ) : pending === 'sample' ? (
            <p>Your current quotes, prices and business details will be replaced with the example data.</p>
          ) : pending ? (
            <p>
              This replaces everything in QuoteFlow with the backup ({pending.import.quotes.length} quotes).
            </p>
          ) : null
        }
        onConfirm={runPending}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
