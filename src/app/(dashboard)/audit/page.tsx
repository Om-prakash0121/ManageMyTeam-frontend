'use client';

import { ALL_EVENT_TYPES, AppModule, Permission } from '@/contracts';
import { ChevronDown, ChevronRight, Filter, Shield } from 'lucide-react';
import { useState } from 'react';
import { useAuditLogs } from '../../../shared/api/queries';
import { Badge } from '../../../shared/components/ui/badge';
import { GlassCard } from '../../../shared/components/ui/glass-card';
import { ModuleGuard } from '../../../shared/components/layout/module-guard';
import { useAuthStore } from '../../../shared/stores/auth.store';

export default function AuditPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const [eventType, setEventType] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = useAuditLogs({ eventType: eventType || undefined });

  if (!hasPermission(Permission.audit_read)) {
    return (
      <GlassCard className="py-12 text-center">
        <Shield className="mx-auto mb-2 h-8 w-8 text-red-400" />
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Access Denied</h3>
        <p className="mt-1 text-xs text-red-400">Admin audit permission required.</p>
      </GlassCard>
    );
  }

  const logs = data?.items ?? [];

  return (
    <ModuleGuard module={AppModule.AUDIT}>
      <div className="space-y-3">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
              Audit Trail
            </h1>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">
              Immutable domain event log across IAM, Team, Projects, and Tasks
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Filter className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
            >
              <option value="">All Events ({ALL_EVENT_TYPES.length})</option>
              {ALL_EVENT_TYPES.map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Main Audit Display */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-sm text-[var(--text-muted)]">
            <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
            Loading audit events...
          </div>
        ) : logs.length === 0 ? (
          <GlassCard className="py-8 text-center text-sm text-[var(--text-muted)]">
            No domain events recorded yet.
          </GlassCard>
        ) : (
          <>
            {/* Mobile Card View (< sm) */}
            <div className="space-y-2.5 sm:hidden">
              {logs.map((log) => {
                const isExpanded = expandedId === log.id;
                return (
                  <GlassCard key={log.id} className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge label={log.eventType} showDot />
                      <span className="text-[10px] text-[var(--text-muted)] font-mono">
                        {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                      <span className="text-[var(--text-muted)] font-medium">Aggregate:</span>
                      <span className="font-mono text-brand-400">
                        {log.aggregateType}:{log.aggregateId.slice(0, 8)}
                      </span>
                    </div>

                    <button
                      onClick={() => setExpandedId(isExpanded ? null : log.id)}
                      className="flex w-full items-center justify-between rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-brand-400"
                    >
                      <span>{isExpanded ? 'Hide Payload' : 'Inspect JSON'}</span>
                      {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                    </button>

                    {isExpanded && (
                      <pre className="overflow-x-auto rounded-md bg-[var(--bg-app)] p-2.5 text-[10px] text-emerald-400 font-mono leading-relaxed border border-[var(--border)]">
                        {JSON.stringify(log.payload, null, 2)}
                      </pre>
                    )}
                  </GlassCard>
                );
              })}
            </div>

            {/* Desktop Table View (>= sm) */}
            <div className="hidden sm:block">
              <GlassCard noPadding className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Timestamp</th>
                      <th className="px-4 py-3 font-medium">Event Type</th>
                      <th className="px-4 py-3 font-medium">Aggregate</th>
                      <th className="px-4 py-3 font-medium">Correlation ID</th>
                      <th className="px-4 py-3 font-medium">Payload</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-muted)]">
                    {logs.map((log) => {
                      const isExpanded = expandedId === log.id;
                      return (
                        <tr key={log.id} className="hover:bg-[var(--bg-hover)] transition">
                          <td className="whitespace-nowrap px-4 py-3 text-[var(--text-muted)] font-mono text-xs">
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <Badge label={log.eventType} showDot />
                          </td>
                          <td className="px-4 py-3 font-mono text-brand-400 text-xs">
                            {log.aggregateType}:{log.aggregateId.slice(0, 8)}
                          </td>
                          <td className="px-4 py-3 font-mono text-[var(--text-muted)] text-xs">
                            {log.correlationId?.slice(0, 12) ?? '—'}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => setExpandedId(isExpanded ? null : log.id)}
                              className="text-xs font-medium text-brand-400 hover:underline transition"
                            >
                              {isExpanded ? 'Hide' : 'Inspect'}
                            </button>
                            {isExpanded && (
                              <pre className="mt-2 max-w-md overflow-x-auto rounded-md bg-[var(--bg-app)] p-2.5 text-[10px] text-emerald-400 font-mono leading-relaxed border border-[var(--border)]">
                                {JSON.stringify(log.payload, null, 2)}
                              </pre>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </GlassCard>
            </div>
          </>
        )}
      </div>
    </ModuleGuard>
  );
}
