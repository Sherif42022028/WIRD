import { I18nManager } from 'react-native';
import type { AppLanguage } from '@wird/shared-types';

export function isRtlLanguage(language: AppLanguage): boolean {
  return language === 'ar';
}

/**
 * Configures React Native RTL layout direction for Arabic-first operation.
 * Returns true if the native layout direction changed and an app reload is recommended.
 */
export function configureRtl(language: AppLanguage): boolean {
  const shouldBeRtl = isRtlLanguage(language);
  I18nManager.allowRTL(true);
  I18nManager.swapLeftAndRightInRTL(true);

  if (I18nManager.isRTL !== shouldBeRtl) {
    I18nManager.forceRTL(shouldBeRtl);
    return true;
  }

  return false;
}

export function getTextAlign(language: AppLanguage): 'right' | 'left' {
  return isRtlLanguage(language) ? 'right' : 'left';
}

export function getWritingDirection(language: AppLanguage): 'rtl' | 'ltr' {
  return isRtlLanguage(language) ? 'rtl' : 'ltr';
}
