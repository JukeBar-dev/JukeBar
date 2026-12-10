import raw from "../data/infos.json";

/**
 * Infos pratiques du bar, lues depuis src/data/infos.json.
 * Tout champ à `null` est simplement masqué sur le site (et absent des données Google).
 */

export const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;
export type Jour = (typeof JOURS)[number];

const SCHEMA_DAYS: Record<Jour, string> = {
  lundi: "Monday",
  mardi: "Tuesday",
  mercredi: "Wednesday",
  jeudi: "Thursday",
  vendredi: "Friday",
  samedi: "Saturday",
  dimanche: "Sunday",
};

export interface Creneau {
  jour: Jour;
  /** null = fermé ce jour-là */
  ouverture: string | null;
  fermeture: string | null;
}

const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseHoraires(horaires: unknown): Creneau[] | null {
  if (horaires == null) return null;
  if (typeof horaires !== "object") {
    throw new Error(`infos.json : "horaires" doit être null ou un objet { "lundi": "18:00-02:00", ... }`);
  }
  const h = horaires as Record<string, unknown>;
  for (const cle of Object.keys(h)) {
    if (!JOURS.includes(cle as Jour)) {
      throw new Error(`infos.json : jour inconnu "${cle}" dans "horaires" (attendu : ${JOURS.join(", ")})`);
    }
  }
  return JOURS.map((jour) => {
    const valeur = h[jour];
    if (valeur == null || (typeof valeur === "string" && valeur.trim().toLowerCase() === "fermé")) {
      return { jour, ouverture: null, fermeture: null };
    }
    const [ouverture, fermeture] = String(valeur).split("-").map((s) => s.trim());
    if (!HEURE.test(ouverture ?? "") || !HEURE.test(fermeture ?? "")) {
      throw new Error(
        `infos.json : horaire invalide pour ${jour} ("${valeur}"). Format attendu : "18:00-02:00" ou "fermé".`,
      );
    }
    return { jour, ouverture, fermeture };
  });
}

export const infos = {
  nom: raw.nom,
  adresse: raw.adresse,
  adresseComplete: `${raw.adresse.rue}, ${raw.adresse.codePostal} ${raw.adresse.ville}`,
  telephone: (raw.telephone as string | null) ?? null,
  email: (raw.email as string | null) ?? null,
  instagram: raw.instagram,
  horaires: parseHoraires(raw.horaires),
};

export const lienGoogleMaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${infos.nom}, ${infos.adresseComplete}`,
)}`;

/** "02 38 12 34 56" → "+33238123456" pour les liens tel: */
export function telephoneInternational(tel: string) {
  const chiffres = tel.replace(/[^\d+]/g, "");
  return chiffres.startsWith("0") ? `+33${chiffres.slice(1)}` : chiffres;
}

/** "18:00" → "18h", "18:30" → "18h30" */
export function heureLisible(h: string) {
  const [hh, mm] = h.split(":");
  return mm === "00" ? `${Number(hh)}h` : `${Number(hh)}h${mm}`;
}

/** Horaires au format schema.org (OpeningHoursSpecification), jours fermés exclus. */
export function horairesSchema() {
  return (infos.horaires ?? [])
    .filter((c) => c.ouverture && c.fermeture)
    .map((c) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${SCHEMA_DAYS[c.jour]}`,
      opens: c.ouverture,
      closes: c.fermeture,
    }));
}

/** Itinéraire vers le bar (Google Maps ouvre l'app sur mobile, avec la position actuelle comme départ). */
export const lienItineraire = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `${infos.nom}, ${infos.adresseComplete}`,
)}`;
