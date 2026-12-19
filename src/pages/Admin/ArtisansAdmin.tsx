import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Wrench, RefreshCw, Users, Tag, History, Megaphone, Briefcase } from 'lucide-react';
import {
  adminFetchAllArtisans,
  adminFetchStats,
  fetchArtisanTrades,
  adminFetchAuditLogs,
} from '../../services/artisan.api';
import {
  ArtisanProfile,
  ArtisanStatsSummary,
  ArtisanStatus,
  ArtisanTrade,
  ArtisanAdminAuditLog,
} from '../../types/artisan';
import { isArtisanRtl, localizeTradeName } from '../../utils/artisanI18n';
import { AdminArtisansTable } from '../../components/Admin/artisans/AdminArtisansTable';
import { AdminTradesManager } from '../../components/Admin/artisans/AdminTradesManager';
import { AdminAuditLogsList } from '../../components/Admin/artisans/AdminAuditLogsList';
import { AdminStatusModal } from '../../components/Admin/artisans/AdminStatusModal';
import { AdminArtisanAdsTab } from '../../components/Admin/artisans/AdminArtisanAdsTab';
import { AdminArtisanOffersTab } from '../../components/Admin/artisans/AdminArtisanOffersTab';
import { safeLogger } from "../../utils/logger";

type AdminArtisanTab = 'artisans' | 'offers' | 'ads' | 'trades' | 'audit';

export const ArtisansAdmin: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<AdminArtisanTab>('artisans');
  const [stats, setStats] = useState<ArtisanStatsSummary | null>(null);
  const [artisans, setArtisans] = useState<ArtisanProfile[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [trades, setTrades] = useState<ArtisanTrade[]>([]);
  const [auditLogs, setAuditLogs] = useState<ArtisanAdminAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<ArtisanStatus | 'all'>('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [tradeFilter, setTradeFilter] = useState('');
  const [selectedArtisan, setSelectedArtisan] = useState<ArtisanProfile | null>(null);
  const [actionTargetStatus, setActionTargetStatus] = useState<ArtisanStatus | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, artisansData, tradesData, logsData] = await Promise.all([
        adminFetchStats(),
        adminFetchAllArtisans({
          status: statusFilter,
          search: searchFilter || undefined,
          tradeId: tradeFilter || undefined,
        }),
        fetchArtisanTrades(),
        adminFetchAuditLogs(),
      ]);
      setStats(statsData);
      setArtisans(artisansData.artisans);
      setTotalCount(artisansData.total);
      setTrades(tradesData);
      setAuditLogs(logsData);
    } catch (err) {
      safeLogger.error('Error loading admin artisan view', { err: err });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchFilter, tradeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const kpis = [
    { key: 'total', label: t('oa.adm.kpi_total'), val: stats?.totalArtisans || 0, cls: 'text-slate-900', subCls: 'text-slate-400' },
    { key: 'pending', label: t('oa.adm.kpi_pending'), val: stats?.pendingCount || 0, cls: 'text-amber-600', subCls: 'text-amber-600' },
    { key: 'review', label: t('oa.adm.kpi_review'), val: stats?.underReviewCount || 0, cls: 'text-blue-600', subCls: 'text-blue-600' },
    { key: 'approved', label: t('oa.adm.kpi_approved'), val: stats?.approvedCount || 0, cls: 'text-emerald-600', subCls: 'text-emerald-600' },
    { key: 'blocked', label: t('oa.adm.kpi_blocked'), val: (stats?.rejectedCount || 0) + (stats?.suspendedCount || 0), cls: 'text-red-600', subCls: 'text-red-600' },
    { key: 'quotes', label: t('oa.adm.kpi_quotes'), val: stats?.totalQuoteRequests || 0, cls: 'text-purple-600', subCls: 'text-purple-600' },
  ];

  const tabs: Array<{ id: AdminArtisanTab; label: string; icon: React.ReactNode; highlight?: boolean }> = [
    { id: 'artisans', label: t('oa.adm.tab_artisans', { count: totalCount }), icon: <Users className="w-4 h-4" /> },
    { id: 'offers', label: t('oa.adm.tab_offers'), icon: <Briefcase className="w-4 h-4" /> },
    { id: 'ads', label: t('oa.adm.tab_ads'), icon: <Megaphone className="w-4 h-4" />, highlight: true },
    { id: 'trades', label: t('oa.adm.tab_trades', { count: trades.length }), icon: <Tag className="w-4 h-4" /> },
    { id: 'audit', label: t('oa.adm.tab_audit', { count: auditLogs.length }), icon: <History className="w-4 h-4" /> },
  ];

  return (
    <div id="admin-artisans-page" dir={isArtisanRtl(i18n.language) ? 'rtl' : 'ltr'} className="space-y-8 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 font-bold">
              <Wrench className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">{t('oa.adm.title')}</h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">{t('oa.adm.subtitle')}</p>
        </div>

        <button
          onClick={() => loadData()}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-colors self-start cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{t('oa.adm.refresh')}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.map((kpi) => (
          <div key={kpi.key} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <p className={`text-xs font-bold uppercase ${kpi.subCls}`}>{kpi.label}</p>
            <p className={`text-2xl font-black mt-1 tabular-nums ${kpi.cls}`}>{kpi.val}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : tab.highlight
                  ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200/80'
                  : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'artisans' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ArtisanStatus | 'all')}
              className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
            >
              <option value="all">{t('oa.adm.all_statuses')}</option>
              <option value="pending">{t('oa.adm.st_pending_new')}</option>
              <option value="under_review">{t('oa.adm.st_under_review')}</option>
              <option value="approved">{t('oa.adm.st_approved_active')}</option>
              <option value="rejected">{t('oa.adm.st_rejected')}</option>
              <option value="suspended">{t('oa.adm.st_suspended')}</option>
              <option value="blocked">{t('oa.adm.st_blocked')}</option>
            </select>

            <select
              value={tradeFilter}
              onChange={(e) => setTradeFilter(e.target.value)}
              className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
            >
              <option value="">{t('oa.adm.all_trades')}</option>
              {trades.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {localizeTradeName(tr.id, tr.name, i18n.language)}
                </option>
              ))}
            </select>

            <form onSubmit={handleSearch} className="flex-1 min-w-[220px] flex gap-2">
              <input
                type="text"
                placeholder={t('oa.adm.search_ph')}
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
              />
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                {t('oa.adm.filter_btn')}
              </button>
            </form>
          </div>

          <AdminArtisansTable
            artisans={artisans}
            onOpenStatusModal={(art, targetStatus) => {
              setSelectedArtisan(art);
              setActionTargetStatus(targetStatus);
            }}
          />
        </div>
      )}

      {activeTab === 'offers' && <AdminArtisanOffersTab trades={trades} />}
      {activeTab === 'ads' && <AdminArtisanAdsTab trades={trades} />}
      {activeTab === 'trades' && <AdminTradesManager trades={trades} onTradesUpdated={loadData} />}
      {activeTab === 'audit' && <AdminAuditLogsList auditLogs={auditLogs} />}

      <AdminStatusModal
        artisan={selectedArtisan}
        targetStatus={actionTargetStatus}
        onClose={() => {
          setSelectedArtisan(null);
          setActionTargetStatus(null);
        }}
        onSuccess={loadData}
      />
    </div>
  );
};
