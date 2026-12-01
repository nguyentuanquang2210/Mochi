import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from './Icons';

export type TabId = 'dashboard' | 'search' | 'inbox' | 'forgotten' | 'create';

interface BottomNavProps {
  currentTab: string;
  inboxDueCount: number;
  forgottenCount?: number;
  onSelectTab: (tab: TabId) => void;
}

export function BottomNav({ currentTab, inboxDueCount, forgottenCount = 0, onSelectTab }: BottomNavProps) {
  return (
    <View style={styles.container}>
      {/* 1. Dashboard */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => onSelectTab('dashboard')}
        activeOpacity={0.7}
      >
        <Feather
          name="trending-up"
          size={20}
          color={currentTab === 'dashboard' ? '#111111' : '#999999'}
        />
        <Text style={[styles.tabLabel, currentTab === 'dashboard' && styles.tabLabelActive]}>
          Thống kê
        </Text>
      </TouchableOpacity>

      {/* 2. Search */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => onSelectTab('search')}
        activeOpacity={0.7}
      >
        <Feather
          name="search"
          size={20}
          color={currentTab === 'search' ? '#111111' : '#999999'}
        />
        <Text style={[styles.tabLabel, currentTab === 'search' && styles.tabLabelActive]}>
          Tìm kiếm
        </Text>
      </TouchableOpacity>

      {/* 3. Inbox / Due review */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => onSelectTab('inbox')}
        activeOpacity={0.7}
      >
        <View style={styles.iconWrapper}>
          <Ionicons
            name="file-tray-full-outline"
            size={21}
            color={currentTab === 'inbox' ? '#111111' : '#888888'}
          />
          {inboxDueCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{inboxDueCount}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.tabLabel, currentTab === 'inbox' && styles.tabLabelActive]}>
          Hằng ngày
        </Text>
      </TouchableOpacity>

      {/* 4. Forgotten / Weak words (Optional review) */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => onSelectTab('forgotten')}
        activeOpacity={0.7}
      >
        <View style={styles.iconWrapper}>
          <MaterialCommunityIcons
            name="brain"
            size={21}
            color={currentTab === 'forgotten' ? '#B45309' : '#888888'}
          />
          {forgottenCount > 0 && (
            <View style={[styles.badge, styles.forgottenBadge]}>
              <Text style={styles.badgeText}>{forgottenCount}</Text>
            </View>
          )}
        </View>
        <Text
          style={[
            styles.tabLabel,
            currentTab === 'forgotten' && { color: '#B45309', fontWeight: '700' }
          ]}
        >
          Hay quên
        </Text>
      </TouchableOpacity>

      {/* 5. New Card */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => onSelectTab('create')}
        activeOpacity={0.7}
      >
        <Feather
          name="plus-square"
          size={21}
          color={currentTab === 'create' ? '#111111' : '#999999'}
        />
        <Text style={[styles.tabLabel, currentTab === 'create' && styles.tabLabelActive]}>
          Thêm
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#EAEAEA',
    paddingBottom: 2
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%'
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center'
  },
  tabLabel: {
    fontSize: 10,
    color: '#888888',
    fontWeight: '500',
    marginTop: 2
  },
  tabLabelActive: {
    color: '#111111',
    fontWeight: '700'
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -12,
    backgroundColor: '#D9534F',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4
  },
  forgottenBadge: {
    backgroundColor: '#D97706'
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700'
  }
});
