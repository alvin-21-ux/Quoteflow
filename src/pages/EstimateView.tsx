import { useState } from 'react';
import { SERVICE_INFO, STATUS_LABEL, STATUS_ORDER } from '../constants';
import { Icon } from '../components/Icon';
import { useToast } from '../components/Toast';
import { ConfirmDialog, EmptyState, StatusBadge, Totals } from '../components/ui';
import { addDays, formatDate, formatDateLong, formatMoney, formatQty } from '../lib/format';
import { href, navigate, paths } from '../lib/router';
import { useStore } from '../store';
import type { QuoteStatus } from '../types';

export function EstimateView({ quoteId }: { quoteId: string }) {
  const { data, setStatus, deleteQuote } = useStore();
  const toast = useToast();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const quote = data.quotes.find((q) => q.id === quoteId);
  const { business, validDays, terms } = data.settings;

  if (!quote) {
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

  const handlePrint = () => {
    // The browser uses the page title as the default PDF file name.
    const previous = document.title;
    document.title = `Estimate ${quote.number} - ${quote.customer.name}`;
    const restore = () => {
      document.title = previous;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
  };

  const changeStatus = (status: QuoteStatus) => {
    setStatus(quote.id, status);
    toast(`${quote.number} marked as ${STATUS_LABEL[status].toLowerCase()}.`);
  };

  const handleDelete = () => {
    deleteQuote(quote.id);
    toast(`${quote.number} deleted.`);
    navigate(paths.quotes);
  };

  const validUntil = addDays(quote.createdAt, validDays);
  const info = SERVICE_INFO[quote.service];
  const bizInitial = business.name.trim().charAt(0).toUpperCase() || 'Q';
  const customerMailto = quote.customer.email
    ? `mailto:${quote.customer.email}?subject=${encodeURIComponent(
        `Your cleaning estimate ${quote.number} from ${business.name}`,
      )}&body=${encodeURIComponent(
        `Hi ${quote.customer.name.split(' ')[0]},\n\nThank you for your interest! Your estimate ${quote.number} is ${formatMoney(
          quote.totals.total,
        )}.\n\nI've attached the PDF estimate. Let me know if you'd like to book a date.\n\n${business.ownerName || business.name}\n${business.phone}`,
      )}`
    : '';

  return (
    <>
      {/* Toolbar (hidden when printing) */}
      <div className="estimate-toolbar no-print">
        <a className="btn btn-ghost" href={href(paths.quotes)}>
          <Icon name="arrow-left" size={18} />
          All quotes
        </a>

        <div className="estimate-actions">
          <label className="status-select">
            <span className="sr-only">Quote status</span>
            <select
              className="input select"
              value={quote.status}
              onChange={(e) => changeStatus(e.target.value as QuoteStatus)}
            >
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
          {customerMailto && (
            <a className="btn btn-secondary" href={customerMailto}>
              <Icon name="mail" size={18} />
              Email
            </a>
          )}
          <a className="btn btn-secondary" href={href(paths.edit(quote.id))}>
            <Icon name="pencil" size={18} />
            Edit
          </a>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(paths.duplicate(quote.id))}>
            <Icon name="copy" size={18} />
            Duplicate
          </button>
          <button type="button" className="btn btn-primary" onClick={handlePrint}>
            <Icon name="printer" size={18} />
            Print / Save PDF
          </button>
          <button
            type="button"
            className="icon-btn danger"
            aria-label="Delete quote"
            title="Delete quote"
            onClick={() => setConfirmingDelete(true)}
          >
            <Icon name="trash" size={18} />
          </button>
        </div>
      </div>

      <p className="print-tip no-print">
        <Icon name="printer" size={16} /> Tip: choose <strong>“Save as PDF”</strong> as the destination in your
        browser’s print window to download a PDF you can email.
      </p>

      {/* The estimate document */}
      <article className="estimate" aria-label={`Estimate ${quote.number}`}>
        <header className="est-head">
          <div className="est-biz">
            <div className="est-logo" aria-hidden="true">
              {bizInitial}
            </div>
            <div>
              <h2 className="est-biz-name">{business.name}</h2>
              <div className="est-biz-lines">
                {business.address && <div>{business.address}</div>}
                {(business.phone || business.email) && (
                  <div>{[business.phone, business.email].filter(Boolean).join(' · ')}</div>
                )}
              </div>
            </div>
          </div>
          <div className="est-title">
            <span className="est-word">Estimate</span>
            <strong className="est-number">{quote.number}</strong>
            <span className="no-print">
              <StatusBadge status={quote.status} />
            </span>
          </div>
        </header>

        <section className="est-meta">
          <div>
            <h3>Prepared for</h3>
            <p className="est-strong">{quote.customer.name}</p>
            {quote.customer.email && <p>{quote.customer.email}</p>}
            {quote.customer.phone && <p>{quote.customer.phone}</p>}
          </div>
          <div>
            <h3>Property</h3>
            <p className="est-strong">{quote.customer.address}</p>
            <p>
              {formatQty(quote.bedrooms)} bedroom{quote.bedrooms === 1 ? '' : 's'} ·{' '}
              {formatQty(quote.bathrooms)} bathroom{quote.bathrooms === 1 ? '' : 's'}
            </p>
          </div>
          <div>
            <h3>Details</h3>
            <p>
              <span className="est-k">Date</span> {formatDate(quote.createdAt)}
            </p>
            <p>
              <span className="est-k">Valid until</span> {formatDate(validUntil)}
            </p>
            {quote.preferredDate && (
              <p>
                <span className="est-k">Preferred date</span> {formatDateLong(quote.preferredDate)}
              </p>
            )}
          </div>
        </section>

        <section className="est-service">
          <h3>Service</h3>
          <p className="est-strong">{info.label}</p>
          <ul className="est-includes">
            {info.includes.map((line) => (
              <li key={line}>
                <Icon name="check" size={14} />
                {line}
              </li>
            ))}
          </ul>
        </section>

        <table className="est-table">
          <thead>
            <tr>
              <th>Description</th>
              <th className="num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {quote.lineItems.map((l) => (
              <tr key={l.id}>
                <td>
                  {l.label}
                  {l.detail && <span className="est-detail"> — {l.detail}</span>}
                </td>
                <td className="num">{formatMoney(l.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="est-totals">
          <Totals totals={quote.totals} />
        </div>

        {quote.notes && (
          <section className="est-notes">
            <h3>Notes</h3>
            <p>{quote.notes}</p>
          </section>
        )}

        {terms && (
          <section className="est-notes">
            <h3>Terms</h3>
            <p>{terms}</p>
          </section>
        )}

        <footer className="est-foot">
          Thank you for choosing {business.name}
          {business.ownerName ? ` — ${business.ownerName}` : ''}.
        </footer>
      </article>

      <ConfirmDialog
        open={confirmingDelete}
        danger
        title="Delete this quote?"
        confirmLabel="Delete quote"
        message={
          <p>
            <strong>{quote.number}</strong> for {quote.customer.name} will be permanently removed. This can’t
            be undone.
          </p>
        }
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      />
    </>
  );
}
