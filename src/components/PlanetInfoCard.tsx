// MEMBER 3 — Kartu data planet dari API (useState + useEffect + .then)
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { getPlanetInfo } from "../services/planetService";
import { PlanetInfo } from "../types/planetInfo";
import ErrorMessage from "./ErrorMessage";
import Loading from "./Loading";

interface Props {
  apiId: string;
}

export default function PlanetInfoCard({ apiId }: Props) {
  const [reloadKey, setReloadKey] = useState(0);
  const [loadState, setLoadState] = useState<{
    apiId: string;
    reloadKey: number;
    info: PlanetInfo | null;
    errorMessage: string | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    getPlanetInfo(apiId)
      .then((result) => {
        if (!cancelled) {
          setLoadState({
            apiId,
            reloadKey,
            info: result.data,
            errorMessage: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadState({
            apiId,
            reloadKey,
            info: null,
            errorMessage:
              error instanceof Error
                ? error.message
                : "Could not load planet data.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiId, reloadKey]);

  const hasCurrentResult =
    loadState?.apiId === apiId && loadState.reloadKey === reloadKey;
  if (!hasCurrentResult) return <Loading />;

  if (loadState.errorMessage !== null) {
    return (
      <ErrorMessage
        message={loadState.errorMessage}
        onRetry={() => setReloadKey((current) => current + 1)}
      />
    );
  }

  const info = loadState.info;
  if (info === null) return null;

  const tempText =
    info.avgTempKelvin > 0
      ? `${Math.round(info.avgTempKelvin - 273.15)} °C`
      : "No data";

  return (
    <View style={s.card}>
      <Text style={s.title}>Mission data: {info.englishName}</Text>
      <Text style={s.row}>Gravity: {info.gravity} m/s²</Text>
      <Text style={s.row}>Radius: {info.meanRadius} km</Text>
      <Text style={s.row}>Orbit period: {info.orbitDays} days</Text>
      <Text style={s.row}>Avg temperature: {tempText}</Text>
      <Text style={s.row}>Known moons: {info.moonCount}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: "#171E3D",
    borderRadius: 14,
    padding: 14,
    marginBottom: 15,
  },
  title: { color: "#38BDF8", fontWeight: "bold", marginBottom: 6 },
  row: { color: "#C8CEE3", fontSize: 13, marginTop: 2 },
});
