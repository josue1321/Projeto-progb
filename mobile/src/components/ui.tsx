import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ColorValue,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, space } from "../lib/theme";

type IconName = keyof typeof Ionicons.glyphMap;

export function Screen({
  children,
  onRefresh,
  edges = ["bottom"],
  padded = true,
}: {
  children: ReactNode;
  onRefresh?: () => Promise<unknown> | unknown;
  edges?: ("top" | "bottom" | "left" | "right")[];
  padded?: boolean;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setRefreshing(false);
    }
  };
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.paper }}
      edges={edges}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            { gap: space.lg, paddingBottom: 40 },
            padded && { padding: space.lg },
          ]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={refresh}
                tintColor={colors.brand}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  danger,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  danger?: boolean;
}) {
  return (
    <View
      style={[
        s.card,
        danger && { borderColor: "#e6b8b3", backgroundColor: "#fffaf8" },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export const Between = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) => (
  <View
    style={[
      {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: space.md,
      },
      style,
    ]}
  >
    {children}
  </View>
);

export const Row = ({
  children,
  last,
  style,
  onPress,
}: {
  children: ReactNode;
  last?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) => {
  const body = [s.row, last && { borderBottomWidth: 0 }, style];
  return onPress ? (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [body, pressed && { opacity: 0.6 }]}
    >
      {children}
    </Pressable>
  ) : (
    <View style={body}>{children}</View>
  );
};

export const H1 = ({ children }: { children: ReactNode }) => (
  <Text style={s.h1}>{children}</Text>
);
export const H2 = ({ children }: { children: ReactNode }) => (
  <Text style={s.h2}>{children}</Text>
);
export const H3 = ({ children }: { children: ReactNode }) => (
  <Text style={s.h3}>{children}</Text>
);
export const Muted = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}) => (
  <Text style={[{ color: colors.muted, fontSize: 13, lineHeight: 18 }, style]}>
    {children}
  </Text>
);
export const Body = ({
  children,
  bold,
}: {
  children: ReactNode;
  bold?: boolean;
}) => (
  <Text
    style={{
      color: colors.ink,
      fontSize: 15,
      fontWeight: bold ? "700" : "400",
    }}
  >
    {children}
  </Text>
);

export function Err({ e }: { e?: string }) {
  return e ? (
    <View style={s.err}>
      <Text style={{ color: "#9d302a", fontSize: 14 }}>{e}</Text>
    </View>
  ) : null;
}

export function Empty({ text }: { text: string }) {
  return (
    <Text
      style={{
        color: colors.muted,
        paddingVertical: space.md,
        textAlign: "center",
      }}
    >
      {text}
    </Text>
  );
}

export const Loading = () => (
  <View style={{ padding: space.xl, alignItems: "center" }}>
    <ActivityIndicator color={colors.brand} />
  </View>
);

type BtnProps = {
  title?: string;
  onPress?: () => void;
  variant?: "primary" | "ghost" | "danger";
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
  label?: string;
};

export function Btn({
  title,
  onPress,
  variant = "primary",
  icon,
  disabled,
  loading,
  small,
  style,
  label,
}: BtnProps) {
  const fg = variant === "ghost" ? colors.brand : "#fff";
  const bg =
    variant === "primary"
      ? colors.brand
      : variant === "danger"
        ? colors.danger
        : "transparent";
  const border = variant === "ghost" ? colors.lineStrong : bg;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      style={({ pressed }) => [
        s.btn,
        {
          backgroundColor: bg,
          borderColor: border,
          minHeight: small ? 38 : 46,
          paddingHorizontal: title ? (small ? 12 : 16) : 0,
          width: title ? undefined : small ? 38 : 46,
        },
        pressed && { opacity: 0.8 },
        (disabled || loading) && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : icon ? (
        <Ionicons name={icon} size={small ? 18 : 20} color={fg} />
      ) : null}
      {title ? (
        <Text
          style={{ color: fg, fontWeight: "600", fontSize: small ? 14 : 15 }}
        >
          {title}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function Field({
  label,
  style,
  ...rest
}: { label?: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Text style={{ fontWeight: "600", color: colors.ink }}>{label}</Text>
      ) : null}
      <TextInput
        placeholderTextColor="#949c98"
        {...rest}
        style={[
          s.input,
          rest.multiline && { minHeight: 90, textAlignVertical: "top" },
          style,
        ]}
      />
    </View>
  );
}

export function PasswordField({
  label,
  ...rest
}: { label?: string } & TextInputProps) {
  const [show, setShow] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Text style={{ fontWeight: "600", color: colors.ink }}>{label}</Text>
      ) : null}
      <View>
        <TextInput
          placeholderTextColor="#949c98"
          autoCapitalize="none"
          autoCorrect={false}
          {...rest}
          secureTextEntry={!show}
          style={[s.input, { paddingRight: 48 }]}
        />
        <Pressable
          onPress={() => setShow(!show)}
          accessibilityLabel={show ? "Ocultar senha" : "Mostrar senha"}
          style={s.eye}
        >
          <Ionicons
            name={show ? "eye-outline" : "eye-off-outline"}
            size={20}
            color={colors.muted}
          />
        </Pressable>
      </View>
    </View>
  );
}

