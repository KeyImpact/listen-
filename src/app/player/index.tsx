import { useRef, useState } from 'react';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { StartStoppKnopf } from '@/components/start-stopp-knopf';
import { useStile, type Palette } from '@/lib/farben-kontext';
import { usePlayer } from '@/lib/player-kontext';
import { formatiereSpulzeit, formatiereZeit, fortschrittAnteil } from '@/lib/player-logik';

// Der Player-Bildschirm: Gesamt-Fortschritt, Thumbnail, darunter Kapitel, Zeitstrahl des Kapitels und die Knöpfe.
// Kopfleiste und Hintergrund kommen aus dem gemeinsamen Rahmen (src/app/player/_layout.tsx).
export default function PlayerScreen() {
  const router = useRouter();
  const styles = useStile(gibStile);
  const {
    buch,
    abschnitt,
    position,
    dauer,
    spielt,
    umschalten,
    spulen,
    springeInAbschnitt,
    springeZu,
    kapitelSprung,
    spulzeiten,
    aussenAktiv,
    aussenSek,
    balkenDicke,
  } = usePlayer();
  const [balkenBreite, setBalkenBreite] = useState(0);
  const [zeigeZeit, setZeigeZeit] = useState(false);
  // Ziehen am Balken: Der Balken folgt dem Finger direkt. Erst beim Loslassen springt das Buch dorthin.
  // Die Werte des laufenden Ziehens (Startpunkt des Fingers, Startstelle, letzte Stelle) liegen in einem Ref.
  const ziehRef = useRef<{ x: number; y: number; start: number; letzter: number; bewegt: boolean } | null>(null);
  // Nur für die Anzeige: die Stelle unter dem Finger (Anteil des Kapitels) während des Ziehens.
  const [ziehAnteil, setZiehAnteil] = useState<number | null>(null);
  const aktuellerAnteil = fortschrittAnteil(Math.max(0, position - abschnitt.start), abschnitt.laenge);
  // Schon beim Drücken springt die Anzeige zur Stelle unter dem Finger. Die Wiedergabe läuft weiter,
  // gesprungen wird erst beim Loslassen. Ein Tipp bleibt ein Tipp: Erst bei deutlicher Bewegung nach links oder rechts übernimmt der Balken das Ziehen.
  const ziehBeginn = (e: GestureResponderEvent) => {
    const punkt = balkenBreite > 0 ? fortschrittAnteil(e.nativeEvent.locationX, balkenBreite) : aktuellerAnteil;
    ziehRef.current = {
      x: e.nativeEvent.pageX,
      y: e.nativeEvent.pageY,
      start: punkt,
      letzter: punkt,
      bewegt: false,
    };
    setZiehAnteil(punkt);
    return false;
  };
  const ziehEntscheidung = (e: GestureResponderEvent) => {
    const z = ziehRef.current;
    if (!z) return false;
    const dx = e.nativeEvent.pageX - z.x;
    const dy = e.nativeEvent.pageY - z.y;
    return Math.abs(dx) > 2 && Math.abs(dx) > Math.abs(dy);
  };
  const ziehBewegung = (e: GestureResponderEvent) => {
    const z = ziehRef.current;
    if (!z || balkenBreite <= 0) return;
    // Die Strecke, die der Finger seit dem Start zurückgelegt hat, wird in Anteile des Kapitels umgerechnet.
    const dx = e.nativeEvent.pageX - z.x;
    const neu = Math.min(1, Math.max(0, z.start + dx / balkenBreite));
    z.letzter = neu;
    z.bewegt = true;
    setZiehAnteil(neu);
  };
  // Wird beim Loslassen und beim Abbrechen aufgerufen. Beim zweiten Aufruf ist das Ref schon leer.
  // Gezogen oder kurz getippt: dann springen wir. Bei senkrechtem Wischen (Scrollen) passiert nichts.
  // Tippen und Ziehen laufen so über einen einzigen Weg, ohne Lücke zwischen Vorschau und Sprung.
  const ziehEnde = (e: GestureResponderEvent) => {
    const z = ziehRef.current;
    ziehRef.current = null;
    setZiehAnteil(null);
    if (!z || abschnitt.laenge <= 0) return;
    const kurzerTipp =
      Math.abs(e.nativeEvent.pageX - z.x) < 10 && Math.abs(e.nativeEvent.pageY - z.y) < 10;
    if (!z.bewegt && !kurzerTipp) return;
    springeInAbschnitt(z.letzter);
  };
  if (!buch) {
    return (
      <View style={styles.behaelter}>
        <Text style={styles.leer}>Noch kein Buch gewählt. Tippe in der Bibliothek auf ein Buch.</Text>
        <Pressable style={styles.textKnopf} onPress={() => router.back()}>
          <Text style={styles.textKnopfText}>Zurück</Text>
        </Pressable>
      </View>
    );
  }

  // Zeit und Balken beziehen sich auf das aktuelle Kapitel, nicht auf das ganze Buch.
  const kapitelPosition = Math.max(0, position - abschnitt.start);
  const anteil = fortschrittAnteil(kapitelPosition, abschnitt.laenge);
  // Beim Ziehen zeigen wir die Stelle unter dem Finger, sonst die aktuelle Position (bei einem Sprung schon das Ziel).
  const anzeigeAnteil = ziehAnteil ?? anteil;

  // Fortschritt des ganzen Buches, in Prozent. Nur zur Anzeige.
  const gesamtProzent = Math.round(fortschrittAnteil(position, dauer) * 100);

  return (
    <View style={styles.behaelter}>
      {/* Ein Tipp auf die Leiste oder die Zahl wechselt zwischen Prozent und Zeit. */}
      <Pressable style={styles.gesamt} onPress={() => setZeigeZeit(!zeigeZeit)}>
        {zeigeZeit ? <Text style={styles.gesamtZeit}>{formatiereZeit(position)}</Text> : null}
        <View style={styles.gesamtSpur}>
          <View style={[styles.gesamtFuellung, { width: `${gesamtProzent}%` }]} />
        </View>
        {zeigeZeit ? (
          <Text style={styles.gesamtZeit}>{formatiereZeit(dauer)}</Text>
        ) : (
          <Text style={styles.gesamtText}>{gesamtProzent} %</Text>
        )}
      </Pressable>

      <View style={styles.cover}>
        {buch.cover_pfad ? (
          <Image source={{ uri: buch.cover_pfad }} style={styles.bild} contentFit="contain" />
        ) : (
          <View style={styles.platzhalter}>
            <Text style={styles.platzhalterText}>{buch.titel.charAt(0).toUpperCase()}</Text>
          </View>
        )}
      </View>

      {abschnitt.titel ? (
        <View style={styles.kapitelZeile}>
          <Pressable
            style={[styles.kapitelPfeil, !kapitelSprung.zurueck && styles.kapitelPfeilAus]}
            disabled={kapitelSprung.zurueck === null}
            accessibilityLabel="Vorheriges Kapitel"
            hitSlop={8}
            onPress={() => {
              if (kapitelSprung.zurueck !== null) springeZu(kapitelSprung.zurueck);
            }}
          >
            <Text style={styles.kapitelPfeilText}>‹</Text>
          </Pressable>
          <Text style={styles.kapitel} numberOfLines={1}>
            {abschnitt.titel}
          </Text>
          <Pressable
            style={[styles.kapitelPfeil, !kapitelSprung.weiter && styles.kapitelPfeilAus]}
            disabled={kapitelSprung.weiter === null}
            accessibilityLabel="Nächstes Kapitel"
            hitSlop={8}
            onPress={() => {
              if (kapitelSprung.weiter !== null) springeZu(kapitelSprung.weiter);
            }}
          >
            <Text style={styles.kapitelPfeilText}>›</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Zeiten links und rechts neben dem Balken, wie bei der Fortschrittsleiste oben. */}
      <View style={styles.zeitstrahl}>
        <Text style={styles.zeit}>{formatiereZeit(anzeigeAnteil * abschnitt.laenge)}</Text>
        {/* Außen: der Bereich, der auf Ziehen reagiert. Innen: der Tipp-Bereich mit der Position. */}
        <View
          style={styles.balkenBereich}
          onLayout={(e) => setBalkenBreite(e.nativeEvent.layout.width)}
          onStartShouldSetResponderCapture={ziehBeginn}
          onMoveShouldSetResponderCapture={ziehEntscheidung}
          onResponderMove={ziehBewegung}
          onResponderRelease={ziehEnde}
          onResponderTerminate={ziehEnde}
          onTouchEnd={ziehEnde}
          onTouchCancel={ziehEnde}
        >
          <Pressable style={styles.balkenTreffer}>
            {/* Der Behälter hat genau die Höhe der Spur. Der Punkt in der Mitte liegt so auf der Spur. */}
            <View>
              <View style={[styles.spur, { height: balkenDicke, borderRadius: balkenDicke / 2 }]}>
                <View style={[styles.fuellung, { width: `${anzeigeAnteil * 100}%` }]} />
              </View>
              {/* Der Punkt zeigt beim Ziehen, wo man gerade ist. */}
              {ziehAnteil !== null ? (
                <View style={[styles.ziehPunkt, { left: `${ziehAnteil * 100}%` }]} />
              ) : null}
            </View>
          </Pressable>
        </View>
        <Text style={styles.zeit}>{formatiereZeit(abschnitt.laenge)}</Text>
      </View>

      <View style={styles.steuerung}>
        {/* Von außen nach innen: äußerer Knopf links, innen links, Start, innen rechts, äußerer Knopf rechts. */}
        {aussenAktiv ? (
          <Pressable style={styles.sprungKnopf} onPress={() => spulen(-aussenSek.zurueck)}>
            <Text style={styles.sprungText}>−{formatiereSpulzeit(aussenSek.zurueck)}</Text>
          </Pressable>
        ) : null}
        <Pressable style={styles.sprungKnopf} onPress={() => spulen(-spulzeiten.zurueck)}>
          <Text style={styles.sprungText}>−{formatiereSpulzeit(spulzeiten.zurueck)}</Text>
        </Pressable>
        <StartStoppKnopf spielt={spielt} onPress={umschalten} groesse={64} />
        <Pressable style={styles.sprungKnopf} onPress={() => spulen(spulzeiten.vor)}>
          <Text style={styles.sprungText}>+{formatiereSpulzeit(spulzeiten.vor)}</Text>
        </Pressable>
        {aussenAktiv ? (
          <Pressable style={styles.sprungKnopf} onPress={() => spulen(aussenSek.vor)}>
            <Text style={styles.sprungText}>+{formatiereSpulzeit(aussenSek.vor)}</Text>
          </Pressable>
        ) : null}
      </View>

    </View>
  );
}

function gibStile(f: Palette) {
  return StyleSheet.create({
    behaelter: {
      // Kein Hintergrund: Der Cover-Hintergrund kommt aus dem Rahmen darüber.
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 40,
      gap: 12,
    },
    gesamt: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    gesamtSpur: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      backgroundColor: f.spur,
      overflow: 'hidden',
    },
    gesamtFuellung: {
      height: '100%',
      backgroundColor: f.akzent,
    },
    gesamtText: {
      color: f.text,
      fontSize: 14,
      fontWeight: '700',
      minWidth: 44,
      textAlign: 'right',
    },
    gesamtZeit: {
      color: f.text,
      fontSize: 13,
      fontWeight: '600',
      minWidth: 68,
      textAlign: 'center',
    },
    cover: {
      flex: 1,
      width: '100%',
      borderRadius: 14,
      overflow: 'hidden',
      // Kein eigener Hintergrund: Das Bild steht direkt auf dem dunklen Bildschirm.
    },
    bild: {
      width: '100%',
      height: '100%',
    },
    platzhalter: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    platzhalterText: {
      color: f.textDezent,
      fontSize: 72,
      fontWeight: '700',
    },
    kapitelZeile: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    kapitel: {
      flexShrink: 1, // Lange Namen werden gekürzt, die Knöpfe bleiben am Text.
      color: f.akzent,
      fontSize: 15,
      fontWeight: '600',
      textAlign: 'center',
    },
    kapitelPfeil: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: f.flaecheHell,
      alignItems: 'center',
      justifyContent: 'center',
    },
    kapitelPfeilAus: {
      opacity: 0.35,
    },
    kapitelPfeilText: {
      color: f.text,
      fontSize: 26,
      fontWeight: '600',
      marginTop: -3,
    },
    zeitstrahl: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    balkenBereich: {
      flex: 1,
    },
    balkenTreffer: {
      paddingVertical: 8,
    },
    spur: {
      height: 4,
      borderRadius: 2,
      backgroundColor: f.spur,
      overflow: 'hidden',
    },
    fuellung: {
      height: '100%',
      backgroundColor: f.akzent,
    },
    // Der Punkt beim Ziehen. Die Position (left) kommt von außen, hier die Mitte auf der Spur.
    ziehPunkt: {
      position: 'absolute',
      top: '50%',
      marginTop: -8,
      marginLeft: -8,
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: f.akzent,
      borderWidth: 2,
      borderColor: f.text,
    },
    zeit: {
      color: f.textDezent,
      fontSize: 12,
      minWidth: 40,
    },
    steuerung: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    sprungKnopf: {
      width: 60, // Feste Breite, damit die Knöpfe nicht je nach Text springen.
      height: 44,
      borderRadius: 22,
      backgroundColor: f.flaecheHell,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sprungText: {
      color: f.text,
      fontSize: 14,
      fontWeight: '600',
    },
    textKnopf: {
      alignSelf: 'center',
      paddingVertical: 12,
    },
    textKnopfText: {
      color: f.akzent,
      fontSize: 16,
      fontWeight: '600',
    },
    leer: {
      color: f.textDezent,
      fontSize: 16,
      textAlign: 'center',
      marginTop: 48,
    },
  });
}
