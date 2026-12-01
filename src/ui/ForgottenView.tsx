import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from './components/Icons';
import { Header } from './components/Header';
import { SpeakerButton } from './components/SpeakerButton';
import { CardOptionsMenu } from './components/CardOptionsMenu';
import type { CardSummary, Deck, ForgottenCardItem, ForgottenLevel } from '../domain/types';
import { FORGOTTEN_GRADUATION_STREAK } from '../domain/forgottenCards';
import { CardRepository } from '../data/repositories';

interface ForgottenViewProps {
  decks: Deck[];
  refreshKey?: number;
  onOpenDrawer: () => void;
  onStartReview: (options?: { levelFilter?: 'all' | 'critical'; deckId?: string }) => void;
  onEditCard: (card: CardSummary) => void;
  onRefresh: () => void;
}

const LEVEL_META: Record<ForgottenLevel, { label: string; bg: string; color: string; border: string }> = {
  critical: { label: 'Hay quên nhiều', bg: '#FEF2F2', color: '#DC2626', border: '#FECACA' },
  moderate: { label: 'Dễ quên', bg: '#FFFBEB', color: '#D97706', border: '#FDE68A' },
  mild: { label: 'Cần củng cố', bg: '#F3F4F6', color: '#4B5563', border: '#E5E7EB' }
};

