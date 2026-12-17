import { useMemo } from 'react';
import { getDictionary, interpolate } from './translations';
import { useTheme } from '../theme/ThemeProvider';

export function useI18n() {
  const { language, isRtl } = useTheme();
  const t = useMemo(() => getDictionary(language), [language]);
  return { t, language, isRtl, interpolate };
}