export function Tag({
  text,
  tone,
}: {
  text: string;
  tone?: "Paid" | "Pending" | "Cancelled" | "brand";
}) {
  const map = {
    Paid: [colors.paidBg, colors.paidFg],
    Pending: [colors.pendingBg, colors.pendingFg],
    Cancelled: [colors.cancelledBg, colors.cancelledFg],
    brand: [colors.brandSoft, colors.brandDark],
  } as const;
  const [bg, fg] = tone ? map[tone] : [colors.neutralBg, colors.neutralFg];
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: radius.pill,
        paddingHorizontal: 9,
        paddingVertical: 3,
        alignSelf: "flex-start",
      }}
    >
      <Text style={{ color: fg, fontSize: 12, fontWeight: "700" }}>{text}</Text>
    </View>
  );
}

export function Chips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8 }}
      keyboardShouldPersistTaps="handled"
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            style={[
              s.chip,
              on && {
                backgroundColor: colors.brand,
                borderColor: colors.brand,
              },
            ]}
          >
            <Text
              style={{
                color: on ? "#fff" : colors.ink,
                fontWeight: "600",
                fontSize: 14,
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Select<T extends string | number>({
  value,
  options,
  onChange,
  placeholder = "Escolher…",
  title,
  disabled,
}: {
  value: T | "";
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  placeholder?: string;
  title?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        style={[s.input, s.select, disabled && { opacity: 0.5 }]}
      >
        <Text
          style={{
            color: current ? colors.ink : "#949c98",
            fontSize: 15,
            flexShrink: 1,
          }}
          numberOfLines={1}
        >
          {current?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      {open && (
        <Sheet title={title ?? "Selecionar"} onClose={() => setOpen(false)}>
          {options.map((o) => (
            <Row
              key={String(o.value)}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              <Text
                style={{
                  flex: 1,
                  fontSize: 16,
                  color: colors.ink,
                  fontWeight: o.value === value ? "700" : "400",
                }}
              >
                {o.label}
              </Text>
              {o.value === value && (
                <Ionicons name="checkmark" size={20} color={colors.brand} />
              )}
            </Row>
          ))}
          {options.length === 0 && <Empty text="Sem opções." />}
        </Sheet>
      )}
    </>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <RNModal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={s.backdrop} onPress={onClose} />
        <SafeAreaView edges={["bottom"]} style={s.sheet}>
          <Between style={{ marginBottom: space.md }}>
            <H2>{title}</H2>
            <Btn
              variant="ghost"
              small
              icon="close"
              onPress={onClose}
              label="Fechar"
            />
          </Between>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: space.md, paddingBottom: space.lg }}
          >
            {children}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

export function Pager({
  page,
  pageSize,
  total,
  label,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  label: string;
  onPage: (p: number) => void;
}) {
  return (
    <Between style={{ paddingTop: space.sm }}>
      <Btn
        variant="ghost"
        small
        icon="chevron-back"
        disabled={page <= 1}
        onPress={() => onPage(page - 1)}
        label="Página anterior"
      />
      <Muted>
        Página {page} · {total} {label}
      </Muted>
      <Btn
        variant="ghost"
        small
        icon="chevron-forward"
        disabled={page * pageSize >= total}
        onPress={() => onPage(page + 1)}
        label="Próxima página"
      />
    </Between>
  );
}

export function confirmAction(
  title: string,
  message: string,
  onYes: () => void,
  confirmText = "Confirmar",
) {
  if (Platform.OS === "web") {
    if (
      typeof window !== "undefined" &&
      window.confirm(`${title}\n\n${message}`)
    )
      onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: "Manter", style: "cancel" },
    { text: confirmText, style: "destructive", onPress: onYes },
  ]);
}

export function BrandMark({
  size = 34,
  inverted,
}: {
  size?: number;
  inverted?: boolean;
}) {
  const fg = inverted ? colors.brandDark : "#fff";
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        padding: size * 0.24,
        flexDirection: "row",
        alignItems: "flex-end",
        gap: size * 0.09,
        backgroundColor: inverted ? "#f0eee4" : colors.brand,
      }}
    >
      <View
        style={{
          flex: 1,
          height: "45%",
          backgroundColor: fg,
          opacity: 0.7,
          borderRadius: 2,
        }}
      />
      <View
        style={{
          flex: 1,
          height: "100%",
          backgroundColor: fg,
          borderRadius: 2,
        }}
      />
      <View
        style={{
          flex: 1,
          height: "72%",
          backgroundColor: fg,
          opacity: 0.85,
          borderRadius: 2,
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#dcdcd4",
  },
  h1: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -1,
    color: colors.ink,
    lineHeight: 34,
  },
  h2: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: colors.ink,
  },
  h3: { fontSize: 16, fontWeight: "700", color: colors.ink },
  err: {
    padding: 10,
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerLine,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.sm,
  },
  select: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  eye: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: "#fff",
  },
  backdrop: { flex: 1, backgroundColor: "rgba(16,31,27,.5)" },
  sheet: {
    maxHeight: "88%",
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: space.lg,
  },
});
