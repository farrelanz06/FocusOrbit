import * as Device from "expo-device";
import * as DocumentPicker from "expo-document-picker";
import * as Location from "expo-location";
import {
  Alert,
  Button,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { useRouter } from "expo-router";
import { useState } from "react";

import PlanetInfoCard from "../../components/PlanetInfoCard";
import { useAuth } from "../../context/AuthContext";
import { planets } from "../../data/planets";
import { styles } from "../../styles/styles";
import { Planet } from "../../types/planet";

export default function Index() {
  const router = useRouter();
  const { user, signOut } = useAuth();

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
  } | null>(null);
  const [deviceBusy, setDeviceBusy] = useState(false);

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
        type: "*/*",
        copyToCacheDirectory: true,
      });
      if (!result.canceled) {
        const asset = result.assets[0];
        setStudyFile({
          name: asset.name,
          size: asset.size ?? null,
          mimeType: asset.mimeType ?? null,
        });
      }
    } catch {
      Alert.alert(
        "File unavailable",
        "Could not open that file. Please try again.",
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
      },
    });
  };

  return (
    <ScrollView style={{ backgroundColor: "#0B1026" }}>
      <View style={styles.container}>
        <Text style={styles.title}>🚀 Focus Orbit</Text>

        <Text style={styles.subtitle}>
          Turn your study session into a space journey.
        </Text>
        <Text style={styles.selectedText}>
          Flight computer: {Device.manufacturer ?? "Device"}{" "}
          {Device.modelName ?? "model unavailable"}
        </Text>

        <View style={styles.prepCard}>
          <Text style={styles.sectionTitle}>Session setup</Text>
          <Text style={styles.selectionHint}>
            Add a study spot or reference file if useful. Both are optional.
          </Text>
          <View style={styles.button}>
            <Button
              title={
                deviceBusy
                  ? "PLEASE WAIT…"
                  : coordinates
                    ? "UPDATE STUDY LOCATION"
                    : "TAG STUDY LOCATION (OPTIONAL)"
              }
              disabled={deviceBusy}
              onPress={markStudyLocation}
            />
          </View>
          {coordinates && (
            <Text style={styles.selectedText}>Study spot: {coordinates}</Text>
          )}
          <View style={styles.button}>
            <Button
              title={
                deviceBusy
                  ? "PLEASE WAIT…"
                  : studyFile
                    ? "CHANGE STUDY MATERIAL"
                    : "CHOOSE STUDY MATERIAL (OPTIONAL)"
              }
              disabled={deviceBusy}
              onPress={chooseStudyFile}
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

        <Text style={styles.selectedText}>
          Welcome, {user?.user_metadata?.callsign ?? user?.email} 🧑‍🚀
        </Text>

        <Text style={styles.sectionTitle}>Choose a focus duration</Text>

        {planets.map((planet) => (
          <Pressable
            key={planet.id}
            onPress={() => selectPlanet(planet)}
            style={[
              styles.planetCard,
              selectedPlanet?.id === planet.id && styles.selectedCard,
            ]}
          >
            <Text style={styles.planetName}>
              {planet.icon} {planet.name}
            </Text>

            <Text style={styles.duration}>
              Focus: {planet.duration} minutes
            </Text>

            <Text style={styles.description}>{planet.description}</Text>
          </Pressable>
        ))}

        {selectedPlanet && <PlanetInfoCard apiId={selectedPlanet.apiId} />}

        <Text style={styles.sectionTitle}>What will you work on?</Text>

        <TextInput
          style={styles.input}
          placeholder="Example: Study React Native"
          placeholderTextColor="#8290B1"
          value={task}
          onChangeText={setTask}
        />

        <Text style={styles.selectedText}>{tip}</Text>

        <View style={styles.button}>
          <Button title="START FOCUS 🚀" onPress={startFocus} />
        </View>

        <View style={styles.button}>
          <Button
            title="NOTIFICATION TESTS 🔔"
            onPress={() => router.push("/push")}
          />
        </View>

        <View style={styles.button}>
          <Button title="SIGN OUT 🔒" color="#D64545" onPress={signOut} />
        </View>

        <Text style={styles.footerText}>
          Your journey begins with one focused session.
        </Text>
      </View>
    </ScrollView>
  );
}
