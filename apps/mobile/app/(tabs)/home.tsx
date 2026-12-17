import React, { useCallback, useState } from 'react';
import { ScreenContainer } from '../../src/components';
import { ContinueReadingCard } from '../../src/features/home/ContinueReadingCard';
import { DailyAdhkarSection } from '../../src/features/home/DailyAdhkarSection';
import { DailyGoalCard } from '../../src/features/home/DailyGoalCard';
import { DailyOverviewCard } from '../../src/features/home/DailyOverviewCard';
import { HomeHeader } from '../../src/features/home/HomeHeader';
import { KhatmahHomeCard } from '../../src/features/home/KhatmahHomeCard';
import { PrayerSummaryCard } from '../../src/features/home/PrayerSummaryCard';
import { QuickAccessGrid } from '../../src/features/home/QuickAccessGrid';
import { useAppStore } from '../../src/store/useAppStore';
import { useWorshipStore } from '../../src/store/useWorshipStore';

export default function HomeScreen(): React.JSX.Element {
  const refreshHomeSummary = useAppStore((s) => s.refreshHomeSummary);
  const refreshWorship = useWorshipStore((s) => s.refresh);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void Promise.all([refreshHomeSummary(), refreshWorship()]).finally(() =>
      setRefreshing(false),
    );
  }, [refreshHomeSummary, refreshWorship]);

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={handleRefresh}>
      <HomeHeader />
      <DailyOverviewCard />
      <QuickAccessGrid />
      <PrayerSummaryCard />
      <ContinueReadingCard />
      <KhatmahHomeCard />
      <DailyAdhkarSection />
      <DailyGoalCard />
    </ScreenContainer>
  );
}
