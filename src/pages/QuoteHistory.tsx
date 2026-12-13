import { useMemo, useState } from 'react';
import { SERVICE_INFO, STATUS_LABEL, STATUS_ORDER } from '../constants';
import { Icon } from '../components/Icon';
import { useToast } from '../components/Toast';
import { ConfirmDialog, EmptyState, PageHeader, StatusBadge } from '../components/ui';
import { downloadFile, quotesToCsv } from '../lib/download';
import { formatDate, formatMoney, toDateInputValue } from '../lib/format';
import { href, navigate, paths } from '../lib/router';
import { useStore } from '../store';
import type { Quote, QuoteStatus } from '../types';

type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest';

export function QuoteHistory() {
  const { data, deleteQuote } = useStore();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<QuoteStatus | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [toDelete, setToDelete] = useState<Quote | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.quotes.filter((quote) => {
      if (status !== 'all' && quote.status !== status) return false;
      if (!q) return true;
      return [
        quote.number,
        quote.customer.name,
        quote.customer.email,
        quote.customer.address,
        SERVICE_INFO[quote.service].label,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sort) {
        case 'oldest':
          return a.createdAt.localeCompare(b.createdAt);
        case 'highest':
          return b.totals.total - a.totals.total;
        case 'lowest':
          return a.totals.total - b.totals.total;
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
    return sorted;
  }, [data.quotes, query, status, sort]);

  const exportCsv = () => {
    downloadFile(
      `quoteflow-quotes-${toDateInputValue(new Date())}.csv`,
      quotesToCsv(visible),
      'text/csv;charset=utf-8',
    );
    toast(`Exported ${visible.length} quote${visible.length === 1 ? '' : 's'} to CSV.`);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteQuote(toDelete.id);
    toast(`${toDelete.number} deleted.`);
    setToDelete(null);
  };

  const rowActions = (q: Quote) => (
    <div className="row-actions">
      <a className="icon-btn" href={href(paths.quote(q.id))} aria-label={`View ${q.number}`} title="View estimate">
        <Icon name="eye" size={18} />
      </a>
      <a className="icon-btn" href={href(paths.edit(q.id))} aria-label={`Edit ${q.number}`} title="Edit">
        <Icon name="pencil" size={18} />
      </a>
      <button
        type="button"
        className="icon-btn"
        aria-label={`Duplicate ${q.number}`}
        title="Duplicate"
        onClick={() => navigate(paths.duplicate(q.id))}
      >
        <Icon name="copy" size={18} />
      </button>
      <button
        type="button"
        className="icon-btn danger"
        aria-label={`Delete ${q.number}`}
        title="Delete"
        onClick={() => setToDelete(q)}
      >
        <Icon name="trash" size={18} />
      </button>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Quotes"
        subtitle={`${data.quotes.length} total · saved in this browser`}
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={exportCsv}
              disabled={visible.length === 0}
            >
              <Icon name="download" size={18} />
              Export CSV
            </button>
            <a className="btn btn-primary" href={href(paths.newQuote)}>
              <Icon name="plus" size={18} />
              New quote
            </a>
          </>
        }
      />

      <div className="card toolbar-card">
        <div className="toolbar">
          <div className="search">
            <Icon name="search" size={18} />
            <input
              className="input"
              type="search"
              placeholder="Search name, email, address or quote #"
              aria-label="Search quotes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="input select"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value as QuoteStatus | 'all')}
          >
            <option value="all">All statuses</option>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <select
            className="input select"
            aria-label="Sort quotes"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest">Highest total</option>
            <option value="lowest">Lowest total</option>
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="card">
          {data.quotes.length === 0 ? (
            <EmptyState icon="file" title="No quotes yet">
              <p>Your quote history will appear here.</p>
              <a className="btn btn-primary" href={href(paths.newQuote)}>
                <Icon name="plus" size={18} />
                Create a quote
              </a>
            </EmptyState>
          ) : (
            <EmptyState icon="search" title="No quotes match your filters">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setQuery('');
                  setStatus('all');
                }}
              >
                Clear filters
              </button>
            </EmptyState>
          )}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card table-card only-wide">
            <table className="table">
              <thead>
                <tr>
                  <th>Quote</th>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th className="num">Total</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <a className="link strong" href={href(paths.quote(q.id))}>
                        {q.number}
                      </a>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <strong>{q.customer.name}</strong>
                        <span className="muted small">{q.customer.address}</span>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <span>{SERVICE_INFO[q.service].label}</span>
                        <span className="muted small">
                          {q.bedrooms} bd · {q.bathrooms} ba
                        </span>
                      </div>
                    </td>
                    <td>{formatDate(q.createdAt)}</td>
                    <td>
                      <StatusBadge status={q.status} />
                    </td>
                    <td className="num strong">{formatMoney(q.totals.total)}</td>
                    <td>{rowActions(q)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="quote-cards only-narrow">
            {visible.map((q) => (
              <li key={q.id} className="card quote-card">
                <a className="quote-card-main" href={href(paths.quote(q.id))}>
                  <div className="qc-top">
                    <span className="link strong">{q.number}</span>
                    <StatusBadge status={q.status} />
                  </div>
                  <strong className="qc-name">{q.customer.name}</strong>
                  <span className="muted small">{q.customer.address}</span>
                  <div className="qc-bottom">
                    <span className="muted small">
                      {SERVICE_INFO[q.service].label} · {formatDate(q.createdAt)}
                    </span>
                    <strong>{formatMoney(q.totals.total)}</strong>
                  </div>
                </a>
                {rowActions(q)}
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        danger
        title="Delete this quote?"
        confirmLabel="Delete quote"
        message={
          toDelete ? (
            <p>
              <strong>{toDelete.number}</strong> for {toDelete.customer.name} (
              {formatMoney(toDelete.totals.total)}) will be permanently removed. This can’t be undone.
            </p>
          ) : null
        }
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
