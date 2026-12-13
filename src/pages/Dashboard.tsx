import { useMemo } from 'react';
import { PENDING_STATUSES, SERVICE_INFO, STATUS_LABEL, STATUS_ORDER } from '../constants';
import { Icon, type IconName } from '../components/Icon';
import { EmptyState, PageHeader, StatusBadge } from '../components/ui';
import { formatDate, formatMoney, formatMoneyCompact, formatMoneyWhole, plural } from '../lib/format';
import { href, paths } from '../lib/router';
import { useStore } from '../store';
import type { QuoteStatus } from '../types';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function StatCard({
  icon,
  label,
  value,
  sub,
  tone = 'green',
}: {
  icon: IconName;
  label: string;
  value: string;
  sub: string;
  tone?: 'green' | 'blue' | 'amber' | 'slate';
}) {
  return (
    <div className="card stat">
      <div className={`stat-icon tone-${tone}`}>
        <Icon name={icon} size={20} />
      </div>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        <span className="stat-sub">{sub}</span>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { data } = useStore();
  const { quotes, settings } = data;

  const stats = useMemo(() => {
    const pending = quotes.filter((q) => PENDING_STATUSES.includes(q.status));
    const accepted = quotes.filter((q) => q.status === 'accepted');
    const sum = (list: typeof quotes) => list.reduce((s, q) => s + q.totals.total, 0);

    const counts = STATUS_ORDER.reduce(
      (acc, s) => ({ ...acc, [s]: quotes.filter((q) => q.status === s).length }),
      {} as Record<QuoteStatus, number>,
    );

    // Last 6 calendar months of quoted value (declined quotes excluded).
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('en-US', { month: 'short' }), value: 0 };
    });
    for (const q of quotes) {
      if (q.status === 'declined') continue;
      const d = new Date(q.createdAt);
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) m.value += q.totals.total;
    }

    return {
      pendingCount: pending.length,
      pendingValue: sum(pending),
      acceptedCount: accepted.length,
      acceptedValue: sum(accepted),
      estimatedRevenue: sum(pending) + sum(accepted),
      counts,
      months,
      maxMonth: Math.max(1, ...months.map((m) => m.value)),
    };
  }, [quotes]);

  const recent = quotes.slice(0, 5);

  return (
    <>
      <PageHeader
        title={`${greeting()}${settings.business.ownerName ? `, ${settings.business.ownerName.split(' ')[0]}` : ''}`}
        subtitle="Here’s how your quotes are doing."
        actions={
          <a className="btn btn-primary" href={href(paths.newQuote)}>
            <Icon name="plus" size={18} />
            New quote
          </a>
        }
      />

      {quotes.length === 0 ? (
        <div className="card">
          <EmptyState icon="file" title="No quotes yet">
            <p>Create your first estimate in under a minute.</p>
            <a className="btn btn-primary" href={href(paths.newQuote)}>
              <Icon name="plus" size={18} />
              Create a quote
            </a>
          </EmptyState>
        </div>
      ) : (
        <>
          <section className="stat-grid" aria-label="Summary">
            <StatCard
              icon="file"
              label="Total quotes"
              value={String(quotes.length)}
              sub={`${plural(stats.acceptedCount, 'accepted quote')}`}
              tone="green"
            />
            <StatCard
              icon="clock"
              label="Pending quotes"
              value={String(stats.pendingCount)}
              sub={`${formatMoneyWhole(stats.pendingValue)} awaiting a decision`}
              tone="amber"
            />
            <StatCard
              icon="dollar"
              label="Estimated revenue"
              value={formatMoneyWhole(stats.estimatedRevenue)}
              sub="Accepted + pending quotes"
              tone="blue"
            />
            <StatCard
              icon="check"
              label="Won so far"
              value={formatMoneyWhole(stats.acceptedValue)}
              sub={`From ${plural(stats.acceptedCount, 'accepted quote')}`}
              tone="slate"
            />
          </section>

          <div className="dash-grid">
            <section className="card" aria-labelledby="chart-title">
              <div className="card-head">
                <h2 id="chart-title">Quoted value by month</h2>
                <span className="muted small">Excludes declined</span>
              </div>
              <div className="bars" role="img" aria-label="Bar chart of quoted value for the last six months">
                {stats.months.map((m) => (
                  <div className="bar-col" key={m.key}>
                    <span className="bar-value">{m.value > 0 ? formatMoneyCompact(m.value) : ''}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ height: `${Math.max(m.value > 0 ? 4 : 0, (m.value / stats.maxMonth) * 100)}%` }}
                      />
                    </div>
                    <span className="bar-label">{m.label}</span>
                  </div>
                ))}
              </div>

              <div className="status-split">
                <div className="split-bar" aria-hidden="true">
                  {STATUS_ORDER.map((s) =>
                    stats.counts[s] > 0 ? (
                      <span
                        key={s}
                        className={`split-seg seg-${s}`}
                        style={{ flexGrow: stats.counts[s] }}
                      />
                    ) : null,
                  )}
                </div>
                <ul className="split-legend">
                  {STATUS_ORDER.map((s) => (
                    <li key={s}>
                      <span className={`dot dot-${s}`} />
                      {STATUS_LABEL[s]} <strong>{stats.counts[s]}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="card" aria-labelledby="recent-title">
              <div className="card-head">
                <h2 id="recent-title">Recent quotes</h2>
                <a className="link" href={href(paths.quotes)}>
                  View all
                </a>
              </div>
              <ul className="recent-list">
                {recent.map((q) => (
                  <li key={q.id}>
                    <a className="recent-item" href={href(paths.quote(q.id))}>
                      <div className="recent-main">
                        <strong>{q.customer.name}</strong>
                        <span className="muted small">
                          {SERVICE_INFO[q.service].label} · {formatDate(q.createdAt)}
                        </span>
                      </div>
                      <div className="recent-side">
                        <strong>{formatMoney(q.totals.total)}</strong>
                        <StatusBadge status={q.status} />
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </>
  );
}
