import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { fetchClientMyRequests, fetchMyArtisanProfile } from "../services/artisan.api";
import { ArtisanProfile } from "../types/artisan";

interface SessionSummaryCache {
  uid: string;
  fetchedAt: number;
  profile: ArtisanProfile | null;
  quotesCount: number;
}

const CACHE_TTL_MS = 30_000;
let summaryCache: SessionSummaryCache | null = null;
let inflightPromise: Promise<SessionSummaryCache> | null = null;

export function invalidateArtisanSessionSummary(): void {
  summaryCache = null;
  inflightPromise = null;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("artisan:sessionChanged"));
  }
}

async function loadSessionSummary(uid: string, force = false): Promise<SessionSummaryCache> {
  const now = Date.now();
  if (!force && summaryCache && summaryCache.uid === uid && now - summaryCache.fetchedAt < CACHE_TTL_MS) {
    return summaryCache;
  }
  if (!force && inflightPromise) return inflightPromise;

  inflightPromise = Promise.all([
    fetchMyArtisanProfile().catch(() => null),
    fetchClientMyRequests().catch(() => []),
  ])
    .then(([profile, quotes]) => {
      const entry: SessionSummaryCache = {
        uid,
        fetchedAt: Date.now(),
        profile,
        quotesCount: quotes.length,
      };
      summaryCache = entry;
      return entry;
    })
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function useArtisanSessionSummary(): {
  myArtisanProfile: ArtisanProfile | null;
  clientQuotesCount: number;
  loadingProfile: boolean;
} {
  const { currentUser } = useAuth();
  const uid = currentUser?.uid || null;

  const [myArtisanProfile, setMyArtisanProfile] = useState<ArtisanProfile | null>(
    uid && summaryCache?.uid === uid ? summaryCache.profile : null
  );
  const [clientQuotesCount, setClientQuotesCount] = useState<number>(
    uid && summaryCache?.uid === uid ? summaryCache.quotesCount : 0
  );
  const [loadingProfile, setLoadingProfile] = useState<boolean>(false);

  useEffect(() => {
    if (!uid) {
      summaryCache = null;
      setMyArtisanProfile(null);
      setClientQuotesCount(0);
      setLoadingProfile(false);
      return;
    }

    let cancelled = false;
    const sync = (force = false) => {
      setLoadingProfile(true);
      loadSessionSummary(uid, force)
        .then((res) => {
          if (cancelled) return;
          setMyArtisanProfile(res.profile);
          setClientQuotesCount(res.quotesCount);
        })
        .finally(() => {
          if (!cancelled) setLoadingProfile(false);
        });
    };

    sync(false);
    const onChanged = () => sync(true);
    window.addEventListener("artisan:sessionChanged", onChanged);
    return () => {
      cancelled = true;
      window.removeEventListener("artisan:sessionChanged", onChanged);
    };
  }, [uid]);

  return { myArtisanProfile, clientQuotesCount, loadingProfile };
}
