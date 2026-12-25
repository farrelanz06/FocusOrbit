import { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";

type Props = {
  planetName: string;
  progress: Animated.Value;
  isRunning: boolean;
  fullScreen?: boolean;
};

const palette: Record<
  string,
  { base: string; highlight: string; detail: string }
> = {
  Moon: { base: "#AAB8C8", highlight: "#E2E7E9", detail: "#7C8A9C" },
  Mars: { base: "#C7765C", highlight: "#F0AD7F", detail: "#8E4B47" },
  Jupiter: { base: "#D4A871", highlight: "#F5D8A9", detail: "#AA7059" },
};

export function CelestialBody({
  name,
  earth = false,
  size,
}: {
  name: string;
  earth?: boolean;
  size: number;
}) {
  const [rotation] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: earth ? 22000 : 18000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [earth, rotation]);
  const colors = palette[name] ?? palette.Moon;
  const rotate = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
  return (
    <View
      style={[
        s.bodyGlow,
        { width: size + 18, height: size + 18, borderRadius: (size + 18) / 2 },
      ]}
    >
      <View
        style={[
          s.bodyShadow,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        <Animated.View
          style={[
            s.bodySurface,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: earth ? "#3B91A2" : colors.base,
              transform: [{ rotate }],
            },
          ]}
        >
          <View
            style={[
              s.surfaceShine,
              { backgroundColor: earth ? "#80D2D1" : colors.highlight },
            ]}
          />
          {earth ? (
            <>
              <View
                style={[
                  s.land,
                  {
                    left: size * 0.28,
                    top: size * 0.27,
                    width: size * 0.29,
                    height: size * 0.2,
                  },
                ]}
              />
              <View
                style={[
                  s.land,
                  {
                    left: size * 0.52,
                    top: size * 0.51,
                    width: size * 0.21,
                    height: size * 0.27,
                  },
                ]}
              />
            </>
          ) : (
            <>
              <View
                style={[
                  s.crater,
                  {
                    left: size * 0.57,
                    top: size * 0.3,
                    width: size * 0.15,
                    height: size * 0.11,
                    backgroundColor: colors.detail,
                  },
                ]}
              />
              <View
                style={[
                  s.crater,
                  {
                    left: size * 0.27,
                    top: size * 0.61,
                    width: size * 0.2,
                    height: size * 0.12,
                    backgroundColor: colors.detail,
                  },
                ]}
              />
              <View
                style={[
                  s.crater,
                  {
                    left: size * 0.65,
                    top: size * 0.67,
                    width: size * 0.09,
                    height: size * 0.07,
                    backgroundColor: colors.detail,
                  },
                ]}
              />
            </>
          )}
        </Animated.View>
      </View>
      <View
        style={[
          s.orbitRing,
          {
            width: size + 19,
            height: size * 0.45,
            borderRadius: size,
            transform: [{ rotate: "-28deg" }],
          },
        ]}
      />
    </View>
  );
}

export default function OrbitJourney({
  planetName,
  progress,
  isRunning,
  fullScreen = false,
}: Props) {
  const { width, height } = useWindowDimensions();
  const [entry] = useState(() => new Animated.Value(0));
  const [streaks] = useState(() =>
    Array.from({ length: 56 }, (_, index) => ({
      angle: (index * 137.5) % 360,
      startRadius: (index % 7) * 0.055,
      length: 26 + (index % 8) * 9,
      travel: new Animated.Value(0),
    })),
  );
  const isLandscape = width > height;

  useEffect(() => {
    Animated.timing(entry, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [entry]);

  useEffect(() => {
    if (!isRunning) {
      streaks.forEach(({ travel }) => {
        travel.stopAnimation();
        travel.setValue(0);
      });
      return;
    }
    const loops = streaks.map(({ travel }, index) =>
      Animated.loop(
        Animated.timing(travel, {
          toValue: 1,
          duration: 420 + (index % 9) * 92,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [isRunning, streaks]);

  const bodySize = Math.min(108, Math.max(76, Math.min(width, height) * 0.24));
  const planetScale = progress.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [0.48, 0.76, 1.14],
    extrapolate: "clamp",
  });
  const panelScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.06, 1],
  });
  const cockpitOpacity = entry;
  const cockpitLift = entry.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });
  const cockpitScale = entry.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });
  const radius = Math.hypot(width, height) * 0.54;

  return (
    <Animated.View
      style={[
        s.cockpit,
        {
          height: fullScreen ? height : isLandscape ? 210 : 250,
          opacity: cockpitOpacity,
          transform: [{ translateY: cockpitLift }, { scale: cockpitScale }],
        },
        fullScreen && s.fullScreenCockpit,
      ]}
    >
      <View style={s.viewport}>
        <View style={s.spaceGlow} />
        {Array.from({ length: 38 }, (_, index) => (
          <View
            key={`star-${index}`}
            style={[
              s.backgroundStar,
              {
                left: `${(index * 37 + 9) % 100}%`,
                top: `${(index * 53 + 13) % 100}%`,
                opacity: 0.3 + (index % 5) * 0.13,
              },
            ]}
          />
        ))}
        {streaks.map(({ angle, startRadius, length, travel }, index) => {
          const radians = (angle * Math.PI) / 180;
          const translateX = travel.interpolate({
            inputRange: [0, 1],
            outputRange: [
              Math.cos(radians) * radius * startRadius,
              Math.cos(radians) * radius * (startRadius + 0.84),
            ],
          });
          const translateY = travel.interpolate({
            inputRange: [0, 1],
            outputRange: [
              Math.sin(radians) * radius * startRadius,
              Math.sin(radians) * radius * (startRadius + 0.84),
            ],
          });
          return (
            <Animated.View
              key={`streak-${index}`}
              style={[
                s.speedStreak,
                {
                  height: length,
                  marginTop: -length / 2,
                  opacity: travel.interpolate({
                    inputRange: [0, 0.12, 0.78, 1],
                    outputRange: [0.18, 0.88, 0.72, 0],
                  }),
                  transform: [
                    { translateX },
                    { translateY },
                    { rotate: `${angle + 90}deg` },
                    {
                      scaleY: travel.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.25, 1.7],
                      }),
                    },
                  ],
                },
              ]}
            />
          );
        })}

        <Animated.View
          style={[
            s.destination,
            {
              transform: [
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [10, -4],
                  }),
                },
                { scale: planetScale },
              ],
            },
          ]}
        >
          <CelestialBody name={planetName} size={bodySize} />
        </Animated.View>
        <View style={s.reticle}>
          <View style={s.reticleDot} />
        </View>
        <View style={s.hudLabel}>
          <View style={s.hudIndicator} />
          <Animated.Text style={s.hudText}>
            {isRunning ? "WARP TRANSIT" : "FLIGHT PAUSED"}
          </Animated.Text>
        </View>

        <View pointerEvents="none" style={s.windowTop} />
        <View pointerEvents="none" style={s.windowLeft} />
        <View pointerEvents="none" style={s.windowRight} />
        <View pointerEvents="none" style={s.windowBottom} />
      </View>

      {!fullScreen && (
        <View style={s.instrumentPanel}>
          <View style={s.gaugeGroup}>
            <View style={s.gaugeRing}>
              <View style={s.gaugeNeedle} />
            </View>
            <View>
              <View style={s.gaugeCaption} />
              <View style={s.gaugeValue} />
            </View>
          </View>
          <View style={s.panelCenter}>
            <View style={s.panelLight} />
            <View style={s.panelTrack}>
              <Animated.View
                style={[
                  s.panelProgress,
                  { transform: [{ scaleX: panelScale }] },
                ]}
              />
            </View>
            <View style={s.panelCaption} />
          </View>
          <View style={s.gaugeGroup}>
            <View>
              <View style={s.gaugeCaption} />
              <View style={s.gaugeValue} />
            </View>
            <View style={[s.gaugeRing, s.gaugeRingRight]}>
              <View style={s.gaugeNeedle} />
            </View>
          </View>
        </View>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  cockpit: {
    width: "100%",
    alignSelf: "center",
    overflow: "hidden",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#436175",
    backgroundColor: "#06101F",
  },
  fullScreenCockpit: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    borderRadius: 0,
    borderWidth: 0,
  },
  viewport: {
    flex: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#07182B",
  },
  spaceGlow: {
    position: "absolute",
    width: "90%",
    height: "120%",
    borderRadius: 300,
    backgroundColor: "rgba(34,92,132,0.20)",
  },
  backgroundStar: {
    position: "absolute",
    width: 2,
    height: 2,
    borderRadius: 2,
    backgroundColor: "#C9F4FF",
  },
  speedStreak: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 2,
    marginLeft: -1,
    borderRadius: 3,
    backgroundColor: "#B5F5FF",
    shadowColor: "#6BDCF5",
    shadowOpacity: 1,
    shadowRadius: 10,
  },
  destination: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    top: "28%",
  },
  reticle: {
    position: "absolute",
    width: 34,
    height: 34,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(166,241,245,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  reticleDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D5FFFF",
  },
  hudLabel: {
    position: "absolute",
    top: 10,
    left: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  hudIndicator: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#86E2D6",
  },
  hudText: {
    color: "#A6CFD8",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  windowTop: {
    position: "absolute",
    top: -30,
    left: "17%",
    right: "17%",
    height: 54,
    borderBottomWidth: 5,
    borderColor: "#294257",
    borderRadius: 50,
    backgroundColor: "#0A1728",
  },
  windowLeft: {
    position: "absolute",
    left: -30,
    top: 15,
    bottom: -9,
    width: 42,
    borderRightWidth: 5,
    borderColor: "#294257",
    borderRadius: 24,
    backgroundColor: "#0A1728",
    transform: [{ rotate: "8deg" }],
  },
  windowRight: {
    position: "absolute",
    right: -30,
    top: 15,
    bottom: -9,
    width: 42,
    borderLeftWidth: 5,
    borderColor: "#294257",
    borderRadius: 24,
    backgroundColor: "#0A1728",
    transform: [{ rotate: "-8deg" }],
  },
  windowBottom: {
    position: "absolute",
    bottom: -23,
    left: "8%",
    right: "8%",
    height: 42,
    borderTopWidth: 4,
    borderColor: "#294257",
    borderRadius: 45,
    backgroundColor: "#091423",
  },
  instrumentPanel: {
    height: 58,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#101D2C",
    borderTopWidth: 1,
    borderTopColor: "#32485B",
  },
  gaugeGroup: { flexDirection: "row", alignItems: "center", gap: 6 },
  gaugeRing: {
    width: 26,
    height: 26,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#4C7680",
    alignItems: "center",
    justifyContent: "center",
  },
  gaugeRingRight: { borderColor: "#7D6950" },
  gaugeNeedle: {
    width: 2,
    height: 8,
    borderRadius: 1,
    backgroundColor: "#A3E5DE",
    transform: [{ rotate: "30deg" }, { translateY: -3 }],
  },
  gaugeCaption: {
    width: 29,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#536579",
    marginBottom: 4,
  },
  gaugeValue: {
    width: 19,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#7FBCC1",
  },
  panelCenter: { width: "34%", alignItems: "center", gap: 5 },
  panelLight: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: "#74E2D5",
    shadowColor: "#74E2D5",
    shadowOpacity: 0.8,
    shadowRadius: 5,
  },
  panelTrack: {
    width: "100%",
    height: 3,
    borderRadius: 2,
    overflow: "hidden",
    backgroundColor: "#263748",
  },
  panelProgress: { height: 3, backgroundColor: "#76DAD5" },
  panelCaption: {
    width: 26,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#536579",
  },
  bodyGlow: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(74,157,174,0.12)",
    borderWidth: 1,
    borderColor: "rgba(111,204,210,0.18)",
  },
  bodyShadow: {
    overflow: "hidden",
    backgroundColor: "#26374B",
    shadowColor: "#77D2D6",
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 5,
  },
  bodySurface: {
    position: "relative",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(229,245,255,0.32)",
  },
  surfaceShine: {
    position: "absolute",
    left: "14%",
    top: "10%",
    width: "35%",
    height: "22%",
    opacity: 0.32,
    borderRadius: 40,
    transform: [{ rotate: "-35deg" }],
  },
  land: {
    position: "absolute",
    backgroundColor: "#72B886",
    opacity: 0.9,
    borderRadius: 15,
    transform: [{ rotate: "-28deg" }],
  },
  crater: { position: "absolute", borderRadius: 99, opacity: 0.34 },
  orbitRing: {
    position: "absolute",
    borderWidth: 1.5,
    borderColor: "rgba(138,218,221,0.72)",
  },
  route: { position: "relative", marginHorizontal: -2 },
  routeStar: {
    position: "absolute",
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: "#8BDFDF",
    shadowColor: "#8BDFDF",
    shadowOpacity: 0.7,
    shadowRadius: 4,
  },
  rocket: {
    position: "absolute",
    left: 0,
    top: 0,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  rocketBody: {
    position: "absolute",
    width: 13,
    height: 25,
    borderRadius: 9,
    backgroundColor: "#EDF6F4",
    borderWidth: 1,
    borderColor: "#9DC8D0",
    transform: [{ rotate: "45deg" }],
  },
  rocketNose: {
    position: "absolute",
    width: 0,
    height: 0,
    right: 3,
    top: 3,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#F28C72",
    transform: [{ rotate: "45deg" }],
  },
  rocketFinTop: {
    position: "absolute",
    width: 7,
    height: 8,
    left: 6,
    top: 10,
    borderRadius: 2,
    backgroundColor: "#64BAC1",
    transform: [{ rotate: "38deg" }],
  },
  rocketFinBottom: {
    position: "absolute",
    width: 7,
    height: 8,
    right: 5,
    bottom: 7,
    borderRadius: 2,
    backgroundColor: "#64BAC1",
    transform: [{ rotate: "38deg" }],
  },
  rocketGlass: {
    position: "absolute",
    right: 8,
    top: 10,
    width: 5,
    height: 5,
    borderRadius: 3,
    zIndex: 1,
    backgroundColor: "#62B9D3",
    borderWidth: 1,
    borderColor: "#E6FCFF",
  },
  flameOuter: {
    position: "absolute",
    width: 10,
    height: 20,
    left: 1,
    top: 11,
    borderRadius: 8,
    backgroundColor: "#FF9E61",
    transform: [{ rotate: "90deg" }],
    shadowColor: "#FF9E61",
    shadowOpacity: 0.9,
    shadowRadius: 7,
    elevation: 3,
  },
});
