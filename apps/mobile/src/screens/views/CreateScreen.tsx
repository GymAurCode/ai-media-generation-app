import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { useRoute } from '@react-navigation/native';
import { useAuth } from '../../state/auth/AuthContext';
import { api } from '../../api/api';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { GlassCard } from '../../components/GlassCard';
import { GradientButton } from '../../components/GradientButton';
import { PressableScale } from '../../components/PressableScale';
import { StatusBadge } from '../../components/StatusBadge';
import { Colors, Radius, Spacing, Typography } from '../../theme';

const { width } = Dimensions.get('window');

type Mode = 'text_to_image' | 'text_to_video' | 'image_to_video';

const MODES: {
  id: Mode;
  label: string;
  icon: string;
  desc: string;
  gradient: readonly [string, string];
}[] = [
  {
    id: 'text_to_image',
    label: 'Text → Image',
    icon: 'image-outline',
    desc: 'Generate stunning images from text',
    gradient: ['#7C3AED', '#4F46E5'],
  },
  {
    id: 'text_to_video',
    label: 'Text → Video',
    icon: 'videocam-outline',
    desc: 'Create videos from descriptions',
    gradient: ['#0891B2', '#0E7490'],
  },
  {
    id: 'image_to_video',
    label: 'Image → Video',
    icon: 'film-outline',
    desc: 'Animate your images with AI',
    gradient: ['#059669', '#0D9488'],
  },
];

const EXAMPLE_PROMPTS: Record<Mode, string[]> = {
  text_to_image: [
    'Cyberpunk city at night, neon lights, rain',
    'Ethereal forest with glowing mushrooms',
    'Futuristic space station interior',
  ],
  text_to_video: [
    'Ocean waves crashing at sunset, cinematic',
    'Time-lapse of clouds over mountains',
    'Abstract particles flowing in space',
  ],
  image_to_video: [
    'Slowly zoom in, add subtle motion',
    'Gentle camera pan from left to right',
    'Add flowing water and wind effects',
  ],
};

// ─── Mode Selector ────────────────────────────────────────────────────────────
function ModeSelector({
  selected,
  onSelect,
}: {
  selected: Mode;
  onSelect: (m: Mode) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.modeScroll}
    >
      {MODES.map((m) => {
        const active = selected === m.id;
        return (
          <PressableScale key={m.id} onPress={() => onSelect(m.id)} style={styles.modeCard}>
            {active ? (
              <LinearGradient
                colors={m.gradient}
                style={styles.modeCardInner}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name={m.icon as any} size={20} color="#fff" />
                <Text style={[Typography.buttonSm, { color: '#fff', marginTop: 6 }]}>{m.label}</Text>
                <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.7)', marginTop: 2 }]}>
                  {m.desc}
                </Text>
              </LinearGradient>
            ) : (
              <View style={[styles.modeCardInner, styles.modeCardInactive]}>
                <Ionicons name={m.icon as any} size={20} color={Colors.textMuted} />
                <Text style={[Typography.buttonSm, { color: Colors.textSecondary, marginTop: 6 }]}>
                  {m.label}
                </Text>
                <Text style={[Typography.caption, { marginTop: 2 }]}>{m.desc}</Text>
              </View>
            )}
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

// ─── Pulse ring ───────────────────────────────────────────────────────────────
function PulseRing() {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.4,
            duration: 1000,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 1000,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0, duration: 1000, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.6, duration: 1000, useNativeDriver: true }),
        ]),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return <Animated.View style={[styles.pulseRing, { transform: [{ scale }], opacity }]} />;
}

