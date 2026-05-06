import React, { useCallback, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '../../state/auth/AuthContext';
import { api } from '../../api/api';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { GradientButton } from '../../components/GradientButton';
import { PressableScale } from '../../components/PressableScale';
import { Colors, Radius, Spacing, Typography } from '../../theme';

type PlanId = 'free' | 'pro' | 'ultra';

interface Plan {
  id: PlanId;
  name: string;
  price: string;
  period: string;
  description: string;
  gradient: readonly [string, string];
  features: string[];
  popular?: boolean;
  cta: string;
}

const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    period: '/month',
    description: 'Perfect for exploring AI generation',
    gradient: ['#1e293b', '#0f172a'],
    cta: 'Current Plan',
    features: [
      '5 image generations / day',
      '2 video generations / day',
      'Standard quality output',
      'Community support',
      'Watermarked exports',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$19',
    period: '/month',
    description: 'For creators who need more power',
    gradient: ['#7C3AED', '#4F46E5'],
    cta: 'Upgrade to Pro',
    popular: true,
    features: [
      '100 image generations / day',
      '30 video generations / day',
      'HD quality output',
      'Priority processing',
      'No watermarks',
      'Email support',
      'API access',
    ],
  },
  {
    id: 'ultra',
    name: 'Ultra',
    price: '$49',
    period: '/month',
    description: 'For studios and power users',
    gradient: ['#0891B2', '#7C3AED'],
    cta: 'Upgrade to Ultra',
    features: [
      'Unlimited image generations',
      'Unlimited video generations',
      '4K quality output',
      'Instant processing',
      'No watermarks',
      'Dedicated support',
      'API access + webhooks',
      'Custom model fine-tuning',
    ],
  },
];

// ─── Feature Row ──────────────────────────────────────────────────────────────
function FeatureRow({ text, included = true }: { text: string; included?: boolean }) {
  return (
    <View style={styles.featureRow}>
      <View style={[styles.featureIcon, { backgroundColor: included ? 'rgba(16,185,129,0.15)' : 'rgba(71,85,105,0.15)' }]}>
        <Ionicons name={included ? 'checkmark' : 'close'} size={12} color={included ? Colors.success : Colors.textMuted} />
      </View>
      <Text style={[Typography.bodySmall, { color: included ? Colors.textSecondary : Colors.textMuted, flex: 1 }]}>
        {text}
      </Text>
    </View>
  );
}

