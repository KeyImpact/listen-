import { useEffect } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MiniPlayer } from '@/components/mini-player';
import { useFarben } from '@/lib/farben-kontext';
import { usePlayer } from '@/lib/player-kontext';
import { sollBeimStartSpringen } from '@/lib/start-sprung';

// Höhe der unteren Reiter-Leiste ohne Geräte-Leiste. Der Mini-Player sitzt genau darüber.
const TAB_HOEHE = 56;

// Das Startbild: Logo und Name. Hintergrund und Logo-Größe sind wie beim Splash (app.json),
// damit das Logo an derselben Stelle steht und nichts springt, wenn der Splash verschwindet.
function StartBild() {
  return (
    <View style={styles.start}>
      <Image source={require('../../../assets/images/android-icon-foreground.png')} style={styles.logo} />
      <Text style={styles.name}>Lithen!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  start: {
    flex: 1,
    backgroundColor: '#141420',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 220,
    height: 220,
  },
  // Der Name steht unter dem Logo. Er liegt absolut, damit das Logo nicht nach oben rutscht.
  name: {
    position: 'absolute',
    top: '50%',
    marginTop: 124,
    color: '#FF7A45',
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: 1,
  },
});

// Die zwei Reiter unten: Bibliothek und Einstellungen. Darüber schwebt der Mini-Player.
export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const f = useFarben();
  const router = useRouter();
  const { startFertig, buch: laufendesBuch } = usePlayer();
  const leisteGesamt = TAB_HOEHE + insets.bottom;

  // Beim App-Start: Ist das zuletzt gehörte Buch geladen, geht es direkt in den Player.
  // Diese Stelle läuft immer, auch wenn die Reiter noch gar nicht gezeigt werden.
  useEffect(() => {
    if (!laufendesBuch || !sollBeimStartSpringen()) return;
    // ohneAnimation: Der Player steht sofort da, ohne Einblenden von unten.
    router.push({ pathname: '/player', params: { ohneAnimation: '1' } });
  }, [laufendesBuch, router]);

  // Solange der Start läuft oder der Sprung zum Player ansteht, zeigen wir nur das Startbild.
  // So sieht man weder Kopfzeile noch Reiter noch Mini-Player der Bibliothek.
  if (sollBeimStartSpringen() && (!startFertig || !!laufendesBuch)) {
    return <StartBild />;
  }

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: f.flaeche },
          headerTintColor: f.text,
          tabBarStyle: {
            backgroundColor: f.flaeche,
            borderTopColor: f.spur,
            height: leisteGesamt,
          },
          tabBarActiveTintColor: f.akzent,
          tabBarInactiveTintColor: f.textDezent,
          tabBarIcon: () => null, // Nur Text, keine Symbole (die kommen bei Bedarf später).
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Bibliothek' }} />
        <Tabs.Screen name="einstellungen" options={{ title: 'Einstellungen' }} />
      </Tabs>
      <MiniPlayer unten={leisteGesamt} />
    </View>
  );
}