// ─── Action button row ────────────────────────────────────────────────────────
function ActionButton({
  icon,
  label,
  onPress,
  gradient,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  gradient?: readonly [string, string];
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={styles.actionBtn}>
      {gradient ? (
        <LinearGradient
          colors={gradient}
          style={styles.actionBtnInner}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Ionicons name={icon as any} size={16} color="#fff" />
          <Text style={[Typography.buttonSm, { color: '#fff' }]}>{label}</Text>
        </LinearGradient>
      ) : (
        <View style={[styles.actionBtnInner, styles.actionBtnSecondary]}>
          <Ionicons name={icon as any} size={16} color={Colors.textPrimary} />
          <Text style={[Typography.buttonSm, { color: Colors.textPrimary }]}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ─── Result Preview ───────────────────────────────────────────────────────────
function ResultPreview({ generation }: { generation: any }) {
  const [downloading, setDownloading] = useState(false);

  if (!generation) return null;

  const isImage = generation.resultMimeType?.startsWith('image/');
  const hasResult = generation.status === 'completed' && generation.resultUrl;
  const isProcessing =
    generation.status === 'pending' || generation.status === 'processing';

  // ── Open in browser ──
  async function handleView() {
    if (!generation.resultUrl) return;
    await WebBrowser.openBrowserAsync(generation.resultUrl);
  }

  // ── Download to device ──
  async function handleDownload() {
    if (!generation.resultUrl || downloading) return;
    setDownloading(true);
    try {
      const ext = isImage ? 'png' : 'mp4';
      const filename = `umxai_${Date.now()}.${ext}`;

      // expo-file-system v55 uses the new class-based API
      const cacheDir = new FileSystem.Directory(FileSystem.Paths.cache);
      const destFile = new FileSystem.File(cacheDir, filename);

      // Download the remote URL into the cache file
      await FileSystem.File.downloadFileAsync(generation.resultUrl, destFile);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(destFile.uri, {
          mimeType: isImage ? 'image/png' : 'video/mp4',
          dialogTitle: 'Save or share your creation',
          UTI: isImage ? 'public.png' : 'public.mpeg-4',
        });
      } else {
        Alert.alert('Saved', `File saved to cache: ${filename}`);
      }
    } catch (e) {
      Alert.alert('Download failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <GlassCard style={styles.resultCard} padding={0}>
      {/* Header */}
      <View style={styles.resultHeader}>
        <Text style={Typography.h4}>Output</Text>
        <StatusBadge status={generation.status} />
      </View>

      {/* Processing */}
      {isProcessing && (
        <View style={styles.processingArea}>
          <View style={styles.pulseContainer}>
            <PulseRing />
            <LinearGradient
              colors={Colors.gradientPrimary}
              style={styles.processingIcon}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="sparkles" size={24} color="#fff" />
            </LinearGradient>
          </View>
          <Text style={[Typography.h4, { marginTop: 16, textAlign: 'center' }]}>
            AI is generating…
          </Text>
          <Text style={[Typography.bodySmall, { textAlign: 'center', marginTop: 4 }]}>
            This may take a moment. Check History for updates.
          </Text>
        </View>
      )}

      {/* Failed */}
      {generation.status === 'failed' && (
        <View style={styles.processingArea}>
          <View style={[styles.processingIcon, { backgroundColor: 'rgba(239,68,68,0.15)' }]}>
            <Ionicons name="close-circle" size={24} color={Colors.error} />
          </View>
          <Text style={[Typography.h4, { marginTop: 16, color: Colors.error }]}>
            Generation Failed
          </Text>
          <Text
            style={[
              Typography.bodySmall,
              { textAlign: 'center', marginTop: 4, color: Colors.textMuted },
            ]}
          >
            {generation.error || 'Something went wrong. Please try again.'}
          </Text>
        </View>
      )}

      {/* ── Image result ── */}
      {hasResult && isImage && (
        <View>
          <Image
            source={{ uri: generation.resultUrl }}
            style={styles.resultImage}
            contentFit="cover"
          />
          {/* Action row below image */}
          <View style={styles.resultActions}>
            <ActionButton
              icon="eye-outline"
              label="View"
              onPress={handleView}
            />
            <ActionButton
              icon={downloading ? 'hourglass-outline' : 'download-outline'}
              label={downloading ? 'Saving…' : 'Download'}
              onPress={handleDownload}
              gradient={Colors.gradientPrimary}
            />
            <ActionButton
              icon="share-outline"
              label="Share"
              onPress={handleDownload}
            />
          </View>
        </View>
      )}

      {/* ── Video result ── */}
      {hasResult && !isImage && (
        <View>
          <LinearGradient
            colors={['#1a1040', '#0d1a2e']}
            style={styles.videoPlaceholder}
          >
            <View style={styles.videoReadyIcon}>
              <Ionicons name="play-circle" size={52} color={Colors.cyan} />
            </View>
            <Text style={[Typography.h4, { marginTop: 10, color: Colors.textPrimary }]}>
              Video Ready
            </Text>
            <Text style={[Typography.bodySmall, { marginTop: 4, color: Colors.textSecondary }]}>
              Tap View to watch or Download to save
            </Text>
          </LinearGradient>
          {/* Action row below video placeholder */}
          <View style={styles.resultActions}>
            <ActionButton
              icon="eye-outline"
              label="View"
              onPress={handleView}
            />
            <ActionButton
              icon={downloading ? 'hourglass-outline' : 'download-outline'}
              label={downloading ? 'Saving…' : 'Download'}
              onPress={handleDownload}
              gradient={['#0891B2', '#0E7490']}
            />
            <ActionButton
              icon="share-outline"
              label="Share"
              onPress={handleDownload}
            />
          </View>
        </View>
      )}
    </GlassCard>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export function CreateScreen() {
  const { auth } = useAuth();
  const route = useRoute<any>();
  const accessToken = auth.status === 'signed_in' ? auth.accessToken : '';

  const [mode, setMode] = useState<Mode>(route.params?.mode ?? 'text_to_image');
  const [prompt, setPrompt] = useState('');
  const [picked, setPicked] = useState<{ uri: string; name: string; type: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [generation, setGeneration] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (route.params?.mode) setMode(route.params.mode);
  }, [route.params?.mode]);

  // Poll until terminal state
  useEffect(() => {
    if (
      !generation ||
      generation.status === 'completed' ||
      generation.status === 'failed'
    ) {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }
    pollRef.current = setInterval(async () => {
      try {
        const out = await api.getGeneration(accessToken, generation.id);
        setGeneration(out.generation);
      } catch {}
    }, 3500);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [generation, accessToken]);

  const pickImage = useCallback(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    setPicked({ uri: asset.uri, name: 'source.jpg', type: asset.mimeType ?? 'image/jpeg' });
  }, []);

  const canSubmit =
    prompt.trim().length >= 3 && (mode !== 'image_to_video' || !!picked) && !busy;

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    setGeneration(null);
    try {
      const out =
        mode === 'text_to_image'
          ? await api.createTextToImage(accessToken, prompt.trim())
          : mode === 'text_to_video'
          ? await api.createTextToVideo(accessToken, prompt.trim())
          : await api.createImageToVideo(accessToken, {
              prompt: prompt.trim(),
              file: picked!,
            });
      const gen = await api.getGeneration(accessToken, out.generationId);
      setGeneration(gen.generation);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generation failed');
    } finally {
      setBusy(false);
    }
  }

  const currentMode = MODES.find((m) => m.id === mode)!;

  return (
    <ScreenWrapper gradient>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={Typography.h2}>Create</Text>
              <Text style={[Typography.bodySmall, { marginTop: 2 }]}>
                Generate AI media instantly
              </Text>
            </View>
            <LinearGradient
              colors={currentMode.gradient}
              style={styles.headerIcon}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name={currentMode.icon as any} size={20} color="#fff" />
            </LinearGradient>
          </View>

          {/* Mode selector */}
          <Text style={[Typography.label, styles.sectionLabel]}>GENERATION TYPE</Text>
          <ModeSelector
            selected={mode}
            onSelect={(m) => {
              setMode(m);
              setGeneration(null);
              setPicked(null);
            }}
          />

          {/* Prompt */}
          <Text style={[Typography.label, styles.sectionLabel]}>YOUR PROMPT</Text>
          <GlassCard padding={0} style={styles.promptCard}>
            <View style={styles.promptInner}>
              <View style={styles.promptTextArea}>
                <View style={styles.promptTextAreaInner}>
                  <Text style={[Typography.caption, { color: Colors.purpleLight, marginBottom: 8 }]}>
                    {currentMode.label.toUpperCase()}
                  </Text>
                  <TextInput
                    value={prompt}
                    onChangeText={setPrompt}
                    placeholder={`Describe what you want to ${
                      mode === 'text_to_image' ? 'see' : 'create'
                    }…`}
                    placeholderTextColor={Colors.textMuted}
                    multiline
                    style={styles.promptText}
                    selectionColor={Colors.purpleLight}
                  />
                </View>
              </View>
              {/* Example chips */}
              <View style={styles.examplesRow}>
                <Text style={[Typography.caption, { marginRight: 8 }]}>TRY:</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {EXAMPLE_PROMPTS[mode].map((ex) => (
                    <TouchableOpacity
                      key={ex}
                      onPress={() => setPrompt(ex)}
                      style={styles.exampleChip}
                    >
                      <Text
                        style={[Typography.caption, { color: Colors.purpleLight }]}
                        numberOfLines={1}
                      >
                        {ex}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
          </GlassCard>

          {/* Image picker */}
          {mode === 'image_to_video' && (
            <>
              <Text style={[Typography.label, styles.sectionLabel]}>SOURCE IMAGE</Text>
              <PressableScale onPress={pickImage} style={styles.imagePicker}>
                {picked ? (
                  <View style={styles.imagePickerFilled}>
                    <Image
                      source={{ uri: picked.uri }}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                    />
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.7)']}
                      style={styles.imagePickerOverlay}
                    >
                      <View style={styles.imagePickerChange}>
                        <Ionicons name="camera-outline" size={16} color="#fff" />
                        <Text style={[Typography.buttonSm, { color: '#fff' }]}>Change</Text>
                      </View>
                    </LinearGradient>
                  </View>
                ) : (
                  <LinearGradient
                    colors={['rgba(124,58,237,0.1)', 'rgba(37,99,235,0.05)']}
                    style={styles.imagePickerEmpty}
                  >
                    <View style={styles.imagePickerIcon}>
                      <Ionicons name="image-outline" size={28} color={Colors.purpleLight} />
                    </View>
                    <Text style={[Typography.h4, { marginTop: 12 }]}>Upload Source Image</Text>
                    <Text style={[Typography.bodySmall, { marginTop: 4, textAlign: 'center' }]}>
                      Tap to select an image to animate
                    </Text>
                  </LinearGradient>
                )}
              </PressableScale>
            </>
          )}

          {/* Error */}
          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={Colors.error} />
              <Text style={[Typography.bodySmall, { color: Colors.error, flex: 1 }]}>{error}</Text>
            </View>
          )}

          {/* Generate button */}
          <GradientButton
            label={busy ? 'Generating…' : 'Generate'}
            onPress={submit}
            loading={busy}
            disabled={!canSubmit}
            size="lg"
            colors={currentMode.gradient}
            style={styles.generateBtn}
            icon={!busy ? <Ionicons name="sparkles" size={18} color="#fff" /> : undefined}
          />

          {/* Result */}
          {generation && <ResultPreview generation={generation} />}

          <View style={{ height: Spacing.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: { marginBottom: Spacing.sm, marginTop: Spacing.md },
  modeScroll: { gap: 10, paddingRight: Spacing.md },
  modeCard: {
    width: 150,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modeCardInner: { padding: 14, borderRadius: Radius.xl, minHeight: 110 },
  modeCardInactive: { backgroundColor: Colors.bgCard },
  promptCard: { borderColor: Colors.borderAccent },
  promptInner: { overflow: 'hidden', borderRadius: Radius.xl },
  promptTextArea: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  promptTextAreaInner: { padding: Spacing.md },
  promptText: {
    ...Typography.body,
    color: Colors.textPrimary,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  examplesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingLeft: Spacing.md,
  },
  exampleChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(124,58,237,0.12)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    maxWidth: 180,
  },
  imagePicker: {
    height: 180,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderStyle: 'dashed',
  },
  imagePickerFilled: { flex: 1 },
  imagePickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: 12,
  },
  imagePickerChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  imagePickerEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  imagePickerIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: 'rgba(124,58,237,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderRadius: Radius.md,
    padding: 12,
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
  },
  generateBtn: { marginTop: Spacing.md },
  // Result card
  resultCard: { marginTop: Spacing.lg, overflow: 'hidden' },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  processingArea: { alignItems: 'center', padding: Spacing.xl },
  pulseContainer: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
  pulseRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: Colors.purple,
  },
  processingIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultImage: { width: '100%', height: 300 },
  videoPlaceholder: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  videoReadyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(6,182,212,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Action buttons below result
  resultActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBtn: {
    flex: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  actionBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: Radius.lg,
  },
  actionBtnSecondary: {
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
