import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, ViewStyle } from "react-native";

type SymbolNames = {
  ios: SFSymbol;
  android: AndroidSymbol;
  web: AndroidSymbol;
};

type Props = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  style?: ViewStyle;
  symbol?: SymbolNames;
};

export default function ActionButton({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  style,
  symbol,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.base,
        variant === "primary" && s.primary,
        variant === "secondary" && s.secondary,
        variant === "danger" && s.danger,
        disabled && s.disabled,
        pressed && !disabled && s.pressed,
        symbol && s.withSymbol,
        style,
      ]}
    >
      {symbol && (
        <SymbolView
          name={symbol}
          tintColor={variant === "primary" ? "#0B1026" : "#9EE0DC"}
          size={18}
          style={s.symbol}
        />
      )}
      <Text style={[s.label, variant === "secondary" && s.secondaryLabel]}>
        {title}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  primary: { backgroundColor: "#78DCE8", borderColor: "#78DCE8" },
  secondary: { backgroundColor: "#182442", borderColor: "#344365" },
  danger: { backgroundColor: "#8E384A", borderColor: "#B34D5F" },
  label: {
    color: "#0B1026",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.4,
    textAlign: "center",
  },
  secondaryLabel: { color: "#E6ECFF" },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  withSymbol: { flexDirection: "row", gap: 10 },
  symbol: { width: 20, height: 20 },
});
