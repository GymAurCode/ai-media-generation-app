import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image as RNImage,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../api/api';
import { useAuth } from '../../state/auth/AuthContext';
import { authStorage } from '../../state/auth/authStorage';
import { GlassInput } from '../../components/GlassInput';
import { GradientButton } from '../../components/GradientButton';
import { Colors, Radius, Spacing, Typography } from '../../theme';

const { width, height } = Dimensions.get('window');
type Mode = 'login' | 'signup';

const APP_LOGO = require('../../../public/logo.jpeg');
const APP_NAME = 'Phantom City AI';
const APP_TAGLINE = 'GENERATE · CREATE · INSPIRE';

// ─── Splash ──────────────────────────────────────────────────────────────────
function SplashOverlay({ onDone }: { onDone: () => void }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, useNativeDriver: true, damping: 12, stiffness: 100 }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
      Animated.timing(glowOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.delay(900),
      Animated.timing(opacity, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start(() => onDone());
  }, []);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.splash, { opacity }]} pointerEvents="none">
      <LinearGradient colors={['#0B0F1A', '#0F1628', '#0B0F1A']} style={StyleSheet.absoluteFill} />
      <Animated.View style={{ opacity: glowOpacity, ...StyleSheet.absoluteFillObject }}>
        <View style={styles.splashGlow} />
      </Animated.View>
      <Animated.View style={{ transform: [{ scale: logoScale }], opacity: logoOpacity, alignItems: 'center' }}>
        <View style={styles.splashLogoWrap}>
          <RNImage source={APP_LOGO} style={styles.splashLogoImg} resizeMode="cover" />
        </View>
        <Text style={styles.logoText}>{APP_NAME}</Text>
        <Text style={[Typography.bodySmall, { marginTop: 6, letterSpacing: 2 }]}>{APP_TAGLINE}</Text>
      </Animated.View>
    </Animated.View>
  );
}

