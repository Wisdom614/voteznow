'use client';

import { AlertTriangle, Download, Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { formatDateTime, formatNumber } from '@/lib/i18n/locale';
import type {
  ActivityLogCounts,
  ActivityLogEntry,
  AuditCategory,
  AuditSeverity,
} from '@/lib/services/activity';
import adminStyles from '@/app/(admin)/admin/admin-page.module.css';
import styles from '@/app/(admin)/admin/activity/activity.module.css';

const CATEGORIES: AuditCategory[] = [
  'all',
  'security',
  'disputes',
  'votes',
  'payouts',
  'competitions',
  'governance',
];

function describeActivityAction(
  action: string,
  details: Record<string, unknown> | undefined,
  locale: string,
): string {
  const isFr = locale === 'fr';
  switch (action) {
    case 'security.webhook_invalid_signature':
      return isFr
        ? 'Signature de webhook invalide bloquée'
        : 'Blocked invalid payment webhook signature';
    case 'security.trans_id_mismatch':
      return isFr
        ? 'Incohérence de référence de transaction détectée'
        : 'Detected transaction reference mismatch';
    case 'security.payment_mismatch':
      return isFr
        ? 'Écart de montant de paiement bloqué'
        : 'Blocked payment amount mismatch';
    case 'security.unauthorized_access':
      return isFr
        ? `Accès non autorisé refusé (${String(details?.userRole ?? 'user')})`
        : `Denied unauthorized access (${String(details?.userRole ?? 'user')})`;
    case 'security.rate_limited':
      return isFr
        ? 'Limite de requêtes déclenchée (anti-abus)'
        : 'Rate limit triggered (anti-abuse)';
    case 'admin.transaction.reconciled':
      return isFr
        ? `Transaction resynchronisée (${String(details?.status ?? '')})`
        : `Reconciled transaction (${String(details?.status ?? '')})`;
    case 'dispute.created':
      return isFr
        ? `Litige ouvert : ${String(details?.refCode ?? '')} — ${String(details?.subject ?? '')}`
        : `Opened dispute ${String(details?.refCode ?? '')}: ${String(details?.subject ?? '')}`;
    case 'dispute.updated':
      return isFr
        ? `Litige ${String(details?.refCode ?? '')} marqué « ${String(details?.nextStatus ?? '')} »`
        : `Updated dispute ${String(details?.refCode ?? '')} to "${String(details?.nextStatus ?? '')}"`;
    case 'vote.fulfilled':
      return isFr
        ? `${String(details?.votes ?? '')} votes confirmés pour ${String(details?.contestantName ?? 'un candidat')}`
        : `Confirmed ${String(details?.votes ?? '')} votes for ${String(details?.contestantName ?? 'a contestant')}`;
    case 'payout.requested':
      return isFr
        ? `Demande de retrait : ${formatNumber(Number(details?.amountFcfa ?? 0), locale)} FCFA`
        : `Payout requested: ${formatNumber(Number(details?.amountFcfa ?? 0), locale)} FCFA`;
    case 'organizer.payout_phone.changed':
      return isFr
        ? 'Numéro de retrait organisateur modifié'
        : 'Organiser payout phone number changed';
    case 'competition.activated':
      return isFr
        ? `Compétition activée : « ${String(details?.title ?? '')} »`
        : `Activated competition "${String(details?.title ?? 'event')}"`;
    case 'competition.closed':
      return isFr
        ? `Compétition clôturée : « ${String(details?.title ?? '')} »`
        : `Closed competition "${String(details?.title ?? 'event')}"`;
    case 'event.draft.created':
      return isFr
        ? `Brouillon créé : « ${String(details?.title ?? '')} »`
        : `Created event draft "${String(details?.title ?? 'event')}"`;
    case 'event.voting_paused':
      return isFr ? 'Votes mis en pause sur un événement' : 'Paused voting on an event';
    case 'event.voting_resumed':
      return isFr ? 'Votes repris sur un événement' : 'Resumed voting on an event';
    case 'user.role.updated':
    case 'user.role.bootstrapped':
      return isFr
        ? `Rôle utilisateur mis à jour : ${String(details?.nextRole ?? '')}`
        : `Updated user role to ${String(details?.nextRole ?? '')}`;
    case 'platform.settings.updated':
      return isFr
        ? `Paramètres plateforme mis à jour (${details?.votingPaused ? 'GELÉ' : 'ACTIF'})`
        : `Platform settings updated (voting ${details?.votingPaused ? 'PAUSED' : 'ACTIVE'})`;
    default:
      return action;
  }
}

export function AdminActivityExplorer({
  initialLogs,
  initialCounts,
}: {
  initialLogs: ActivityLogEntry[];
  initialCounts: ActivityLogCounts;
}) {
  const locale = useLocale();
  const t = useTranslations('admin.activity');

  const [logs, setLogs] = useState<ActivityLogEntry[]>(initialLogs);
  const [counts, setCounts] = useState<ActivityLogCounts>(initialCounts);
  const [category, setCategory] = useState<AuditCategory>('all');
  const [severity, setSeverity] = useState<'all' | AuditSeverity>('all');
  const [query, setQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filterParams = useMemo(() => {
    const qs = new URLSearchParams();
    if (category !== 'all') qs.set('category', category);
    if (severity !== 'all') qs.set('severity', severity);
    if (query.trim()) qs.set('q', query.trim());
    if (fromDate) qs.set('from', `${fromDate}T00:00:00.000Z`);
    if (toDate) qs.set('to', `${toDate}T23:59:59.999Z`);
    return qs.toString();
  }, [category, severity, query, fromDate, toDate]);

  const exportHref = `/api/admin/activity/export${filterParams ? `?${filterParams}` : ''}`;

  const categoryLabel = (cat: AuditCategory): string => {
    switch (cat) {
      case 'security':
        return t('catSecurity');
      case 'disputes':
        return t('catDisputes');
      case 'votes':
        return t('catVotes');
      case 'payouts':
        return t('catPayouts');
      case 'competitions':
        return t('catCompetitions');
      case 'governance':
        return t('catGovernance');
      default:
        return t('catAll');
    }
  };

  const severityLabel = (sev: AuditSeverity): string => {
    if (sev === 'critical') return t('severityCritical');
    if (sev === 'warn') return t('severityWarn');
    return t('severityInfo');
  };

  async function runQuery(overrides?: {
    category?: AuditCategory;
    severity?: 'all' | AuditSeverity;
  }) {
    const nextCat = overrides?.category ?? category;
    const nextSev = overrides?.severity ?? severity;
    const qs = new URLSearchParams();
    if (nextCat !== 'all') qs.set('category', nextCat);
    if (nextSev !== 'all') qs.set('severity', nextSev);
    if (query.trim()) qs.set('q', query.trim());
    if (fromDate) qs.set('from', `${fromDate}T00:00:00.000Z`);
    if (toDate) qs.set('to', `${toDate}T23:59:59.999Z`);
    qs.set('limit', '100');

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/activity?${qs.toString()}`);
      const payload = (await res.json()) as {
        logs?: ActivityLogEntry[];
        counts?: ActivityLogCounts;
        error?: string;
      };
      if (!res.ok || !Array.isArray(payload.logs)) {
        setError(payload.error ?? t('loadErr'));
        return;
      }
      setLogs(payload.logs);
      if (payload.counts) setCounts(payload.counts);
    } catch {
      setError(t('loadErr'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={adminStyles.page}>
      <header className={adminStyles.heading}>
        <div>
          <p className="overline">{t('overline')}</p>
          <h1>
            {t('titleLead')} <em>{t('titleEm')}</em>
          </h1>
          <p>{t('subtitle')}</p>
        </div>
      </header>

      <section className={styles.statsGrid}>
        <article className={styles.statCard}>
          <b>{formatNumber(counts.total, locale)}</b>
          <span>{t('statTotal')}</span>
        </article>
        <article className={`${styles.statCard} ${styles.statCritical}`}>
          <b>{formatNumber(counts.critical, locale)}</b>
          <span>{t('statCritical')}</span>
        </article>
        <article className={`${styles.statCard} ${styles.statWarn}`}>
          <b>{formatNumber(counts.warn, locale)}</b>
          <span>{t('statWarn')}</span>
        </article>
        <article className={`${styles.statCard} ${styles.statSecurity}`}>
          <b>{formatNumber(counts.security, locale)}</b>
          <span>{t('statSecurity')}</span>
        </article>
      </section>

      <section className={adminStyles.card}>
        <form
          className={styles.filterBar}
          onSubmit={(e) => {
            e.preventDefault();
            void runQuery();
          }}
        >
          <div className={styles.searchWrap}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="search"
              className={`${styles.input} ${styles.searchInput}`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
            />
          </div>

          <select
            className={styles.select}
            value={severity}
            onChange={(e) => {
              const next = e.target.value as 'all' | AuditSeverity;
              setSeverity(next);
              void runQuery({ severity: next });
            }}
          >
            <option value="all">{t('severityAll')}</option>
            <option value="critical">{t('severityCritical')}</option>
            <option value="warn">{t('severityWarn')}</option>
            <option value="info">{t('severityInfo')}</option>
          </select>

          <div className={styles.dateRow}>
            <div className={styles.dateField}>
              <label htmlFor="act-from">{t('fromLabel')}</label>
              <input
                id="act-from"
                type="date"
                className={styles.input}
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className={styles.dateField}>
              <label htmlFor="act-to">{t('toLabel')}</label>
              <input
                id="act-to"
                type="date"
                className={styles.input}
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.actionRow}>
            <button type="submit" className={styles.primaryBtn} disabled={loading}>
              {loading ? t('loading') : t('applyFilters')}
            </button>
            <a className={styles.exportLink} href={exportHref}>
              <Download size={15} />
              {t('exportCsv')}
            </a>
          </div>
        </form>

        <div className={adminStyles.filterGroup} style={{ marginBottom: 14 }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`${adminStyles.filter} ${category === cat ? adminStyles.filterActive : ''}`}
              onClick={() => {
                setCategory(cat);
                void runQuery({ category: cat });
              }}
            >
              {categoryLabel(cat)}
            </button>
          ))}
        </div>

        {error && (
          <div className={styles.bannerErr} role="alert">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        {logs.length === 0 ? (
          <p className={styles.empty}>{t('noLogs')}</p>
        ) : (
          <div className={styles.list}>
            {logs.map((entry) => {
              const sevClass =
                entry.severity === 'critical'
                  ? styles.sevCritical
                  : entry.severity === 'warn'
                    ? styles.sevWarn
                    : styles.sevInfo;
              const badgeClass =
                entry.severity === 'critical'
                  ? styles.badgeCritical
                  : entry.severity === 'warn'
                    ? styles.badgeWarn
                    : styles.badgeInfo;

              return (
                <article key={entry.id} className={`${styles.logCard} ${sevClass}`}>
                  <div className={styles.logTop}>
                    <h3 className={styles.logTitle}>
                      {describeActivityAction(entry.action, entry.details, locale)}
                    </h3>
                    <div className={styles.badges}>
                      <span className={`${styles.badge} ${badgeClass}`}>
                        {severityLabel(entry.severity)}
                      </span>
                      <span className={styles.badge}>{categoryLabel(entry.category)}</span>
                    </div>
                  </div>

                  <div className={styles.meta}>
                    <span className={styles.mono}>{entry.action}</span>
                    <span>
                      {t('actorLabel')}: <span className={styles.mono}>{entry.actorUid}</span>
                    </span>
                    <span>
                      {t('targetLabel')}:{' '}
                      <span className={styles.mono}>
                        {entry.targetType}:{entry.targetId}
                      </span>
                    </span>
                    {entry.createdAt && <span>{formatDateTime(entry.createdAt, locale)}</span>}
                  </div>

                  {entry.details && Object.keys(entry.details).length > 0 && (
                    <details className={styles.detailsBox}>
                      <summary>{t('detailsToggle')}</summary>
                      <pre className={styles.detailsPre}>
                        {JSON.stringify(entry.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
