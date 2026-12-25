import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAuth } from "../../context/AuthContext";
import { planets } from "../../data/planets";
import {
  createCreatorMission,
  CreatorMission,
  deleteCreatorMission,
  getCreatorMissions,
  updateCreatorMission,
} from "../../services/creatorMissionService";

export default function CreatorStudio() {
  const router = useRouter();
  const { user, role, isRoleLoading } = useAuth();
  const [items, setItems] = useState<CreatorMission[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [planetName, setPlanetName] = useState(planets[0]?.name ?? "Moon");
  const [isPublished, setIsPublished] = useState(true);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (role !== "creator") return;
    try {
      setItems(await getCreatorMissions());
    } catch (error) {
      console.warn("Could not load creator missions", error);
      Alert.alert(
        "Creator studio unavailable",
        "Apply the FocusOrbit Supabase migration and try again.",
      );
    }
  }, [role]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setPlanetName(planets[0]?.name ?? "Moon");
    setIsPublished(true);
  };

  const edit = (item: CreatorMission) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setPlanetName(item.planetName);
    setIsPublished(item.isPublished);
  };

  const save = async () => {
    if (!user?.id || !title.trim() || !description.trim()) {
      Alert.alert(
        "Complete the mission",
        "Add a title and a short study instruction.",
      );
      return;
    }
    setBusy(true);
    try {
      const draft = { title, description, planetName, isPublished };
      if (editingId) await updateCreatorMission(editingId, draft);
      else await createCreatorMission(user.id, draft);
      resetForm();
      await refresh();
    } catch (error) {
      console.warn("Could not save creator mission", error);
      Alert.alert(
        "Could not save mission",
        "Check your connection and creator role, then try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = (item: CreatorMission) =>
    Alert.alert("Delete this mission?", item.title, [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void deleteCreatorMission(item.id)
            .then(refresh)
            .catch((error: unknown) => {
              console.warn("Could not delete creator mission", error);
              Alert.alert("Could not delete mission", "Please try again.");
            });
        },
      },
    ]);

  if (isRoleLoading)
    return (
      <View style={s.center}>
        <ActivityIndicator color="#83D3D0" />
      </View>
    );
  if (role !== "creator")
    return (
      <View style={s.center}>
        <Text style={s.title}>Creator access only</Text>
        <Text style={s.copy}>This account does not have the creator role.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={s.link}>Return to Focus Orbit</Text>
        </Pressable>
      </View>
    );

  return (
    <ScrollView
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={s.eyebrow}>FOCUSORBIT CONTENT DESK</Text>
      <Text style={s.title}>Creator studio</Text>
      <Text style={s.copy}>
        Publish guided study prompts for learners. Creator access is checked
        against the Supabase profile and protected by database policies.
      </Text>
      <View style={s.card}>
        <Text style={s.label}>
          {editingId ? "EDIT MISSION" : "NEW STUDY MISSION"}
        </Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Mission title"
          placeholderTextColor="#7F8BB5"
          style={s.input}
          maxLength={80}
        />
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="What should the learner focus on?"
          placeholderTextColor="#7F8BB5"
          style={[s.input, s.multiline]}
          multiline
          maxLength={240}
        />
        <Text style={s.label}>DESTINATION PLANET</Text>
        <View style={s.planetRow}>
          {planets.map((planet) => (
            <Pressable
              key={planet.id}
              onPress={() => setPlanetName(planet.name)}
              style={[
                s.planetChip,
                planetName === planet.name && s.planetChipActive,
              ]}
            >
              <Text
                style={[
                  s.planetText,
                  planetName === planet.name && s.planetTextActive,
                ]}
              >
                {planet.name}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => setIsPublished((value) => !value)}
          style={s.publishToggle}
        >
          <View style={[s.checkbox, isPublished && s.checkboxOn]} />
          <Text style={s.copy}>
            {isPublished ? "Published for learners" : "Saved as a draft"}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            void save();
          }}
          disabled={busy}
          style={s.primary}
        >
          <Text style={s.primaryText}>
            {busy ? "Saving…" : editingId ? "Save changes" : "Create mission"}
          </Text>
        </Pressable>
        {editingId && (
          <Pressable onPress={resetForm}>
            <Text style={s.link}>Cancel editing</Text>
          </Pressable>
        )}
      </View>
      <Text style={s.label}>YOUR MISSIONS · {items.length}</Text>
      {items.map((item) => (
        <View key={item.id} style={s.item}>
          <View style={s.itemTop}>
            <Text style={s.itemTitle}>{item.title}</Text>
            <Text style={s.badge}>{item.isPublished ? "LIVE" : "DRAFT"}</Text>
          </View>
          <Text style={s.copy}>
            {item.planetName} · {item.description}
          </Text>
          <View style={s.actions}>
            <Pressable onPress={() => edit(item)}>
              <Text style={s.link}>Edit</Text>
            </Pressable>
            <Pressable onPress={() => remove(item)}>
              <Text style={s.delete}>Delete</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#091326", padding: 22, paddingBottom: 42, gap: 14 },
  center: {
    flex: 1,
    backgroundColor: "#091326",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 12,
  },
  eyebrow: {
    color: "#78CFD0",
    letterSpacing: 1.7,
    fontSize: 10,
    fontWeight: "800",
  },
  title: { color: "#F3F5FA", fontSize: 28, fontWeight: "800" },
  copy: { color: "#AAB9CC", lineHeight: 21 },
  card: {
    padding: 17,
    borderRadius: 20,
    backgroundColor: "#111F35",
    borderWidth: 1,
    borderColor: "#263A54",
    gap: 12,
  },
  label: {
    color: "#7BCFD0",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  input: {
    backgroundColor: "#0B172A",
    color: "#F4F6FB",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#293D57",
    padding: 13,
  },
  multiline: { minHeight: 82, textAlignVertical: "top" },
  planetRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  planetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#34465B",
  },
  planetChipActive: { backgroundColor: "#83D3D0", borderColor: "#83D3D0" },
  planetText: { color: "#B7C4D2", fontWeight: "700" },
  planetTextActive: { color: "#0B1724" },
  publishToggle: { flexDirection: "row", alignItems: "center", gap: 9 },
  checkbox: {
    width: 17,
    height: 17,
    borderWidth: 1,
    borderColor: "#6B8096",
    borderRadius: 5,
  },
  checkboxOn: { backgroundColor: "#83D3D0", borderColor: "#83D3D0" },
  primary: {
    minHeight: 48,
    backgroundColor: "#83D3D0",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#0B1724", fontWeight: "800" },
  link: { color: "#79D7D2", fontWeight: "700", paddingVertical: 7 },
  item: {
    padding: 16,
    borderRadius: 17,
    backgroundColor: "#101E33",
    borderWidth: 1,
    borderColor: "#283C56",
    gap: 8,
  },
  itemTop: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  itemTitle: { flex: 1, color: "#F3F5FA", fontSize: 16, fontWeight: "800" },
  badge: { color: "#7BCFD0", fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  actions: { flexDirection: "row", gap: 18 },
  delete: { color: "#F28D91", fontWeight: "700", paddingVertical: 7 },
});