// ─── Social Button ────────────────────────────────────────────────────────────
function SocialButton({ icon, label, onPress }: { icon: React.ReactNode; label: string; onPress: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={{ flex: 1, transform: [{ scale }] }}>
      <TouchableOpacity
        onPressIn={() => Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 30 }).start()}
        onPressOut={() => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30 }).start()}
        onPress={onPress}
        activeOpacity={1}
        style={styles.socialBtn}
      >
        {icon}
        <Text style={[Typography.buttonSm, { color: Colors.textPrimary }]}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function AuthScreen() {
  const { setAuth } = useAuth();
  const [splashDone, setSplashDone] = useState(false);
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslate = useRef(new Animated.Value(30)).current;

  const handleSplashDone = useCallback(() => {
    setSplashDone(true);
    Animated.parallel([
      Animated.timing(contentOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(contentTranslate, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 120 }),
    ]).start();
  }, [contentOpacity, contentTranslate]);

  const switchMode = useCallback((m: Mode) => {
    setMode(m);
    setError(null);
  }, []);

  async function submit() {
    if (!email.trim()) { setError('Email is required'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setBusy(true);
    setError(null);
    try {
      const out =
        mode === 'signup'
          ? await api.register({ email: email.trim(), password, name: name.trim() || undefined })
          : await api.login({ email: email.trim(), password });
      await authStorage.set({ accessToken: out.accessToken, refreshToken: out.refreshToken });
      setAuth({ status: 'signed_in', accessToken: out.accessToken, refreshToken: out.refreshToken, user: out.user });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <LinearGradient colors={['#0F1628', '#0B0F1A']} style={StyleSheet.absoluteFill} />

      {/* Ambient glow orbs */}
      <View style={[styles.orb, styles.orbTopLeft]} />
      <View style={[styles.orb, styles.orbBottomRight]} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={{ opacity: contentOpacity, transform: [{ translateY: contentTranslate }] }}>
              {/* Logo */}
              <View style={styles.logoArea}>
                <View style={styles.splashLogoWrap}>
                  <RNImage source={APP_LOGO} style={styles.splashLogoImg} resizeMode="cover" />
                </View>
                <Text style={styles.logoText}>{APP_NAME}</Text>
                <Text style={[Typography.bodySmall, { textAlign: 'center', marginTop: 4 }]}>
                  Generate stunning AI media
                </Text>
              </View>

              {/* Tab switcher */}
              <View style={styles.tabRow}>
                {(['login', 'signup'] as Mode[]).map((m) => (
                  <TouchableOpacity key={m} onPress={() => switchMode(m)} style={[styles.tab, mode === m && styles.tabActive]}>
                    {mode === m && (
                      <LinearGradient colors={Colors.gradientPrimary} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
                    )}
                    <Text style={[Typography.button, { color: mode === m ? '#fff' : Colors.textMuted }]}>
                      {m === 'login' ? 'Sign In' : 'Sign Up'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Glass card */}
              <View style={styles.card}>
                <BlurView intensity={25} tint="dark" style={styles.cardBlur}>
                  <View style={styles.cardOverlay} />
                  <View style={styles.cardContent}>
                    {mode === 'signup' && (
                      <GlassInput
                        label="Full Name"
                        value={name}
                        onChangeText={setName}
                        autoCapitalize="words"
                        returnKeyType="next"
                      />
                    )}
                    <GlassInput
                      label="Email Address"
                      value={email}
                      onChangeText={setEmail}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      returnKeyType="next"
                      autoComplete="email"
                    />
                    <GlassInput
                      label="Password"
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPass}
                      returnKeyType="done"
                      onSubmitEditing={submit}
                      rightIcon={
                        <TouchableOpacity onPress={() => setShowPass((v) => !v)}>
                          <Ionicons name={showPass ? 'eye-off' : 'eye'} size={20} color={Colors.textMuted} />
                        </TouchableOpacity>
                      }
                    />

                    {error ? (
                      <View style={styles.errorBox}>
                        <Ionicons name="alert-circle" size={14} color={Colors.error} />
                        <Text style={[Typography.bodySmall, { color: Colors.error, flex: 1 }]}>{error}</Text>
                      </View>
                    ) : null}

                    {mode === 'login' && (
                      <TouchableOpacity style={styles.forgotBtn}>
                        <Text style={[Typography.bodySmall, { color: Colors.purpleLight }]}>Forgot password?</Text>
                      </TouchableOpacity>
                    )}

                    <GradientButton
                      label={mode === 'login' ? 'Sign In' : 'Create Account'}
                      onPress={submit}
                      loading={busy}
                      disabled={busy}
                      size="lg"
                      style={{ marginTop: 4 }}
                    />

                    {/* Divider */}
                    <View style={styles.divider}>
                      <View style={styles.dividerLine} />
                      <Text style={[Typography.caption, { marginHorizontal: 12 }]}>OR CONTINUE WITH</Text>
                      <View style={styles.dividerLine} />
                    </View>

                    {/* Social */}
                    <View style={styles.socialRow}>
                      <SocialButton
                        icon={<Ionicons name="logo-google" size={18} color={Colors.textPrimary} />}
                        label="Google"
                        onPress={() => {}}
                      />
                      <SocialButton
                        icon={<Ionicons name="logo-apple" size={18} color={Colors.textPrimary} />}
                        label="Apple"
                        onPress={() => {}}
                      />
                    </View>
                  </View>
                </BlurView>
              </View>

              <Text style={[Typography.caption, { textAlign: 'center', marginTop: Spacing.lg }]}>
                By continuing you agree to our{' '}
                <Text style={{ color: Colors.purpleLight }}>Terms</Text> &{' '}
                <Text style={{ color: Colors.purpleLight }}>Privacy Policy</Text>
              </Text>
            </Animated.View>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>

      {!splashDone && <SplashOverlay onDone={handleSplashDone} />}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  orb: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    opacity: 0.12,
  },
  orbTopLeft: {
    top: -80,
    left: -80,
    backgroundColor: Colors.purple,
  },
  orbBottomRight: {
    bottom: -80,
    right: -80,
    backgroundColor: Colors.cyan,
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  splashGlow: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: Colors.purple,
    opacity: 0.15,
    alignSelf: 'center',
    top: '50%',
    marginTop: -150,
  },
  logoArea: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  splashLogoWrap: {
    width: 80,
    height: 80,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
    borderWidth: 2,
    borderColor: Colors.borderAccent,
  },
  splashLogoImg: {
    width: '100%',
    height: '100%',
  },
  logoText: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 4,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tab: {
    flex: 1,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tabActive: {
    overflow: 'hidden',
  },
  card: {
    borderRadius: Radius.xxl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardBlur: {
    borderRadius: Radius.xxl,
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  cardContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderRadius: Radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: -4,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  socialRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  socialBtn: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
