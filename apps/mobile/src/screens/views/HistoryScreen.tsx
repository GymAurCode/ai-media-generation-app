import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ResizeMode, Video } from 'expo-av';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '../../state/auth/AuthContext';
import { api } from '../../api/api';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { GlassCard } from '../../components/GlassCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PressableScale } from '../../components/PressableScale';
import { Colors, Radius, Spacing, Typography } from '../../theme';

const { width } = Dimensions.get('window');
type Gen = Awaited<ReturnType<typeof api.listGenerations>>['generations'][number];

const TYPE_LABELS: Record<string, string> = {
  text_to_image: 'Text → Image',
  text_to_video: 'Text → Video',
  image_to_video: 'Image → Video',
};

const TYPE_ICONS: Record<string, string> = {
  text_to_image: 'image-outline',
  text_to_video: 'videocam-outline',
  image_to_video: 'film-outline',
};

// ─── Generation Card ──────────────────────────────────────────────────────────
function GenerationCard({ item, index }: { item: Gen; index: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 60, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, delay: index * 60, useNativeDriver: true, damping: 20, stiffness: 120 }),
    ]).start();
  }, []);

  const isImage = item.resultMimeType?.startsWith('image/');
  const hasResult = item.status === 'completed' && item.resultUrl;
  const isProcessing = item.status === 'pending' || item.status === 'processing';

  async function openUrl() {
    if (item.resultUrl) await WebBrowser.openBrowserAsync(item.resultUrl);
  }

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      <GlassCard style={styles.card} padding={0}>
        {/* Media preview */}
        {hasResult && isImage && (
          <View style={styles.mediaContainer}>
            <Image source={{ uri: item.resultUrl }} style={styles.mediaImage} contentFit="cover" />
            <LinearGradient colors={['transparent', 'rgba(11,15,26,0.9)']} style={styles.mediaGradient} />
          </View>
        )}
        {hasResult && !isImage && (
          <View style={styles.videoContainer}>
            <Video
              source={{ uri: item.resultUrl }}
              style={styles.mediaImage}
              useNativeControls
              resizeMode={ResizeMode.CONTAIN}
            />
          </View>
        )}
        {isProcessing && (
          <View style={styles.processingThumb}>
            <LinearGradient colors={['#1a1040', '#0d1a2e']} style={StyleSheet.absoluteFill} />
            <View style={styles.processingDots}>
              {[0, 1, 2].map((i) => (
                <ProcessingDot key={i} delay={i * 200} />
              ))}
            </View>
          </View>
        )}
        {item.status === 'failed' && (
          <View style={styles.failedThumb}>
            <LinearGradient colors={['#1a0d0d', '#1a1040']} style={StyleSheet.absoluteFill} />
            <Ionicons name="close-circle" size={32} color={Colors.error} />
          </View>
        )}

        {/* Content */}
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <View style={styles.typeTag}>
              <Ionicons name={TYPE_ICONS[item.type] as any} size={12} color={Colors.purpleLight} />
              <Text style={[Typography.caption, { color: Colors.purpleLight }]}>
                {TYPE_LABELS[item.type] ?? item.type}
              </Text>
            </View>
            <StatusBadge status={item.status} />
          </View>

          <Text style={[Typography.body, { marginTop: 8 }]} numberOfLines={2}>
            {item.prompt}
          </Text>

          {item.status === 'failed' && item.error ? (
            <Text style={[Typography.caption, { color: Colors.error, marginTop: 4 }]} numberOfLines={2}>
              {item.error}
            </Text>
          ) : null}

          <View style={styles.cardFooter}>
            <Text style={Typography.caption}>
              {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </Text>
            {hasResult && (
              <TouchableOpacity onPress={openUrl} style={styles.openBtn}>
                <Ionicons name="open-outline" size={14} color={Colors.purpleLight} />
                <Text style={[Typography.caption, { color: Colors.purpleLight }]}>Open</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </GlassCard>
    </Animated.View>
  );
}

function ProcessingDot({ delay }: { delay: number }) {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 400, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return <Animated.View style={[styles.dot, { opacity }]} />;
}

// ─── Filter Tab ───────────────────────────────────────────────────────────────
type Filter = 'all' | 'text_to_image' | 'text_to_video' | 'image_to_video';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'text_to_image', label: 'Images' },
  { id: 'text_to_video', label: 'Videos' },
  { id: 'image_to_video', label: 'Animated' },
];

// ─── Main ─────────────────────────────────────────────────────────────────────
export function HistoryScreen() {
  const { auth } = useAuth();
  const accessToken = auth.status === 'signed_in' ? auth.accessToken : '';

  const [items, setItems] = useState<Gen[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const out = await api.listGenerations(accessToken, 50);
      setItems(out.generations);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const hasPending = items.some((g) => g.status === 'pending' || g.status === 'processing');
    if (!hasPending) return;
    const t = setInterval(() => void load(), 4000);
    return () => clearInterval(t);
  }, [items, load]);

  const filtered = filter === 'all' ? items : items.filter((i) => i.type === filter);

  return (
    <ScreenWrapper gradient>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={Colors.purpleLight} />}
        contentContainerStyle={styles.scroll}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={Typography.h2}>History</Text>
            <Text style={[Typography.bodySmall, { marginTop: 2 }]}>{items.length} generation{items.length !== 1 ? 's' : ''}</Text>
          </View>
          <TouchableOpacity onPress={load} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={18} color={Colors.purpleLight} />
          </TouchableOpacity>
        </View>

        {/* Filter tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {FILTERS.map((f) => (
            <TouchableOpacity key={f.id} onPress={() => setFilter(f.id)} style={[styles.filterTab, filter === f.id && styles.filterTabActive]}>
              {filter === f.id && (
                <LinearGradient colors={Colors.gradientPrimary} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              )}
              <Text style={[Typography.buttonSm, { color: filter === f.id ? '#fff' : Colors.textMuted }]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Empty state */}
        {filtered.length === 0 && !loading && (
          <GlassCard style={styles.emptyCard} padding={40}>
            <LinearGradient colors={Colors.gradientPrimary} style={styles.emptyIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <Ionicons name="time-outline" size={28} color="#fff" />
            </LinearGradient>
            <Text style={[Typography.h3, { textAlign: 'center', marginTop: 16 }]}>No Generations Yet</Text>
            <Text style={[Typography.body, { textAlign: 'center', marginTop: 6 }]}>
              Your AI creations will appear here once you start generating
            </Text>
          </GlassCard>
        )}

        {/* List */}
        <View style={styles.list}>
          {filtered.map((item, index) => (
            <GenerationCard key={item.id} item={item} index={index} />
          ))}
        </View>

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
    marginBottom: Spacing.md,
  },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterRow: {
    gap: 8,
    marginBottom: Spacing.md,
    paddingRight: Spacing.md,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  filterTabActive: {
    borderColor: Colors.borderAccent,
    overflow: 'hidden',
  },
  list: {
    gap: Spacing.md,
  },
  card: {
    overflow: 'hidden',
  },
  mediaContainer: {
    position: 'relative',
  },
  mediaImage: {
    width: '100%',
    height: 220,
  },
  mediaGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
  },
  videoContainer: {},
  processingThumb: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  processingDots: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.purpleLight,
  },
  failedThumb: {
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardContent: {
    padding: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(124,58,237,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  emptyCard: {
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
