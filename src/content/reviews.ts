/**
 * Google reviews, copied word for word from the Profy GSM listing.
 * Spelling is left as written; […] marks a cut, used for length and to leave out names of staff.
 * Reviewers' names are shortened until they agree to appear in full.
 * Never add a review that is not on the listing.
 */
export const googleRating = {
  score: "4,6",
  count: 153,
  /** The day the score and count were read. Update all three together. */
  readOn: "23 decembrie 2026",
};

/** `marks` are parts of `text`, letter for letter, that a highlighter runs over. `npm run verify` checks that. */
export type Review = { author: string; stars: 5; text: string; marks: string[] };

export const reviews: Review[] = [
  {
    author: "Tudor T.",
    stars: 5,
    text: "Am venit cu un telefon nefunctional (iphone 15 pro, contact cu lichide) si nu am plecat pana nu a fost reparat, functional ca inainte. […] Cat despre preturi - cu siguranta printre cele mai mici, dar mai presus de asta, corecte.",
    marks: ["nu am plecat pana nu a fost reparat, functional ca inainte.", "corecte."],
  },
  {
    author: "Dragos I.",
    stars: 5,
    text: "Am ales acest loc pentru a imi inlocui bateria cu una originala la un iPhone 15. Operatiunea s-a realizat foarte rapid si sunt foarte multumit de serviciul oferit si de performanta bateriei noi.",
    marks: ["foarte rapid", "foarte multumit"],
  },
  {
    author: "Florin C.",
    stars: 5,
    text: "Se încearcă pe cât posibil la prețuri accesibile să se găsească o soluție la problema cu care ne prezentăm la acest service […]",
    marks: ["prețuri accesibile"],
  },
  {
    author: "Dragos C.",
    stars: 5,
    text: "Cel mai bun service GSM din Iasi. Preturi foarte bune si servicii de cea mai buna calitate.",
    marks: ["Cel mai bun service GSM din Iasi."],
  },
];
