import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/AuthContext';
import { BookingCategoryCard } from '../data/artisanBookingCategories';
import { getCommunesForWilaya } from '../../../data/artisanGeo';
import { createArtisanJobBroadcast } from '../../../services/artisan.api';
import { ArtisanJobBroadcast } from '../../../types/artisan';
import { localizeArtisanError, localizeTradeName } from '../../../utils/artisanI18n';

export interface UseArtisanBroadcastProps {
  category: BookingCategoryCard | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (broadcast: ArtisanJobBroadcast) => void;
}

export function useArtisanBroadcastForm({
  category,
  isOpen,
  onClose,
  onSuccess,
}: UseArtisanBroadcastProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();

  const [selectedPreset, setSelectedPreset] = React.useState<string>('');
  const [title, setTitle] = React.useState<string>('');
  const [description, setDescription] = React.useState<string>('');
  const [urgency, setUrgency] = React.useState<'urgent' | 'standard' | 'flexible'>('standard');
  const [wilaya, setWilaya] = React.useState<string>('16 Alger');
  const [commune, setCommune] = React.useState<string>('');
  const [budget, setBudget] = React.useState<string>('');
  const [clientName, setClientName] = React.useState<string>('');
  const [clientPhone, setClientPhone] = React.useState<string>('');

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submittedBroadcast, setSubmittedBroadcast] = React.useState<ArtisanJobBroadcast | null>(null);

  React.useEffect(() => {
    if (user) {
      if (typeof user.displayName === 'string' && user.displayName) setClientName(user.displayName);
      const phoneVal = (user as { phone?: unknown; phoneNumber?: unknown }).phone || (user as { phone?: unknown; phoneNumber?: unknown }).phoneNumber;
      if (typeof phoneVal === 'string' && phoneVal) {
        setClientPhone(phoneVal);
      }
    }
  }, [user]);

  React.useEffect(() => {
    if (category) {
      setSelectedPreset('');
      setTitle('');
      setDescription('');
      setSubmittedBroadcast(null);
      setError(null);
    }
  }, [category]);

  const communes = getCommunesForWilaya(wilaya);

  const handleSelectPreset = (preset: string) => {
    setSelectedPreset(preset);
    setTitle(preset);
    if (!description) {
      const tradeLabel = category
        ? localizeTradeName(category.id, category.name, i18n.language)
        : t('oa.broadcasts.trade_fallback');
      setDescription(t('oa.broadcasts.preset_desc_tpl', { trade: tradeLabel, preset }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!category) return;
    if (!title.trim()) {
      setError(t('oa.broadcasts.err_title'));
      return;
    }
    if (!description.trim()) {
      setError(t('oa.broadcasts.err_desc'));
      return;
    }
    if (!clientName.trim() || !clientPhone.trim()) {
      setError(t('oa.broadcasts.err_contact'));
      return;
    }

    const cleanPhone = clientPhone.replace(/\s+/g, '');
    if (!/^(0[567][0-9]{8}|\+213[567][0-9]{8})$/.test(cleanPhone)) {
      setError(t('oa.broadcasts.err_phone'));
      return;
    }

    setLoading(true);
    try {
      const res = await createArtisanJobBroadcast({
        tradeId: category.id,
        tradeName: category.name,
        categoryPreset: selectedPreset || undefined,
        title: title.trim(),
        description: description.trim(),
        wilaya,
        commune: commune.trim() || (communes[0] || 'Centre'),
        urgency,
        estimatedBudget: budget ? Number(budget) : undefined,
        clientName: clientName.trim(),
        clientPhone: cleanPhone,
        clientEmail: user?.email || undefined,
      });

      if (!res.success || !res.data) {
        throw new Error(localizeArtisanError(res.error, i18n.language) || t('oa.broadcasts.err_publish'));
      }

      setSubmittedBroadcast(res.data);
      if (onSuccess) onSuccess(res.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? localizeArtisanError(err.message, i18n.language)
          : t('oa.broadcasts.err_publish')
      );
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      const originalTouchAction = document.body.style.touchAction;
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEscape);

      return () => {
        document.body.style.overflow = originalOverflow;
        document.body.style.touchAction = originalTouchAction;
        window.removeEventListener('keydown', handleEscape);
      };
    }
  }, [isOpen, onClose]);

  return {
    selectedPreset,
    title,
    setTitle,
    description,
    setDescription,
    urgency,
    setUrgency,
    wilaya,
    setWilaya,
    commune,
    setCommune,
    budget,
    setBudget,
    clientName,
    setClientName,
    clientPhone,
    setClientPhone,
    loading,
    error,
    submittedBroadcast,
    communes,
    handleSelectPreset,
    handleSubmit,
  };
}