// ─── Plan Card ────────────────────────────────────────────────────────────────
function PlanCard({ plan, isActive, onSelect }: { plan: Plan; isActive: boolean; onSelect: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 30 }).start();
  }, [scale]);
  const handlePressOut = useCallback(() => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30 }).start();
  }, [scale]);

  return (
    <Animated.View style={[{ transform: [{ scale }] }, plan.popular && styles.popularWrapper]}>
      {plan.popular && (
        <View style={styles.popularBadge}>
          <LinearGradient colors={Colors.gradientPrimary} style={styles.popularBadgeGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Ionicons name="star" size={10} color="#fff" />
            <Text style={[Typography.caption, { color: '#fff' }]}>MOST POPULAR</Text>
          </LinearGradient>
        </View>
      )}
      <TouchableOpacity
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onSelect}
        activeOpacity={1}
        style={[styles.planCard, isActive && styles.planCardActive]}
      >
        <BlurView intensity={20} tint="dark" style={styles.planBlur}>
          <View style={styles.planOverlay} />

          {/* Header gradient strip */}
          <LinearGradient colors={plan.gradient} style={styles.planHeader} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <View>
              <Text style={[Typography.h3, { color: '#fff' }]}>{plan.name}</Text>
              <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.7)', marginTop: 2 }]}>{plan.description}</Text>
            </View>
            <View style={styles.priceBlock}>
              <Text style={[Typography.hero, { color: '#fff', fontSize: 28 }]}>{plan.price}</Text>
              <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.7)' }]}>{plan.period}</Text>
            </View>
          </LinearGradient>

          {/* Features */}
          <View style={styles.planFeatures}>
            {plan.features.map((f) => (
              <FeatureRow key={f} text={f} />
            ))}
          </View>

          {/* CTA */}
          {isActive ? (
            <View style={styles.activePill}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
              <Text style={[Typography.button, { color: Colors.success }]}>Current Plan</Text>
            </View>
          ) : (
            <GradientButton
              label={plan.cta}
              onPress={onSelect}
              colors={plan.gradient}
              style={styles.planCta}
            />
          )}
        </BlurView>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function SubscriptionScreen() {
  const { auth } = useAuth();
  const accessToken = auth.status === 'signed_in' ? auth.accessToken : '';
  const currentPlan = auth.status === 'signed_in' ? auth.user.plan : 'free';
  const [busy, setBusy] = useState(false);

  async function handleSelect(plan: Plan) {
    if (plan.id === 'free' || plan.id === currentPlan) return;
    setBusy(true);
    try {
      const out = await api.createCheckoutSession(accessToken, {
        successUrl: 'https://umxai.app/success',
        cancelUrl: 'https://umxai.app/cancel',
      });
      await WebBrowser.openBrowserAsync(out.url);
    } catch (e) {
      // handle error
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenWrapper gradient>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <LinearGradient colors={Colors.gradientPrimary} style={styles.headerIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Ionicons name="diamond-outline" size={24} color="#fff" />
          </LinearGradient>
          <Text style={[Typography.h1, { textAlign: 'center', marginTop: 16 }]}>Choose Your Plan</Text>
          <Text style={[Typography.body, { textAlign: 'center', marginTop: 8 }]}>
            Unlock the full power of AI media generation
          </Text>
        </View>

        {/* Glow orb */}
        <View style={styles.glowOrb} />

        {/* Plans */}
        <View style={styles.plans}>
          {PLANS.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              isActive={plan.id === currentPlan}
              onSelect={() => void handleSelect(plan)}
            />
          ))}
        </View>

        {/* Trust badges */}
        <View style={styles.trustRow}>
          {[
            { icon: 'shield-checkmark-outline', label: 'Secure Payment' },
            { icon: 'refresh-outline', label: 'Cancel Anytime' },
            { icon: 'flash-outline', label: 'Instant Access' },
          ].map((t) => (
            <View key={t.label} style={styles.trustBadge}>
              <Ionicons name={t.icon as any} size={16} color={Colors.purpleLight} />
              <Text style={[Typography.caption, { color: Colors.textSecondary, marginTop: 4, textAlign: 'center' }]}>{t.label}</Text>
            </View>
          ))}
        </View>

        <Text style={[Typography.caption, { textAlign: 'center', marginTop: Spacing.md }]}>
          Powered by Stripe · Prices in USD · Billed monthly
        </Text>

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
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowOrb: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: Colors.purple,
    opacity: 0.06,
    alignSelf: 'center',
    top: 60,
  },
  plans: {
    gap: Spacing.md,
  },
  popularWrapper: {
    marginTop: 16,
  },
  popularBadge: {
    position: 'absolute',
    top: -14,
    alignSelf: 'center',
    zIndex: 10,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  popularBadgeGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  planCard: {
    borderRadius: Radius.xxl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  planCardActive: {
    borderColor: Colors.success,
  },
  planBlur: {
    borderRadius: Radius.xxl,
  },
  planOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  priceBlock: {
    alignItems: 'flex-end',
  },
  planFeatures: {
    padding: Spacing.md,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planCta: {
    margin: Spacing.md,
    marginTop: 4,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    margin: Spacing.md,
    marginTop: 4,
    paddingVertical: 14,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
  },
  trustRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xl,
    marginTop: Spacing.xl,
  },
  trustBadge: {
    alignItems: 'center',
    gap: 4,
  },
});
