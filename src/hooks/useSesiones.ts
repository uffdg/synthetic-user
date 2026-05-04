'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Sesion, Persona } from '@/lib/types';

export function useSesiones() {
  const [sesiones, setSesiones] = useState<(Sesion & { personas: Persona })[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data, error: err } = await supabase
      .from('sesiones')
      .select('*, personas(*)')
      .order('created_at', { ascending: false });

    if (err) setError(err.message);
    else
      setSesiones((data ?? []) as (Sesion & { personas: Persona })[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { sesiones, loading, error, refetch };
}
