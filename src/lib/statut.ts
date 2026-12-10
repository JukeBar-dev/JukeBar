/**
 * Calcule si le bar est ouvert à un instant donné, à l'heure de Paris.
 * Code pur (sans DOM) : utilisé côté navigateur par PracticalInfo.astro.
 */

export interface CreneauJour {
  jour: string;
  ouverture: string | null;
  fermeture: string | null;
}

export type Statut =
  | { ouvert: true; indexSoiree: number; fermeture: string; minutesRestantes: number }
  | { ouvert: false; indexSoiree: number; prochain: { decalageJours: number; jour: string; ouverture: string; minutesAvant: number } | null };

const enMinutes = (h: string) => {
  const [hh, mm] = h.split(":").map(Number);
  return hh * 60 + mm;
};

/** Jour (en minuscules, ex. "vendredi") et minutes depuis minuit, à Paris. */
export function heureDeParis(date: Date) {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { jour: get("weekday").toLowerCase(), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

/**
 * `creneaux` : les 7 jours dans l'ordre lundi → dimanche.
 * `indexSoiree` : le jour dont la soirée est en cours (après minuit, on reste sur la veille
 * tant que le bar n'a pas fermé : samedi 0h30 → vendredi).
 * Renvoie null si le jour courant est introuvable.
 */
export function statutOuverture(creneaux: CreneauJour[], jour: string, maintenant: number): Statut | null {
  const aujourdhui = creneaux.findIndex((c) => c.jour === jour);
  if (aujourdhui === -1 || creneaux.length !== 7) return null;

  const finApresMinuit = (c: CreneauJour) =>
    !!c.ouverture && !!c.fermeture && enMinutes(c.fermeture) <= enMinutes(c.ouverture);
  const restant = (fermeture: string) => (enMinutes(fermeture) - maintenant + 1440) % 1440;

  // 1. La soirée de la veille déborde encore sur aujourd'hui ?
  const indexVeille = (aujourdhui + 6) % 7;
  const veille = creneaux[indexVeille];
  if (finApresMinuit(veille) && maintenant < enMinutes(veille.fermeture!)) {
    return { ouvert: true, indexSoiree: indexVeille, fermeture: veille.fermeture!, minutesRestantes: restant(veille.fermeture!) };
  }

  // 2. Le créneau d'aujourd'hui est-il en cours ?
  const jourJ = creneaux[aujourdhui];
  if (jourJ.ouverture && jourJ.fermeture) {
    const ouvert =
      maintenant >= enMinutes(jourJ.ouverture) && (finApresMinuit(jourJ) || maintenant < enMinutes(jourJ.fermeture));
    if (ouvert) {
      return { ouvert: true, indexSoiree: aujourdhui, fermeture: jourJ.fermeture, minutesRestantes: restant(jourJ.fermeture) };
    }
  }

  // 3. Fermé : prochaine ouverture (plus tard aujourd'hui, ou un jour suivant).
  // Jusqu'à 7 jours plus tard : si un seul jour est ouvert et déjà passé, c'est le même jour la semaine suivante.
  for (let decalage = 0; decalage <= 7; decalage++) {
    const c = creneaux[(aujourdhui + decalage) % 7];
    if (!c.ouverture) continue;
    if (decalage === 0 && maintenant >= enMinutes(c.ouverture)) continue;
    const minutesAvant = decalage * 1440 + enMinutes(c.ouverture) - maintenant;
    return {
      ouvert: false,
      indexSoiree: aujourdhui,
      prochain: { decalageJours: decalage, jour: c.jour, ouverture: c.ouverture, minutesAvant },
    };
  }
  return { ouvert: false, indexSoiree: aujourdhui, prochain: null };
}
