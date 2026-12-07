import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import { useFarben } from '@/lib/farben-kontext';
import { type CoverFarben } from '@/lib/cover-thema';
import {
  UNSCHARF_ZOOM,
  abdunklungFuer,
  farbeAusPalette,
  verlaufFuer,
} from '@/lib/cover-thema-logik';
import { usePlayer } from '@/lib/player-kontext';

// Der Hintergrund hinter dem Player-Inhalt. Je nach Einstellung: unscharfes Cover, Farbverlauf oder nichts (Standard).
// Das unscharfe Cover erscheint sofort. Die Farben aus dem Cover braucht es nur für die Abdunkelung und den Verlauf.
// Der Verlauf blendet darüber ein, sobald die Farben da sind. So wartet nichts auf die Farbberechnung.
export function PlayerHintergrund({ coverUri, farben }: { coverUri: string | null; farben: CoverFarben | null }) {
  const f = useFarben();
  const { hintergrund, abdunkel } = usePlayer();
  // Der Wert wird einmal angelegt und danach nur animiert. Sind die Farben schon bekannt, ist der Verlauf sofort voll sichtbar.
  const [einblend] = useState(() => new Animated.Value(farben ? 1 : 0));
  const farbenDa = farben !== null;

  useEffect(() => {
    if (!farbenDa) {
      einblend.setValue(0);
      return;
    }
    Animated.timing(einblend, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, [farbenDa, einblend]);

  if (hintergrund === 'off') return null;

  // Ohne Cover gilt der App-Akzent für den Verlauf. Ohne Cover gibt es nichts zu laden.
  if (!coverUri) {
    const verlauf = verlaufFuer(farbeAusPalette(null, f.akzent), f.hintergrund);
    return (
      <LinearGradient
        colors={verlauf.farben as [string, string, ...string[]]}
        locations={verlauf.stellen as [number, number, ...number[]]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
    );
  }

  // Die Abdunkelung wird bei hellen Covern nachgezogen, sobald die Farben da sind. Vorher gilt der Grundwert.
  const schwarz = farben ? abdunklungFuer(abdunkel, farben.average) : abdunkel;

  if (hintergrund === 'blur') {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Image
          source={{ uri: coverUri }}
          style={[StyleSheet.absoluteFill, { transform: [{ scale: UNSCHARF_ZOOM }] }]}
          contentFit="cover"
          blurRadius={50}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(0, 0, 0, ${schwarz})` }]} />
      </View>
    );
  }

  // Farbverlauf: vibrant, sonst dominant, sonst muted, sonst App-Akzent.
  // Ist die Farbe noch nicht berechnet (nur beim allerersten Mal), bleibt der dunkle Grund stehen und der Verlauf blendet ein.
  const verlauf = verlaufFuer(farbeAusPalette(farben, f.akzent), f.hintergrund);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: f.hintergrund }]} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: einblend }]}>
        <LinearGradient
          colors={verlauf.farben as [string, string, ...string[]]}
          locations={verlauf.stellen as [number, number, ...number[]]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}
