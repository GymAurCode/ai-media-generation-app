import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../state/auth/AuthContext';
import { api } from '../../api/api';
import { authStorage } from '../../state/auth/authStorage';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { GlassCard } from '../../components/GlassCard';
import { GlassInput } from '../../components/GlassInput';
import { GradientButton } from '../../components/GradientButton';
import { Colors, Radius, Spacing, Typography } from '../../theme';

// ─── Menu Row — plain TouchableOpacity, no PressableScale wrapper ─────────────
function MenuRow({
  icon,
  label,
  value,
  onPress,
  danger,
}: {
  icon: string;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.65}
      style={styles.menuRow}
      disabled={!onPress}
    >
      <View style={[styles.menuIcon, { backgroundColor: danger ? 'rgba(239,68,68,0.12)' : Colors.bgCard }]}>
        <Ionicons name={icon as any} size={18} color={danger ? Colors.error : Colors.purpleLight} />
      </View>
      <Text style={[Typography.body, { flex: 1, color: danger ? Colors.error : Colors.textPrimary }]}>
        {label}
      </Text>
      {value ? (
        <Text style={[Typography.bodySmall, { color: Colors.textMuted }]}>{value}</Text>
      ) : null}
      {onPress && !danger ? (
        <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
      ) : null}
    </TouchableOpacity>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function ProfileScreen() {
  const { auth, setAuth } = useAuth();
  const navigation = useNavigation<any>();
  const user = auth.status === 'signed_in' ? auth.user : null;
  const accessToken = auth.status === 'signed_in' ? auth.accessToken : '';
  const refreshToken = auth.status === 'signed_in' ? auth.refreshToken : '';

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const isPro = user?.plan === 'pro';

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const out = await api.updateMe(accessToken, { name: name.trim() || undefined });
      if (auth.status === 'signed_in') setAuth({ ...auth, user: out.user });
      setMsg('Profile updated');
      setEditing(false);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setBusy(false);
    }
  }

  // Sign out — clear storage first, then update state.
  // Fire-and-forget the server revocation so it never blocks the UI.
  function doSignOut() {
    // Revoke server-side token (best effort, don't await)
    fetch(`${api.baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => {});

    // Clear local storage then flip auth state
    authStorage.clear().then(() => {
      setAuth({ status: 'signed_out' });
    });
  }

  function logout() {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: doSignOut },
      ],
      { cancelable: true }
    );
  }

  const initials = (user?.name ?? user?.email ?? 'U').slice(0, 2).toUpperCase();

  return (
    <ScreenWrapper gradient>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Avatar ── */}
        <View style={styles.avatarSection}>
          <View style={styles.glowRing}>
            <LinearGradient
              colors={Colors.gradientPrimary}
              style={styles.glowRingGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
          </View>
          <LinearGradient
            colors={Colors.gradientPrimary}
            style={styles.avatar}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </LinearGradient>
          <Text style={[Typography.h2, { marginTop: 16, textAlign: 'center' }]}>
            {user?.name || 'User'}
          </Text>
          <Text style={[Typography.bodySmall, { marginTop: 4, textAlign: 'center' }]}>
            {user?.email}
          </Text>
          <View style={[styles.planBadge, isPro ? styles.planBadgePro : styles.planBadgeFree]}>
            <Ionicons
              name={isPro ? 'diamond' : 'person'}
              size={12}
              color={isPro ? Colors.cyan : Colors.textMuted}
            />
            <Text style={[Typography.caption, { color: isPro ? Colors.cyan : Colors.textMuted }]}>
              {isPro ? 'PRO MEMBER' : 'FREE PLAN'}
            </Text>
          </View>
        </View>

        {/* ── Edit profile ── */}
        {editing && (
          <GlassCard style={styles.editCard}>
            <Text style={[Typography.h4, { marginBottom: Spacing.md }]}>Edit Profile</Text>
            <GlassInput
              label="Display Name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
            {msg ? (
              <Text
                style={[
                  Typography.bodySmall,
                  { color: msg.includes('updated') ? Colors.success : Colors.error, marginTop: 4 },
                ]}
              >
                {msg}
              </Text>
            ) : null}
            <View style={styles.editActions}>
              <GradientButton label="Save Changes" onPress={save} loading={busy} style={{ flex: 1 }} />
              <TouchableOpacity onPress={() => setEditing(false)} style={styles.cancelBtn}>
                <Text style={[Typography.button, { color: Colors.textMuted }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        )}

        {/* ── Account ── */}
        <Text style={[Typography.label, styles.sectionLabel]}>ACCOUNT</Text>
        <GlassCard padding={0}>
          <MenuRow icon="person-outline" label="Edit Profile" onPress={() => setEditing(true)} />
          <View style={styles.divider} />
          <MenuRow icon="mail-outline" label="Email" value={user?.email} />
          <View style={styles.divider} />
          <MenuRow
            icon="diamond-outline"
            label="Subscription"
            value={isPro ? 'Pro' : 'Free'}
            onPress={() => navigation.navigate('Subscription')}
          />
        </GlassCard>

        {/* ── Upgrade banner ── */}
        {!isPro && (
          <TouchableOpacity
            onPress={() => navigation.navigate('Subscription')}
            activeOpacity={0.8}
            style={styles.upgradeBanner}
          >
            <LinearGradient
              colors={['rgba(124,58,237,0.25)', 'rgba(6,182,212,0.15)']}
              style={styles.upgradeBannerInner}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Ionicons name="rocket-outline" size={22} color={Colors.purpleLight} />
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h4, { color: Colors.textPrimary }]}>Upgrade to Pro</Text>
                <Text style={[Typography.caption, { marginTop: 2 }]}>
                  100 images + 30 videos per day
                </Text>
              </View>
              <Ionicons name="arrow-forward" size={18} color={Colors.purpleLight} />
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* ── App ── */}
        <Text style={[Typography.label, styles.sectionLabel]}>APP</Text>
        <GlassCard padding={0}>
          <MenuRow
            icon="settings-outline"
            label="Settings"
            onPress={() => navigation.navigate('Settings')}
          />
          <View style={styles.divider} />
          <MenuRow icon="help-circle-outline" label="Help & Support" onPress={() => {}} />
          <View style={styles.divider} />
          <MenuRow icon="document-text-outline" label="Privacy Policy" onPress={() => {}} />
        </GlassCard>

        {/* ── Session ── */}
        <Text style={[Typography.label, styles.sectionLabel]}>SESSION</Text>
        <GlassCard padding={0}>
          <MenuRow icon="log-out-outline" label="Sign Out" onPress={logout} danger />
        </GlassCard>

        <Text style={[Typography.caption, { textAlign: 'center', marginTop: Spacing.lg }]}>
          Phantom City AI · Version 1.0.0
        </Text>
        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md },
  avatarSection: { alignItems: 'center', paddingVertical: Spacing.xl },
  glowRing: {
    position: 'absolute',
    top: Spacing.xl - 6,
    width: 96,
    height: 96,
    borderRadius: 48,
    overflow: 'hidden',
    opacity: 0.5,
  },
  glowRingGrad: { flex: 1, borderRadius: 48 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.bg,
  },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#fff' },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
    marginTop: 10,
    borderWidth: 1,
  },
  planBadgePro: {
    backgroundColor: 'rgba(6,182,212,0.1)',
    borderColor: 'rgba(6,182,212,0.3)',
  },
  planBadgeFree: { backgroundColor: Colors.bgCard, borderColor: Colors.border },
  editCard: { marginBottom: Spacing.md },
  editActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    alignItems: 'center',
  },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 14 },
  sectionLabel: { marginBottom: Spacing.sm, marginTop: Spacing.lg },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
  },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { height: 1, backgroundColor: Colors.border, marginLeft: 62 },
  upgradeBanner: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  upgradeBannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: Spacing.md,
  },
});
