import React from 'react';
import { useTranslation } from 'react-i18next';
import { History, Shield, User, Info } from 'lucide-react';
import { ArtisanAdminAuditLog } from '../../../types/artisan';
import { getArtisanIntlLocale } from '../../../utils/artisanI18n';

interface AdminAuditLogsListProps {
  auditLogs: ArtisanAdminAuditLog[];
}

export const AdminAuditLogsList: React.FC<AdminAuditLogsListProps> = ({ auditLogs }) => {
  const { t, i18n } = useTranslation();

  if (!auditLogs || auditLogs.length === 0) {
    return (
      <div className="bg-white p-12 rounded-2xl border border-zinc-200 text-center">
        <History className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
        <p className="text-zinc-500 font-medium text-sm">{t('oa.adm.audit_empty')}</p>
      </div>
    );
  }

  const getActionColor = (action: string) => {
    switch (action) {
      case 'approve': return 'bg-emerald-100 text-emerald-800';
      case 'reject':
      case 'block': return 'bg-red-100 text-red-800';
      case 'suspend': return 'bg-amber-100 text-amber-800';
      default: return 'bg-zinc-100 text-zinc-800';
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'approve': return t('oa.adm.badge_approved');
      case 'reject': return t('oa.adm.badge_rejected');
      case 'suspend': return t('oa.adm.badge_suspended');
      case 'block': return t('oa.adm.badge_blocked');
      default: return action;
    }
  };

  const intlLocale = getArtisanIntlLocale(i18n.language);

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 shadow-xs overflow-hidden">
      <div className="p-4 border-b border-zinc-200 flex items-center justify-between">
        <h3 className="font-bold text-zinc-900 text-sm flex items-center gap-2">
          <Shield className="w-4 h-4 text-amber-600" />
          <span>{t('oa.adm.audit_title')}</span>
        </h3>
        <span className="text-xs text-zinc-500 font-mono font-bold">
          {t('oa.adm.audit_entries', { count: auditLogs.length })}
        </span>
      </div>

      <div className="divide-y divide-zinc-100">
        {auditLogs.map((log) => (
          <div key={log.id} className="p-4 hover:bg-zinc-50/50 transition-colors flex items-start gap-3">
            <div className="p-2 rounded-2xl bg-zinc-100 text-zinc-600 shrink-0 mt-0.5">
              <User className="w-4 h-4" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-zinc-900 text-xs">{log.adminEmail || log.adminUid}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${getActionColor(log.action)}`}>
                  {getActionLabel(log.action)}
                </span>
                <span className="text-[11px] text-zinc-400 font-mono ms-auto" dir="ltr">
                  {new Date(log.timestamp).toLocaleString(intlLocale)}
                </span>
              </div>

              <p className="text-xs text-zinc-700 font-medium mt-1 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span>{log.details}</span>
              </p>

              {log.targetName && (
                <p className="text-[11px] text-zinc-500 font-bold mt-0.5">
                  {t('oa.adm.audit_target')} {log.targetName} ({log.targetType})
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