export function ForgottenView({
  decks,
  refreshKey = 0,
  onOpenDrawer,
  onStartReview,
  onEditCard,
  onRefresh
}: ForgottenViewProps) {
  const [items, setItems] = useState<ForgottenCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState<'all' | ForgottenLevel>('all');
  const [deckFilter, setDeckFilter] = useState<string | null>(null);
  const [selectedCardForOptions, setSelectedCardForOptions] = useState<CardSummary | null>(null);

  const loadForgotten = useCallback(async () => {
    setLoading(true);
    try {
      const list = await CardRepository.getForgottenCards();
      setItems(list);
    } catch (e) {
      console.warn('Lỗi tải danh sách từ hay quên:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadForgotten();
  }, [loadForgotten, refreshKey]);

  const deckMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of decks) map.set(d.id, d.name);
    return map;
  }, [decks]);

  const criticalCount = useMemo(() => items.filter(i => i.stats.level === 'critical').length, [items]);
  const moderateCount = useMemo(() => items.filter(i => i.stats.level === 'moderate').length, [items]);
  const mildCount = useMemo(() => items.filter(i => i.stats.level === 'mild').length, [items]);

  const availableDecks = useMemo(() => {
    const deckIds = new Set(items.map(i => i.card.deckId));
    return decks.filter(d => deckIds.has(d.id));
  }, [items, decks]);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (levelFilter !== 'all' && item.stats.level !== levelFilter) return false;
      if (deckFilter && item.card.deckId !== deckFilter) return false;
      return true;
    });
  }, [items, levelFilter, deckFilter]);

  const handleDismissCard = (item: ForgottenCardItem) => {
    Alert.alert(
      'Đánh dấu đã nhớ vững?',
      `Từ "${item.card.front}" sẽ tạm rời khỏi danh sách hay quên. Nếu sau này bạn quên lại khi ôn hằng ngày, từ sẽ tự động quay lại.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đã vững',
          onPress: async () => {
            await CardRepository.dismissForgottenCard(item.card.id);
            setItems(prev => prev.filter(x => x.card.id !== item.card.id));
            onRefresh();
          }
        }
      ]
    );
  };

  const renderHeaderSection = () => (
    <View style={styles.topSection}>
      {/* Optional practice notice */}
      <View style={styles.optionalBanner}>
        <Feather name="info" size={15} color="#92400E" style={{ marginTop: 1 }} />
        <Text style={styles.optionalBannerText}>
          Tab ôn tập <Text style={{ fontWeight: '700' }}>không bắt buộc</Text> — bạn có thể luyện lại sau khi xong bài hằng ngày mà không làm thay đổi lịch Spaced Repetition.
        </Text>
      </View>

      {items.length > 0 && (
        <View style={styles.summaryCard}>
          <View style={styles.summaryTopRow}>
            <View>
              <Text style={styles.summaryCount}>{items.length} từ cần củng cố</Text>
              <Text style={styles.summarySubtext}>
                Tự động rời danh sách khi nhớ đúng {FORGOTTEN_GRADUATION_STREAK} lần liên tiếp ở Inbox
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={[styles.statPill, { backgroundColor: '#FEF2F2' }]}>
              <Text style={[styles.statPillValue, { color: '#DC2626' }]}>{criticalCount}</Text>
              <Text style={[styles.statPillLabel, { color: '#991B1B' }]}>Quên nhiều</Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: '#FFFBEB' }]}>
              <Text style={[styles.statPillValue, { color: '#D97706' }]}>{moderateCount}</Text>
              <Text style={[styles.statPillLabel, { color: '#92400E' }]}>Dễ quên</Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: '#F3F4F6' }]}>
              <Text style={[styles.statPillValue, { color: '#374151' }]}>{mildCount}</Text>
              <Text style={[styles.statPillLabel, { color: '#4B5563' }]}>Cần nhắc</Text>
            </View>
          </View>

          <View style={styles.ctaGroup}>
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.85}
              onPress={() =>
                onStartReview({
                  levelFilter: levelFilter === 'critical' ? 'critical' : 'all',
                  deckId: deckFilter || undefined
                })
              }
            >
              <Feather name="play" size={16} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.primaryBtnText}>
                {deckFilter || levelFilter === 'critical'
                  ? `Ôn nhóm đang lọc (${filteredItems.length} từ)`
                  : `Ôn lại tất cả (${items.length} từ)`}
              </Text>
            </TouchableOpacity>

            {criticalCount > 0 && criticalCount < items.length && levelFilter !== 'critical' && !deckFilter && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                activeOpacity={0.75}
                onPress={() => onStartReview({ levelFilter: 'critical' })}
              >
                <MaterialCommunityIcons name="fire" size={16} color="#DC2626" style={{ marginRight: 6 }} />
                <Text style={styles.secondaryBtnText}>Ưu tiên ôn nhóm quên nhiều ({criticalCount} từ)</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Filter Chips */}
      {items.length > 0 && (
        <View style={styles.filtersContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {(
              [
                { id: 'all', label: `Tất cả (${items.length})` },
                { id: 'critical', label: `Quên nhiều (${criticalCount})` },
                { id: 'moderate', label: `Dễ quên (${moderateCount})` },
                { id: 'mild', label: `Cần củng cố (${mildCount})` }
              ] as { id: 'all' | ForgottenLevel; label: string }[]
            ).map(chip => {
              const active = levelFilter === chip.id;
              return (
                <TouchableOpacity
                  key={chip.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setLevelFilter(chip.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{chip.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {availableDecks.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chipsScroll, { marginTop: 6 }]}>
              <TouchableOpacity
                style={[styles.deckChip, !deckFilter && styles.deckChipActive]}
                onPress={() => setDeckFilter(null)}
              >
                <Text style={[styles.deckChipText, !deckFilter && styles.deckChipTextActive]}>Mọi bộ thẻ</Text>
              </TouchableOpacity>
              {availableDecks.map(d => {
                const active = deckFilter === d.id;
                return (
                  <TouchableOpacity
                    key={d.id}
                    style={[styles.deckChip, active && styles.deckChipActive]}
                    onPress={() => setDeckFilter(active ? null : d.id)}
                  >
                    <Text style={[styles.deckChipText, active && styles.deckChipTextActive]}>{d.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <Header
        onOpenDrawer={onOpenDrawer}
        title="Từ hay quên"
        iconName="forgotten"
        rightAction={
          items.length > 0 ? (
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>{items.length}</Text>
            </View>
          ) : undefined
        }
      />

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color="#262626" />
          <Text style={styles.loadingText}>Đang phân tích lịch sử trí nhớ…</Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={item => item.card.id}
          ListHeaderComponent={renderHeaderSection}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const meta = LEVEL_META[item.stats.level];
            const deckName = deckMap.get(item.card.deckId) || 'Chung';
            const ipa = item.card.ipaUs || item.card.ipaUk;

            return (
              <TouchableOpacity
                style={styles.cardItem}
                activeOpacity={0.75}
                onPress={() => onEditCard(item.card)}
                onLongPress={() => setSelectedCardForOptions(item.card)}
              >
                <View style={styles.cardTopRow}>
                  <View style={styles.wordBlock}>
                    <View style={styles.wordTitleRow}>
                      <Text numberOfLines={2} style={styles.cardFront}>{item.card.front}</Text>
                      <SpeakerButton text={item.card.front} size={17} style={{ marginLeft: 4 }} />
                    </View>
                    {ipa ? <Text style={styles.ipaText}>{ipa}</Text> : null}
                  </View>

                  <View style={[styles.levelBadge, { backgroundColor: meta.bg, borderColor: meta.border }]}>
                    <Text style={[styles.levelBadgeText, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                </View>

                {item.card.back ? (
                  <Text numberOfLines={2} style={styles.cardBack}>{item.card.back}</Text>
                ) : null}

                <View style={styles.cardBottomRow}>
                  <View style={styles.metricsRow}>
                    <View style={styles.deckTag}>
                      <Ionicons name="folder-sharp" size={11} color="#64748B" style={{ marginRight: 4 }} />
                      <Text style={styles.deckTagText}>{deckName}</Text>
                    </View>

                    {item.stats.againCount > 0 && (
                      <Text style={styles.metricText}>Quên {item.stats.againCount} lần</Text>
                    )}
                    {item.stats.hardCount > 0 && item.stats.againCount === 0 && (
                      <Text style={styles.metricText}>Chật vật {item.stats.hardCount} lần</Text>
                    )}
                    <Text style={styles.metricStreak}>
                      • Nhớ {item.stats.recentGoodStreak}/{FORGOTTEN_GRADUATION_STREAK}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.dismissBtn}
                    onPress={() => handleDismissCard(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="check-circle" size={13} color="#16A34A" style={{ marginRight: 4 }} />
                    <Text style={styles.dismissBtnText}>Đã vững</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <MaterialCommunityIcons name="brain" size={34} color="#16A34A" />
              </View>
              <Text style={styles.emptyTitle}>
                {items.length === 0 ? 'Chưa có từ hay quên nào!' : 'Không có từ nào trong bộ lọc này'}
              </Text>
              <Text style={styles.emptyDesc}>
                {items.length === 0
                  ? 'Khi bạn bấm Quên hoặc mất nhiều thời gian nhớ lại một từ trong lúc ôn tập hằng ngày, từ đó sẽ tự động xuất hiện ở đây để bạn ôn thêm tùy ý.'
                  : 'Thử chọn bộ lọc "Tất cả" để xem toàn bộ danh sách từ hay quên của bạn.'}
              </Text>
            </View>
          }
        />
      )}

      <CardOptionsMenu
        visible={Boolean(selectedCardForOptions)}
        card={selectedCardForOptions}
        onClose={() => setSelectedCardForOptions(null)}
        onCopyId={() => {}}
        onCopyMarkdown={() => {}}
        onAddToReviews={async () => {
          if (selectedCardForOptions) {
            await CardRepository.addToReviewQueue(selectedCardForOptions.id);
            onRefresh();
            void loadForgotten();
          }
        }}
        onResetHistory={async () => {
          if (selectedCardForOptions) {
            await CardRepository.resetCardReviewHistory(selectedCardForOptions.id);
            onRefresh();
            void loadForgotten();
          }
        }}
        onDuplicate={() => { onRefresh(); void loadForgotten(); }}
        onToggleArchive={() => { onRefresh(); void loadForgotten(); }}
        onToggleReviewReverse={async () => {
          if (selectedCardForOptions) {
            const nextVal = await CardRepository.toggleReviewReverse(selectedCardForOptions.id);
            setSelectedCardForOptions(prev => prev ? { ...prev, reviewReverse: nextVal } : null);
            onRefresh();
          }
        }}
        onTogglePin={() => { onRefresh(); }}
        onMoveTo={() => {}}
        onEdit={() => {
          if (selectedCardForOptions) onEditCard(selectedCardForOptions);
        }}
        onMoveToTrash={() => { onRefresh(); void loadForgotten(); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA'
  },
  headerBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  headerBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309'
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#64748B'
  },
  listContent: {
    paddingBottom: 28
  },
  topSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8
  },
  optionalBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12
  },
  optionalBannerText: {
    flex: 1,
    fontSize: 12.5,
    color: '#78350F',
    lineHeight: 18
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 12
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  summaryCount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827'
  },
  summarySubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 3
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14
  },
  statPill: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center'
  },
  statPillValue: {
    fontSize: 16,
    fontWeight: '700'
  },
  statPillLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2
  },
  ctaGroup: {
    gap: 8
  },
  primaryBtn: {
    backgroundColor: '#262626',
    borderRadius: 11,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '600'
  },
  secondaryBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 11,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  secondaryBtnText: {
    color: '#DC2626',
    fontSize: 13.5,
    fontWeight: '600'
  },
  filtersContainer: {
    marginBottom: 4
  },
  chipsScroll: {
    gap: 6,
    paddingVertical: 2
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#EFEFEF'
  },
  chipActive: {
    backgroundColor: '#262626'
  },
  chipText: {
    fontSize: 12.5,
    color: '#555555',
    fontWeight: '500'
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600'
  },
  deckChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  deckChipActive: {
    backgroundColor: '#1E293B',
    borderColor: '#1E293B'
  },
  deckChipText: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500'
  },
  deckChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600'
  },
  cardItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E8E8',
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 4
  },
  wordBlock: {
    flex: 1
  },
  wordTitleRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  cardFront: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flexShrink: 1
  },
  ipaText: {
    fontSize: 12.5,
    color: '#6B7280',
    marginTop: 2
  },
  levelBadge: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  levelBadgeText: {
    fontSize: 11,
    fontWeight: '600'
  },
  cardBack: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginTop: 4,
    marginBottom: 10
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F1F5F9',
    paddingTop: 8
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1
  },
  deckTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2
  },
  deckTagText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '500'
  },
  metricText: {
    fontSize: 11.5,
    color: '#B45309',
    fontWeight: '600'
  },
  metricStreak: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500'
  },
  dismissBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8
  },
  dismissBtnText: {
    fontSize: 11.5,
    color: '#15803D',
    fontWeight: '600'
  },
  emptyBox: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 48
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8
  },
  emptyDesc: {
    fontSize: 13.5,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20
  }
});
