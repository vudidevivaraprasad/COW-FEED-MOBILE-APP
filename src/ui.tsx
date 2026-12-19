import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { AlertCircle, ArrowRight, CheckCircle2, type LucideIcon } from 'lucide-react-native';

export const colors = {
  green: '#193c2c', deep: '#102d22', ink: '#1d3028', muted: '#6b756d', line: '#dce1d8',
  paper: '#f8f9f4', lime: '#d9e474', orange: '#d98557', white: '#ffffff',
  danger: '#9e3529', pale: '#edf2e8', warning: '#fff2df',
};

export function Button({ label, onPress, icon: Icon = ArrowRight, loading = false, disabled = false, secondary = false }: {
  label: string; onPress(): void; icon?: LucideIcon; loading?: boolean; disabled?: boolean; secondary?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || loading, busy: loading }}
    disabled={disabled || loading} onPress={onPress}
    style={({ pressed }) => [styles.button, secondary && styles.secondaryButton, (disabled || loading) && styles.disabled, pressed && styles.pressed]}>
    <Text style={[styles.buttonText, secondary && { color: colors.green }]}>{label}</Text>
    {loading ? <ActivityIndicator color={secondary ? colors.green : colors.white} /> : <Icon size={18} color={secondary ? colors.green : colors.white} />}
  </Pressable>;
}

export function IconButton({ icon: Icon, label, onPress, disabled = false }: { icon: LucideIcon; label: string; onPress(): void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.iconButton, disabled && styles.disabled, pressed && styles.pressed]}>
    <Icon size={20} color={colors.green} />
  </Pressable>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor="#849084" {...props} style={[styles.input, props.multiline && styles.multiline, props.style]} />
  </View>;
}

export function Notice({ text, success = false }: { text: string | null; success?: boolean }) {
  if (!text) return null;
  const Icon = success ? CheckCircle2 : AlertCircle;
  return <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.notice, success && styles.successNotice]}>
    <Icon size={19} color={success ? colors.green : colors.danger} />
    <Text selectable style={[styles.noticeText, success && { color: colors.green }]}>{text}</Text>
  </View>;
}

export function Empty({ title, detail, icon: Icon }: { title: string; detail: string; icon: LucideIcon }) {
  return <View style={styles.empty}><Icon color={colors.muted} size={32} strokeWidth={1.3} /><Text style={styles.subheading}>{title}</Text><Text style={styles.muted}>{detail}</Text></View>;
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange(value: T): void }) {
  return <View accessibilityRole="tablist" style={styles.segments}>{options.map(option => <Pressable key={option.value}
    accessibilityRole="tab" accessibilityState={{ selected: option.value === value }} onPress={() => onChange(option.value)}
    style={[styles.segment, value === option.value && styles.segmentActive]}>
    <Text style={[styles.segmentText, value === option.value && styles.segmentTextActive]}>{option.label}</Text>
  </Pressable>)}</View>;
}

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: colors.paper },
  content: { width: '100%', maxWidth: 840, alignSelf: 'center', padding: 20, gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  grow: { flex: 1, minWidth: 0 },
  title: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 32, color: colors.green, lineHeight: 39 },
  subheading: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 23, color: colors.ink, lineHeight: 29 },
  eyebrow: { fontFamily: 'DMSans_700Bold', fontSize: 10, color: '#66764a', letterSpacing: 0 },
  body: { fontFamily: 'DMSans_400Regular', fontSize: 14, lineHeight: 22, color: colors.ink },
  muted: { fontFamily: 'DMSans_400Regular', fontSize: 13, lineHeight: 21, color: colors.muted },
  strong: { fontFamily: 'DMSans_700Bold', color: colors.green, fontSize: 15 },
  tiny: { fontFamily: 'DMSans_500Medium', fontSize: 11, lineHeight: 17, color: colors.muted },
  button: { minHeight: 50, backgroundColor: colors.green, borderRadius: 4, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  buttonText: { fontFamily: 'DMSans_700Bold', fontSize: 14, lineHeight: 21, color: colors.white, flexShrink: 1 },
  secondaryButton: { backgroundColor: colors.pale, borderWidth: 1, borderColor: colors.line },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.7 },
  iconButton: { width: 44, height: 44, borderRadius: 4, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  field: { gap: 7 },
  label: { fontFamily: 'DMSans_700Bold', fontSize: 12, lineHeight: 18, color: '#43574a' },
  input: { minHeight: 50, backgroundColor: colors.white, borderColor: colors.line, borderWidth: 1, borderRadius: 4, paddingHorizontal: 13, paddingVertical: 12, fontFamily: 'DMSans_400Regular', fontSize: 15, color: colors.ink },
  multiline: { minHeight: 85, textAlignVertical: 'top' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, backgroundColor: colors.warning, padding: 14, borderRadius: 4 },
  noticeText: { flex: 1, fontFamily: 'DMSans_400Regular', fontSize: 13, lineHeight: 20, color: colors.danger },
  successNotice: { backgroundColor: '#eaf2de' },
  empty: { alignItems: 'center', paddingVertical: 45, paddingHorizontal: 15, gap: 10 },
  segments: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line },
  segment: { flex: 1, paddingVertical: 14, paddingHorizontal: 5, borderBottomWidth: 2, borderBottomColor: 'transparent', alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  segmentActive: { borderBottomColor: colors.green },
  segmentText: { fontFamily: 'DMSans_500Medium', color: colors.muted, fontSize: 13 },
  segmentTextActive: { fontFamily: 'DMSans_700Bold', color: colors.green },
  divider: { height: 1, backgroundColor: colors.line },
  badge: { fontFamily: 'DMSans_700Bold', fontSize: 10, color: colors.green, backgroundColor: '#eaf0d8', paddingVertical: 5, paddingHorizontal: 8, alignSelf: 'flex-start' },
});