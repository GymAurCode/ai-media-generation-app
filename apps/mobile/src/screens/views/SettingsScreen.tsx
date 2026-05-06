import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../state/auth/AuthContext';
import { api } from '../../api/api';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { GlassCard } from '../../components/GlassCard';
import { Colors, Radius, Spacing, Typography } from '../../theme';

// ─── Toggle Row ───────────────────────────────────────────────────────────────
function ToggleRow({
  icon,
  label,
  sublabel,
  value,
  onToggle,
}: {
  icon: string;
  label: string;
  sublabel?: string;
  value: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon as any} size={18} color={Colors.purpleLight} />
      </View>
      <View style={styles.rowText}>
        <Text style={[Typography.body, { color: Colors.textPrimary }]}>{label}</Text>
        {sublabel ? <Text style={[Typography.caption, { marginTop: 1 }]}>{sublabel}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: Colors.bgCard, true: Colors.purple }}
        thumbColor={value ? Colors.purpleLight : Colors.textMuted}
        ios_backgroundColor={Colors.bgCard}
      />
    </View>
  );
}

// ─── Info Row ─────────────────────────────────────────────────────────────────
function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon as any} size={18} color={Colors.textMuted} />
      </View>
      <View style={styles.rowText}>
        <Text style={[Typography.body, { color: Colors.textPrimary }]}>{label}</Text>
      </View>
      <Text style={[Typography.bodySmall, { color: Colors.textMuted, maxWidth: 160 }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function SettingsScreen() {
  const { auth } = useAuth();
  const user = auth.status === 'signed_in' ? auth.user : null;

  const [darkMode, setDarkMode] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [generationAlerts, setGenerationAlerts] = useState(true);
  const [marketingEmails, setMarketingEmails] = useState(false);
  const [autoSave, setAutoSave] = useState(true);
  const [highQuality, setHighQuality] = useState(false);

  return (
    <ScreenWrapper gradient>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={Typography.h2}>Settings</Text>
          <Text style={[Typography.bodySmall, { marginTop: 2 }]}>Customize your experience</Text>
        </View>

        {/* Appearance */}
        <Text style={[Typography.label, styles.sectionLabel]}>APPEARANCE</Text>
        <GlassCard padding={0}>
          <ToggleRow
            icon="moon-outline"
            label="Dark Mode"
            sublabel="Easier on the eyes"
            value={darkMode}
            onToggle={setDarkMode}
          />
          <View style={styles.divider} />
          <ToggleRow
            icon="sparkles-outline"
            label="High Quality Preview"
            sublabel="Uses more data"
            value={highQuality}
            onToggle={setHighQuality}
          />
        </GlassCard>

        {/* Generation */}
        <Text style={[Typography.label, styles.sectionLabel]}>GENERATION</Text>
        <GlassCard padding={0}>
          <ToggleRow
            icon="save-outline"
            label="Auto-Save Results"
            sublabel="Save to camera roll automatically"
            value={autoSave}
            onToggle={setAutoSave}
          />
        </GlassCard>

        {/* Notifications */}
        <Text style={[Typography.label, styles.sectionLabel]}>NOTIFICATIONS</Text>
        <GlassCard padding={0}>
          <ToggleRow
            icon="notifications-outline"
            label="Push Notifications"
            sublabel="Enable all notifications"
            value={notifications}
            onToggle={setNotifications}
          />
          <View style={styles.divider} />
          <ToggleRow
            icon="checkmark-circle-outline"
            label="Generation Complete"
            sublabel="Alert when AI finishes"
            value={generationAlerts}
            onToggle={setGenerationAlerts}
          />
          <View style={styles.divider} />
          <ToggleRow
            icon="mail-outline"
            label="Marketing Emails"
            sublabel="Tips, updates & offers"
            value={marketingEmails}
            onToggle={setMarketingEmails}
          />
        </GlassCard>

        {/* API Info */}
        <Text style={[Typography.label, styles.sectionLabel]}>API INFORMATION</Text>
        <GlassCard padding={0}>
          <InfoRow icon="server-outline" label="API Endpoint" value={api.baseUrl} />
          <View style={styles.divider} />
          <InfoRow icon="person-outline" label="Account" value={user?.email ?? '—'} />
          <View style={styles.divider} />
          <InfoRow icon="diamond-outline" label="Plan" value={user ? `${user.plan.toUpperCase()} · ${user.subscriptionStatus}` : '—'} />
          <View style={styles.divider} />
          <InfoRow icon="shield-checkmark-outline" label="Role" value={user?.role ?? '—'} />
        </GlassCard>

        {/* About */}
        <Text style={[Typography.label, styles.sectionLabel]}>ABOUT</Text>
        <GlassCard padding={0}>
          <InfoRow icon="information-circle-outline" label="Version" value="1.0.0" />
          <View style={styles.divider} />
          <InfoRow icon="code-slash-outline" label="App" value="Phantom City AI" />
          <View style={styles.divider} />
          <InfoRow icon="globe-outline" label="Environment" value={__DEV__ ? 'Development' : 'Production'} />
        </GlassCard>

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
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginLeft: 62,
  },
});
