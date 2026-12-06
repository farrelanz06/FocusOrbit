import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
    backgroundColor: "#0B1026",
  },

  centerContainer: {
    flex: 1,
    padding: 20,
    backgroundColor: "#0B1026",
    justifyContent: "center",
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "white",
    textAlign: "center",
    marginTop: 18,
  },

  subtitle: {
    fontSize: 15,
    color: "#AAB5D1",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 18,
    lineHeight: 22,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
    marginBottom: 10,
    marginTop: 20,
  },

  planetCard: {
    padding: 15,
    marginBottom: 10,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#263254",
    backgroundColor: "#141C36",
  },

  selectedCard: {
    backgroundColor: "#1D2B50",
    borderColor: "#70D6E2",
  },

  planetName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
  },

  duration: {
    fontSize: 15,
    color: "#9EA9D1",
    marginTop: 5,
  },

  description: {
    fontSize: 13,
    color: "#C8CEE3",
    marginTop: 5,
  },

  input: {
    backgroundColor: "#141C36",
    borderColor: "#303D62",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginTop: 4,
    marginBottom: 12,
    color: "white",
  },

  selectedText: {
    color: "#C4CDE8",
    fontSize: 14,
    marginTop: 8,
    marginBottom: 10,
    lineHeight: 21,
  },

  button: {
    marginTop: 8,
    overflow: "hidden",
    borderRadius: 11,
  },

  footerText: {
    color: "#7F8BB5",
    textAlign: "center",
    marginTop: 20,
    fontSize: 12,
  },

  // --- Modul 2 ---
  planetEmoji: {
    fontSize: 80,
    textAlign: "center",
  },

  timerText: {
    fontSize: 58,
    fontWeight: "bold",
    color: "white",
    textAlign: "center",
    marginBottom: 16,
    fontVariant: ["tabular-nums"],
    letterSpacing: 2,
  },

  resultTask: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#D8DEFF",
    textAlign: "center",
    marginBottom: 25,
  },
  prepCard: {
    marginTop: 14,
    marginBottom: 8,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#263254",
    backgroundColor: "#121A32",
  },
  brandEyebrow: {
    color: "#78DCE8",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
    textAlign: "center",
    marginTop: 8,
  },
  deviceText: {
    color: "#7F8BB5",
    fontSize: 12,
    textAlign: "center",
    marginBottom: 18,
  },
  selectionHint: {
    color: "#8F9BBC",
    fontSize: 13,
    lineHeight: 19,
    marginTop: -4,
    marginBottom: 7,
  },
});
