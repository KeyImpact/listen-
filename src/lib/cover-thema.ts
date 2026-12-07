// Liest die Farben aus dem Cover. Die Berechnung läuft in der Android-Schicht der Bibliothek, nicht im JavaScript-Teil.
// Einmal berechnete Farben werden in der Einstellungstabelle gespeichert. Beim nächsten Start sind sie sofort da.
import { useEffect, useState } from 'react';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';

import ImageColors from 'react-native-image-colors';

import { holeEinstellung, setzeEinstellung } from '@/lib/datenbank';

export interface CoverFarben {
  dominant: string;
  vibrant: string;
  muted: string;
  average: string;
}

// Speicher-Schlüssel für die Farben eines Covers in der Einstellungstabelle.
function farbenSchluessel(coverUri: string): string {
  return `cover_farben:${coverUri}`;
}

// Die Farben, die schon bekannt sind (aus dem Speicher oder der Datenbank). Damit kann der Verlauf ohne Warten erscheinen.
const bekannteFarben = new Map<string, CoverFarben>();

// Lädt die gespeicherten Farben eines Covers in den Speicher. Wird aufgerufen, bevor das Buch angezeigt wird.
export async function ladeGespeicherteFarben(db: SQLiteDatabase, coverUri: string): Promise<void> {
  if (bekannteFarben.has(coverUri)) return;
  const roh = await holeEinstellung(db, farbenSchluessel(coverUri));
  if (!roh) return;
  try {
    bekannteFarben.set(coverUri, JSON.parse(roh) as CoverFarben);
  } catch {
    // Ein kaputter Eintrag wird einfach neu berechnet.
  }
}

// Holt die Farben eines Covers. Ohne Cover oder bei einem Fehler kommt null zurück.
export function useCoverFarben(coverUri: string | null): CoverFarben | null {
  const db = useSQLiteContext();
  const [berechnet, setBerechnet] = useState<{ uri: string; werte: CoverFarben } | null>(null);

  useEffect(() => {
    if (!coverUri || bekannteFarben.has(coverUri)) return;
    let aktiv = true;
    ImageColors.getColors(coverUri, { fallback: '#000000', cache: true, pixelSpacing: 5 })
      .then((ergebnis) => {
        if (!aktiv || ergebnis.platform !== 'android') return;
        const werte: CoverFarben = {
          dominant: ergebnis.dominant,
          vibrant: ergebnis.vibrant,
          muted: ergebnis.muted,
          average: ergebnis.average,
        };
        bekannteFarben.set(coverUri, werte);
        void setzeEinstellung(db, farbenSchluessel(coverUri), JSON.stringify(werte)).catch(() => {});
        setBerechnet({ uri: coverUri, werte });
      })
      .catch(() => {
        // Ohne Farben bleibt der Standard-Hintergrund stehen.
      });
    return () => {
      aktiv = false;
    };
  }, [coverUri, db]);

  // Nur Farben für das aktuelle Cover zählen. Alte Ergebnisse werden nicht angezeigt.
  if (!coverUri) return null;
  const bekannt = bekannteFarben.get(coverUri);
  if (bekannt) return bekannt;
  return berechnet && berechnet.uri === coverUri ? berechnet.werte : null;
}
