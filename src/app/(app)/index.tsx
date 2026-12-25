import * as Device from "expo-device";
import * as DocumentPicker from "expo-document-picker";
import * as Location from "expo-location";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";

import ActionButton from "../../components/ActionButton";
import { CelestialBody } from "../../components/OrbitJourney";
import PlanetInfoCard from "../../components/PlanetInfoCard";
import { useAuth } from "../../context/AuthContext";
import { findPlanetByName, planets } from "../../data/planets";
import {
  CreatorMission,
  getPublishedCreatorMissions,
} from "../../services/creatorMissionService";
import {
  getStudyHistory,
  persistStudyMaterial,
  StudyHistoryEntry,
} from "../../services/studyHistoryService";
import { styles } from "../../styles/styles";
import { Planet } from "../../types/planet";

export default function Index() {
  const router = useRouter();
  const { user, role, signOut } = useAuth();
  const userId = user?.id;

  const [task, setTask] = useState("");
  const [selectedPlanet, setSelectedPlanet] = useState<Planet | null>(null);
  const tip = selectedPlanet
    ? `Mission tip: ${selectedPlanet.name} = ${selectedPlanet.duration} minutes. Keep your phone away!`
    : "Choose a planet to see your mission tip.";
  const [coordinates, setCoordinates] = useState<string | null>(null);
  const [studyFile, setStudyFile] = useState<{
    name: string;
    size: number | null;
    mimeType: string | null;
    uri: string;
  } | null>(null);
  const [deviceBusy, setDeviceBusy] = useState(false);
  const [history, setHistory] = useState<StudyHistoryEntry[]>([]);
  const [featuredMissions, setFeaturedMissions] = useState<CreatorMission[]>(
    [],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void getPublishedCreatorMissions()
        .then((items) => {
          if (active) setFeaturedMissions(items);
        })
        .catch((error: unknown) =>
          console.warn("Could not load creator missions", error),
        );
      return () => {
        active = false;
      };
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!userId) {
        setHistory([]);
        return () => {
          active = false;
        };
      }
      void getStudyHistory(userId)
        .then((entries) => {
          if (active) setHistory(entries);
        })
        .catch((error: unknown) =>
          console.warn("Could not load study history", error),
        );
      return () => {
        active = false;
      };
    }, [userId]),
  );

  const markStudyLocation = async () => {
    setDeviceBusy(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert(
          "Location unavailable",
          "Allow location access if you want to tag this study session. It is optional.",
        );
        return;
      }
      const point = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoordinates(
        `${point.coords.latitude.toFixed(4)}, ${point.coords.longitude.toFixed(4)}`,
      );
    } catch {
      Alert.alert(
        "Location unavailable",
        "Check that location services are enabled, then try again.",
      );
    } finally {
      setDeviceBusy(false);
    }
  };

  const chooseStudyFile = async () => {
    setDeviceBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ],
        copyToCacheDirectory: true,
      });
      if (!result.canceled) {
        const asset = result.assets[0];
        const extension = asset.name.split(".").pop()?.toLowerCase();
        if (extension !== "pdf" && extension !== "docx") {
          Alert.alert(
            "File type not supported",
            "Choose a PDF or Word (.docx) study file.",
          );
          return;
        }
        const uri = await persistStudyMaterial(
          `draft-${Date.now()}`,
          asset.uri,
          asset.name,
        );
        setStudyFile({
          name: asset.name,
          size: asset.size ?? null,
          mimeType:
            asset.mimeType ??
            (extension === "pdf"
              ? "application/pdf"
              : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
          uri,
        });
      }
    } catch (error) {
      console.warn("Could not import study material", error);
      Alert.alert(
        "File unavailable",
        error instanceof Error
          ? `Could not save this PDF or DOCX to FocusOrbit. ${error.message}`
          : "Could not save this PDF or DOCX to FocusOrbit. Please try again.",
      );
    } finally {
      setDeviceBusy(false);
    }
  };

  const selectPlanet = (planet: Planet) => {
    setSelectedPlanet(planet);
  };

  const startFocus = () => {
    if (task.trim() === "") {
      Alert.alert("Focus Orbit", "Please enter your learning task first.");
      return;
    }

    if (selectedPlanet === null) {
      Alert.alert("Focus Orbit", "Please choose a planet first.");
      return;
    }

    // router.push: Mission ditumpuk di atas Home, bisa kembali dengan back()
    router.push({
      pathname: "/mission",
      params: {
        task: task.trim(),
        planetId: String(selectedPlanet.id),
        studyLocation: coordinates ?? "",
        fileName: studyFile?.name ?? "",
        fileSize: studyFile?.size == null ? "" : String(studyFile.size),
        fileType: studyFile?.mimeType ?? "",
        fileUri: studyFile?.uri ?? "",
      },
    });
  };

  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={s.scrollContent}
      >
        <View style={s.content}>
          <View style={s.hero}>
            <Text style={s.kicker}>YOUR PERSONAL STUDY UNIVERSE</Text>
            <Text style={s.heroTitle}>Make room for focus.</Text>
            <Text style={s.heroCopy}>
              One quiet mission at a time. Your next study session starts here.
            </Text>
            <View style={s.devicePill}>
              <Text style={s.deviceDot}>•</Text>
              <Text style={s.deviceLabel}>
                {Device.manufacturer ?? "Your device"} {Device.modelName ?? ""}{" "}
                · Ready for a session
              </Text>
            </View>
            <View pointerEvents="none" style={s.heroOrb}>
              <View style={s.heroOrbCore} />
            </View>
          </View>

          {role === "creator" && (
            <Pressable
              onPress={() => router.push("./creator")}
              style={{
                marginTop: 14,
                marginBottom: 18,
                padding: 14,
                borderRadius: 15,
                backgroundColor: "#153344",
                borderWidth: 1,
                borderColor: "#477D85",
              }}
            >
              <Text style={{ color: "#9DE2DE", fontWeight: "800" }}>
                Creator Studio
              </Text>
              <Text style={{ color: "#B5C9D5", marginTop: 3 }}>
                Manage guided study missions
              </Text>
            </Pressable>
          )}

          <View style={s.sectionHeader}>
            <View>
              <Text style={s.sectionEyebrow}>BEFORE LIFTOFF</Text>
              <Text style={s.sectionTitle}>Set your study scene</Text>
            </View>
            <Text style={s.optionalTag}>OPTIONAL</Text>
          </View>
          <View style={s.prepCard}>
            <Text style={s.selectionHint}>
              Small details help you remember how and where you studied.
            </Text>
            <View style={styles.button}>
              <ActionButton
                title={
                  deviceBusy
                    ? "Please wait..."
                    : coordinates
                      ? "Update study spot"
                      : "Add a study spot"
                }
                disabled={deviceBusy}
                onPress={markStudyLocation}
                variant="secondary"
                symbol={{
                  ios: "mappin.and.ellipse",
                  android: "location_on",
                  web: "location_on",
                }}
              />
            </View>
            {coordinates && (
              <Text style={styles.selectedText}>Study spot: {coordinates}</Text>
            )}
            <View style={styles.button}>
              <ActionButton
                title={
                  deviceBusy
                    ? "Please wait..."
                    : studyFile
                      ? "Change study material"
                      : "Add study material · PDF / DOCX"
                }
                disabled={deviceBusy}
                onPress={chooseStudyFile}
                variant="secondary"
                symbol={{
                  ios: "doc.text",
                  android: "description",
                  web: "description",
                }}
              />
            </View>
            {studyFile && (
              <Text style={styles.selectedText}>
                Mission cargo: {studyFile.name}
                {studyFile.size != null
                  ? ` · ${(studyFile.size / 1024).toFixed(0)} KB`
                  : ""}
                {studyFile.mimeType ? ` · ${studyFile.mimeType}` : ""}
              </Text>
            )}
          </View>

          <View style={s.sectionHeader}>
            <View>
              <Text style={s.sectionEyebrow}>CHOOSE YOUR ORBIT</Text>
              <Text style={s.sectionTitle}>
                How long would you like to focus?
              </Text>
            </View>
          </View>

          {featuredMissions.length > 0 && (
            <View style={{ gap: 9, marginBottom: 18 }}>
              <Text style={s.sectionEyebrow}>CREATOR PICKS</Text>
              {featuredMissions.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setTask(item.title);
                    const destination = findPlanetByName(item.planetName);
                    if (destination) setSelectedPlanet(destination);
                  }}
                  style={{
                    padding: 14,
                    borderRadius: 15,
                    backgroundColor: "#111F35",
                    borderWidth: 1,
                    borderColor: "#293D57",
                  }}
                >
                  <Text style={{ color: "#F3F5FA", fontWeight: "800" }}>
                    {item.title}
                  </Text>
                  <Text style={{ color: "#AAB9CC", marginTop: 4 }}>
                    {item.description}
                  </Text>
                  <Text
                    style={{ color: "#7BCFD0", marginTop: 6, fontSize: 11 }}
                  >
                    {item.planetName} · Tap to use this prompt
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {planets.map((planet) => (
            <Pressable
              key={planet.id}
              onPress={() => selectPlanet(planet)}
              style={[
                s.planetCard,
                selectedPlanet?.id === planet.id && s.selectedPlanetCard,
              ]}
            >
              <View style={s.planetOrb}>
                <CelestialBody name={planet.name} size={38} />
              </View>
              <View style={s.planetCopy}>
                <Text style={s.planetName}>{planet.name}</Text>
                <Text style={s.description}>{planet.description}</Text>
              </View>
              <View style={s.durationPill}>
                <Text style={s.duration}>
                  {planet.duration}
                  <Text style={s.durationUnit}> min</Text>
                </Text>
              </View>
              {selectedPlanet?.id === planet.id && (
                <Text style={s.selectedMark}>✓</Text>
              )}
            </Pressable>
          ))}

          {selectedPlanet && <PlanetInfoCard apiId={selectedPlanet.apiId} />}

          <View style={s.taskBlock}>
            <View style={s.sectionHeader}>
              <View>
                <Text style={s.sectionEyebrow}>A CLEAR INTENTION</Text>
                <Text style={s.sectionTitle}>What are you working on?</Text>
              </View>
            </View>
            <TextInput
              style={s.taskInput}
              placeholder="e.g. Review chapter three"
              placeholderTextColor="#71829B"
              value={task}
              onChangeText={setTask}
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
              maxLength={100}
            />
            <Text style={s.tip}>{tip}</Text>
          </View>

          <View style={styles.button}>
            <ActionButton
              title="BEGIN MY FOCUS SESSION  →"
              onPress={() => {
                Keyboard.dismiss();
                startFocus();
              }}
            />
          </View>

          <View style={s.secondaryActions}>
            <ActionButton
              title={
                history.length
                  ? `Study history · ${history.length}`
                  : "Study history"
              }
              variant="secondary"
              onPress={() => router.push("./history")}
              symbol={{
                ios: "books.vertical",
                android: "auto_stories",
                web: "auto_stories",
              }}
              style={s.secondaryAction}
            />
            <ActionButton
              title="Study reminders"
              variant="secondary"
              onPress={() => router.push("./push")}
              symbol={{ ios: "clock", android: "schedule", web: "schedule" }}
              style={s.secondaryAction}
            />
          </View>
          <Pressable onPress={signOut} style={s.signOut}>
            <Text style={s.signOutText}>
              Sign out · {user?.user_metadata?.callsign ?? user?.email}
            </Text>
          </Pressable>
          <Text style={s.footerText}>
            A little focus, repeated often, goes a long way.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#091326" },
  scrollContent: { flexGrow: 1, paddingBottom: 24 },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 28,
  },
  hero: {
    minHeight: 220,
    overflow: "hidden",
    borderRadius: 26,
    padding: 22,
    justifyContent: "center",
    backgroundColor: "#12243B",
    borderWidth: 1,
    borderColor: "#243C56",
  },
  kicker: {
    color: "#8CD8D7",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  heroTitle: {
    color: "#F4F6FB",
    fontWeight: "800",
    fontSize: 32,
    maxWidth: 360,
    lineHeight: 37,
    marginTop: 10,
  },
  heroCopy: {
    color: "#B5C1D2",
    maxWidth: 330,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  devicePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(6,15,29,0.48)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 15,
    maxWidth: "100%",
  },
  deviceDot: { color: "#7ED4C8", fontSize: 9, marginRight: 7 },
  deviceLabel: { color: "#B7C6D6", fontSize: 11, flexShrink: 1 },
  heroOrb: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    right: -53,
    top: -45,
    borderWidth: 1,
    borderColor: "rgba(127,208,217,0.32)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroOrbCore: {
    width: 106,
    height: 106,
    borderRadius: 53,
    backgroundColor: "#234A62",
    borderWidth: 1,
    borderColor: "#4B8B9B",
    shadowColor: "#59BDCF",
    shadowOpacity: 0.35,
    shadowRadius: 25,
    elevation: 6,
  },
  sectionHeader: {
    marginTop: 28,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  sectionEyebrow: {
    color: "#72C9D0",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.7,
    marginBottom: 5,
  },
  sectionTitle: {
    color: "#F1F4FA",
    fontSize: 19,
    lineHeight: 24,
    fontWeight: "700",
  },
  optionalTag: {
    color: "#8C9DB4",
    fontSize: 9,
    letterSpacing: 1,
    paddingBottom: 3,
  },
  prepCard: {
    padding: 15,
    borderRadius: 20,
    backgroundColor: "#101D32",
    borderWidth: 1,
    borderColor: "#20334D",
  },
  selectionHint: {
    color: "#9AAAC0",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 6,
  },
  selectedText: {
    color: "#C4CDE8",
    fontSize: 13,
    marginTop: 7,
    lineHeight: 19,
  },
  planetCard: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 82,
    padding: 12,
    marginBottom: 10,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#20334D",
    backgroundColor: "#101D32",
  },
  selectedPlanetCard: { backgroundColor: "#162D42", borderColor: "#73C9CC" },
  planetOrb: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    overflow: "hidden",
  },
  planetCopy: { flex: 1, paddingRight: 8 },
  planetName: { color: "#F0F4FA", fontSize: 16, fontWeight: "700" },
  description: { color: "#A3B2C7", fontSize: 11, lineHeight: 16, marginTop: 3 },
  durationPill: {
    backgroundColor: "#1B2C43",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 13,
  },
  duration: { color: "#9EE0DC", fontSize: 14, fontWeight: "800" },
  durationUnit: { color: "#A3B2C7", fontSize: 10, fontWeight: "500" },
  selectedMark: { color: "#83DED6", marginLeft: 8, fontSize: 16 },
  taskBlock: { marginTop: 3 },
  taskInput: {
    minHeight: 52,
    paddingHorizontal: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#30455F",
    color: "#F4F6FB",
    backgroundColor: "#101D32",
    fontSize: 15,
  },
  tip: { color: "#91A4B9", fontSize: 12, lineHeight: 18, marginTop: 9 },
  button: { marginTop: 18 },
  secondaryActions: {
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
    gap: 10,
    marginTop: 14,
  },
  secondaryAction: {
    width: "100%",
    alignSelf: "center",
    justifyContent: "flex-start",
    paddingHorizontal: 18,
  },
  signOut: { alignSelf: "center", padding: 13 },
  signOutText: { color: "#8392A8", fontSize: 12 },
  footerText: {
    color: "#687A92",
    textAlign: "center",
    marginTop: 2,
    fontSize: 11,
  },
});
