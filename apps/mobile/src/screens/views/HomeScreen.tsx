import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../state/auth/AuthContext';
import { api } from '../../api/api';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { GlassCard } from '../../components/GlassCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PressableScale } from '../../components/PressableScale';
import { Colors, Radius, Spacing, Typography } from '../../theme';

const { width } = Dimensions.get('window');

type Gen = Awaited<ReturnType<typeof api.listGenerations>>['generations'][number];

// ─── Quick Action Card ────────────────────────────────────────────────────────
function QuickAction({
  icon,
  label,
  sublabel,
  gradient,
  onPress,
}: {
  icon: string;
  label: string;
  sublabel: string;
  gradient: readonly [string, string];
  onPress: () => void;
}) {
  return (
    <PressableScale onPress={onPress} style={styles.quickAction}>
      <LinearGradient colors={gradient} style={styles.quickGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={styles.quickIconWrap}>
          <Ionicons name={icon as any} size={22} color="#fff" />
        </View>
        <Text style={[Typography.h4, { color: '#fff', marginTop: 8 }]}>{label}</Text>
        <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.7)', marginTop: 2 }]}>{sublabel}</Text>
      </LinearGradient>
    </PressableScale>
  );
}

// ─── Recent Card ──────────────────────────────────────────────────────────────
function RecentCard({ item }: { item: Gen }) {
  const isImage = item.resultMimeType?.startsWith('image/');
  const hasResult = item.status === 'completed' && item.resultUrl;

  return (
    <PressableScale style={styles.recentCard}>
      <View style={styles.recentThumb}>
        {hasResult && isImage ? (
          <Image source={{ uri: item.resultUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : hasResult ? (
          <LinearGradient colors={['#1a1040', '#0d1a2e']} style={StyleSheet.absoluteFill}>
            <Ionicons name="videocam" size={28} color={Colors.cyan} style={{ margin: 'auto' }} />
          </LinearGradient>
        ) : (
          <LinearGradient colors={['#1a1040', '#0d1a2e']} style={StyleSheet.absoluteFill}>
            <View style={styles.recentPlaceholder}>
              <StatusBadge status={item.status} />
            </View>
          </LinearGradient>
        )}
        <View style={styles.recentTypeBadge}>
          <Ionicons
            name={item.type === 'text_to_image' ? 'image' : 'videocam'}
            size={10}
            color="#fff"
          />
        </View>
      </View>
      <Text style={[Typography.caption, { marginTop: 6, color: Colors.textSecondary }]} numberOfLines={2}>
        {item.prompt}
      </Text>
    </PressableScale>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) {
  return (
    <GlassCard style={styles.statCard} padding={14}>
      <View style={[styles.statIcon, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon as any} size={16} color={color} />
      </View>
      <Text style={[Typography.h3, { color: Colors.textPrimary, marginTop: 8 }]}>{value}</Text>
      <Text style={[Typography.caption, { marginTop: 2 }]}>{label}</Text>
    </GlassCard>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function HomeScreen() {
  const { auth } = useAuth();
  const navigation = useNavigation<any>();
  const user = auth.status === 'signed_in' ? auth.user : null;
  const accessToken = auth.status === 'signed_in' ? auth.accessToken : '';

  const [recents, setRecents] = useState<Gen[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerTranslate = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(headerTranslate, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 100 }),
    ]).start();
  }, []);

  const loadRecents = useCallback(async () => {
    if (!accessToken) return;
    try {
      const out = await api.listGenerations(accessToken, 20);
      setRecents(out.generations.slice(0, 10));
      setTotalCount(out.generations.length);
    } catch {}
  }, [accessToken]);

  useEffect(() => {
    void loadRecents();
  }, [loadRecents]);

  const isPro = user?.plan === 'pro';

  return (
    <ScreenWrapper gradient>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <Animated.View style={[styles.header, { opacity: headerOpacity, transform: [{ translateY: headerTranslate }] }]}>
          <View>
            <Text style={[Typography.caption, { marginBottom: 2 }]}>GOOD MORNING</Text>
            <Text style={Typography.h2}>{user?.name ? `Hey, ${user.name.split(' ')[0]} 👋` : 'Welcome back 👋'}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.avatarBtn}>
            <LinearGradient colors={Colors.gradientPrimary} style={styles.avatar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
                {(user?.name ?? user?.email ?? 'U')[0].toUpperCase()}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Hero prompt card */}
        <PressableScale onPress={() => navigation.navigate('Create')} style={styles.heroCard}>
          <LinearGradient colors={Colors.gradientHero} style={styles.heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <View style={styles.heroInner}>
              <View style={styles.heroLeft}>
                <Text style={[Typography.label, { color: Colors.cyanLight, marginBottom: 6 }]}>AI STUDIO</Text>
                <Text style={[Typography.h2, { lineHeight: 30 }]}>Create something{'\n'}extraordinary</Text>
                <Text style={[Typography.bodySmall, { marginTop: 6 }]}>Phantom City AI — images, videos & more</Text>
              </View>
              <View style={styles.heroIcon}>
                <LinearGradient colors={Colors.gradientPrimary} style={styles.heroIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Ionicons name="sparkles" size={28} color="#fff" />
                </LinearGradient>
              </View>
            </View>
            <View style={styles.heroPromptBox}>
              <Ionicons name="search" size={16} color={Colors.textMuted} />
              <Text style={[Typography.body, { color: Colors.textMuted, flex: 1 }]}>Describe what you want to create…</Text>
              <LinearGradient colors={Colors.gradientPrimary} style={styles.heroArrow} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Ionicons name="arrow-forward" size={14} color="#fff" />
              </LinearGradient>
            </View>
          </LinearGradient>
        </PressableScale>

        {/* Quick actions */}
        <Text style={[Typography.h4, styles.sectionTitle]}>Quick Create</Text>
        <View style={styles.quickRow}>
          <QuickAction
            icon="image-outline"
            label="Text → Image"
            sublabel="Generate art"
            gradient={['#7C3AED', '#4F46E5']}
            onPress={() => navigation.navigate('Create', { mode: 'text_to_image' })}
          />
          <QuickAction
            icon="videocam-outline"
            label="Text → Video"
            sublabel="Animate ideas"
            gradient={['#0891B2', '#0E7490']}
            onPress={() => navigation.navigate('Create', { mode: 'text_to_video' })}
          />
          <QuickAction
            icon="film-outline"
            label="Image → Video"
            sublabel="Bring to life"
            gradient={['#059669', '#0D9488']}
            onPress={() => navigation.navigate('Create', { mode: 'image_to_video' })}
          />
        </View>

        {/* Stats */}
        <Text style={[Typography.h4, styles.sectionTitle]}>Your Stats</Text>
        <View style={styles.statsRow}>
          <StatCard label="Generations" value={String(totalCount)} icon="layers-outline" color={Colors.purpleLight} />
          <StatCard label="Plan" value={isPro ? 'PRO' : 'FREE'} icon="diamond-outline" color={isPro ? Colors.cyan : Colors.textMuted} />
          <StatCard label="Status" value="Active" icon="checkmark-circle-outline" color={Colors.success} />
        </View>

        {/* Plan banner (free users) */}
        {!isPro && (
          <PressableScale onPress={() => navigation.navigate('Subscription')} style={styles.upgradeBanner}>
            <LinearGradient colors={['rgba(124,58,237,0.2)', 'rgba(6,182,212,0.1)']} style={styles.upgradeBannerGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <View style={styles.upgradeBannerLeft}>
                <Ionicons name="rocket-outline" size={20} color={Colors.purpleLight} />
                <View>
                  <Text style={[Typography.h4, { color: Colors.textPrimary }]}>Upgrade to Pro</Text>
                  <Text style={[Typography.caption, { marginTop: 1 }]}>Unlock unlimited generations</Text>
                </View>
              </View>
              <View style={styles.upgradePill}>
                <Text style={[Typography.caption, { color: Colors.purpleLight }]}>VIEW PLANS</Text>
              </View>
            </LinearGradient>
          </PressableScale>
        )}

        {/* Recent generations */}
        {recents.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={Typography.h4}>Recent Creations</Text>
              <TouchableOpacity onPress={() => navigation.navigate('History')}>
                <Text style={[Typography.bodySmall, { color: Colors.purpleLight }]}>See all</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={recents}
              keyExtractor={(i) => i.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: 12 }}
              renderItem={({ item }) => <RecentCard item={item} />}
              style={{ marginHorizontal: -Spacing.md }}
            />
          </>
        )}

        {recents.length === 0 && (
          <GlassCard style={styles.emptyState} padding={32}>
            <LinearGradient colors={Colors.gradientPrimary} style={styles.emptyIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <Ionicons name="sparkles" size={28} color="#fff" />
            </LinearGradient>
            <Text style={[Typography.h3, { textAlign: 'center', marginTop: 16 }]}>Start Creating</Text>
            <Text style={[Typography.body, { textAlign: 'center', marginTop: 6 }]}>
              Your AI-generated images and videos will appear here
            </Text>
          </GlassCard>
        )}

        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  avatarBtn: {
    borderRadius: Radius.full,
    padding: 2,
    borderWidth: 2,
    borderColor: Colors.borderAccent,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: Radius.xxl,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  heroGradient: {
    padding: Spacing.lg,
    borderRadius: Radius.xxl,
  },
  heroInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  heroLeft: { flex: 1 },
  heroIcon: { marginLeft: Spacing.md },
  heroIconGrad: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPromptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: Radius.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  heroArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  quickAction: {
    flex: 1,
    borderRadius: Radius.xl,
    overflow: 'hidden',
  },
  quickGradient: {
    padding: 14,
    borderRadius: Radius.xl,
    minHeight: 110,
  },
  quickIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeBanner: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  upgradeBannerGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.xl,
  },
  upgradeBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  upgradePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  recentCard: {
    width: 140,
  },
  recentThumb: {
    width: 140,
    height: 140,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.bgCard,
  },
  recentPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTypeBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
