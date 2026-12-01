import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { Feather, MaterialCommunityIcons } from './components/Icons';
import { Header } from './components/Header';
import { CardDetailBottomSheet } from './components/CardDetailBottomSheet';
import { CardOptionsMenu } from './components/CardOptionsMenu';
import type { CardSummary, Deck, ForgottenCardItem, ForgottenLevel } from '../domain/types';
import { FORGOTTEN_GRADUATION_STREAK } from '../domain/forgottenCards';
import { CardRepository } from '../data/repositories';
import { TOEIC_MAP } from '../data/toeicWordlist';

interface ForgottenViewProps {
  decks: Deck[];
  refreshKey?: number;
  onOpenDrawer: () => void;
  onStartReview: (options?: { levelFilter?: 'all' | 'critical'; deckId?: string }) => void;
  onEditCard: (card: CardSummary) => void;
  onRefresh: () => void;
}

const LEVEL_COLORS: Record<ForgottenLevel, { color: string; label: string }> = {
  critical: { color: '#DC2626', label: 'QUÊN NHIỀU' },
  moderate: { color: '#D97706', label: 'DỄ QUÊN' },
  mild: { color: '#64748B', label: 'CẦN NHẮC' }
};

const getCardIpa = (card: CardSummary): string | null => {
  if (card.ipaUs) return card.ipaUs;
  if (card.ipaUk) return card.ipaUk;
  const clean = (card.front || '').trim().toLowerCase();
  const toeic = TOEIC_MAP.get(clean);
  if (toeic) return toeic.ipaUs || toeic.ipaUk || null;
  return null;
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
  const [selectedCardForPreview, setSelectedCardForPreview] = useState<CardSummary | null>(null);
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

  const handleMoveCardToDeck = async (targetDeckId: string) => {
    const targetCard = selectedCardForPreview || selectedCardForOptions;
    if (!targetCard) return;
    await CardRepository.moveToDeck(targetCard.id, targetDeckId);
    setSelectedCardForPreview(null);
    setSelectedCardForOptions(null);
    onRefresh();
    void loadForgotten();
  };

  const previewCardDeck = useMemo(() => {
    if (!selectedCardForPreview) return decks[0] || { id: 'default', name: 'Chung', description: null, createdAt: 0 };
    return (
      decks.find(d => d.id === selectedCardForPreview.deckId) ||
      decks[0] || { id: selectedCardForPreview.deckId, name: 'Chung', description: null, createdAt: 0 }
    );
  }, [selectedCardForPreview, decks]);

  const renderGridCardItem = (item: ForgottenCardItem) => {
    const { card, stats } = item;
    const ipa = getCardIpa(card);
    const levelMeta = LEVEL_COLORS[stats.level];

    return (
      <TouchableOpacity
        key={card.id}
        style={styles.cardTile}
        activeOpacity={0.8}
        onPress={() => setSelectedCardForPreview(card)}
        onLongPress={() => setSelectedCardForOptions(card)}
      >
        <View style={styles.cardTileTop}>
          <View style={styles.cardTitleHeader}>
            <Text numberOfLines={1} style={styles.cardTitleText}>
              {card.front}
            </Text>
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation?.();
                handleDismissCard(item);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="check-circle" size={14} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
          {ipa ? (
            <Text numberOfLines={1} style={styles.cardIpaText}>
              {ipa}
            </Text>
          ) : null}
        </View>

        <View style={styles.dashedDivider} />

        <View style={styles.cardTileBottom}>
          <Text style={styles.hiddenSideText}>
            + {card.hiddenSidesCount || 1} MẶT ẨN
          </Text>
          <View style={styles.statusRow}>
            <MaterialCommunityIcons name="brain" size={11} color={levelMeta.color} style={{ marginRight: 4 }} />
            <Text numberOfLines={1} style={[styles.statusBadgeText, { color: levelMeta.color }]}>
              {stats.againCount > 0 ? `QUÊN ${stats.againCount} LẦN` : levelMeta.label} · {stats.recentGoodStreak}/{FORGOTTEN_GRADUATION_STREAK}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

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
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Action Banner matching DeckView dark banner */}
          {items.length > 0 && (
            <View style={styles.bannerWrapper}>
              <TouchableOpacity
                style={styles.darkReviewBanner}
                activeOpacity={0.85}
                onPress={() =>
                  onStartReview({
                    levelFilter: levelFilter === 'critical' ? 'critical' : 'all',
                    deckId: deckFilter || undefined
                  })
                }
              >
                <MaterialCommunityIcons name="brain" size={19} color="#FCD34D" style={{ marginRight: 8 }} />
                <Text style={styles.reviewBannerText}>
                  {deckFilter || levelFilter === 'critical'
                    ? 'Ôn nhóm đang lọc (Không bắt buộc)'
                    : 'Ôn tập từ hay quên (Không bắt buộc)'}
                </Text>
                <View style={styles.reviewDarkBadge}>
                  <Text style={styles.reviewDarkBadgeText}>{filteredItems.length}</Text>
                </View>
              </TouchableOpacity>

              <Text style={styles.optionalNoteText}>
                Ôn tự do để củng cố trí nhớ, không làm thay đổi lịch Spaced Repetition · Nhớ đúng {FORGOTTEN_GRADUATION_STREAK} lần ở Hằng ngày sẽ tự động rời danh sách.
              </Text>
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
                    { id: 'mild', label: `Cần nhắc (${mildCount})` }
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

          {/* 2-Column Grid matching DeckView */}
          {filteredItems.length > 0 ? (
            <View style={styles.gridContainer}>
              {filteredItems.map(renderGridCardItem)}
            </View>
          ) : (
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
          )}
        </ScrollView>
      )}

      {/* Card Detail Preview Bottom Sheet (giống hệt khi ấn vào 1 thẻ trong bộ thẻ) */}
      <CardDetailBottomSheet
        visible={Boolean(selectedCardForPreview)}
        card={selectedCardForPreview}
        deck={previewCardDeck}
        allDecks={decks}
        onClose={() => setSelectedCardForPreview(null)}
        onEdit={() => {
          if (selectedCardForPreview) {
            const card = selectedCardForPreview;
            setSelectedCardForPreview(null);
            onEditCard(card);
          }
        }}
        onMore={() => {
          if (selectedCardForPreview) {
            const card = selectedCardForPreview;
            setSelectedCardForPreview(null);
            setSelectedCardForOptions(card);
          }
        }}
        onMoveToDeck={handleMoveCardToDeck}
      />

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
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32
  },
  bannerWrapper: {
    marginBottom: 12
  },
  darkReviewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#353535',
    borderRadius: 10,
    height: 44,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2
  },
  reviewBannerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    flex: 1
  },
  reviewDarkBadge: {
    backgroundColor: '#1E1E1E',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2
  },
  reviewDarkBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700'
  },
  optionalNoteText: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 6,
    lineHeight: 16
  },
  filtersContainer: {
    marginBottom: 12
  },
  chipsScroll: {
    gap: 6,
    paddingVertical: 2
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 15,
    backgroundColor: '#EFEFEF'
  },
  chipActive: {
    backgroundColor: '#262626'
  },
  chipText: {
    fontSize: 12,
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
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  cardTile: {
    width: '48.5%',
    height: 130,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6E6E6',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1
  },
  cardTileTop: {
    flex: 1,
    position: 'relative'
  },
  cardTitleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6
  },
  cardTitleText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#222222',
    lineHeight: 21,
    flex: 1
  },
  cardIpaText: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 2
  },
  dashedDivider: {
    height: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    borderStyle: 'dashed',
    marginVertical: 6
  },
  cardTileBottom: {},
  hiddenSideText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#9E9E9E',
    letterSpacing: 0.5,
    marginBottom: 4
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
    flexShrink: 1
  },
  emptyBox: {
    alignItems: 'center',
    paddingHorizontal: 24,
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
