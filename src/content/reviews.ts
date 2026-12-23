/**
 * Google reviews, copied word for word from the Profy GSM listing.
 * Spelling is left as written; […] marks a cut. Names are shortened until the reviewers agree
 * to appear in full. Never add a review that is not on the listing.
 */
export const googleRating = {
  score: "4,6",
  count: 153,
  /** The day the score and count were read. Update all three together. */
  readOn: "23 decembrie 2026",
};

export type Review = { author: string; stars: 5; text: string };

export const featuredReview: Review = {
  author: "Tudor T.",
  stars: 5,
  text: "Fara doar si poate cel mai bun service gsm cu care am interactionat. Am venit cu un telefon nefunctional (iphone 15 pro, contact cu lichide) si nu am plecat pana nu a fost reparat, functional ca inainte. Stefan a incercat toate solutiile pana a reusit sa il repare. Cat despre preturi - cu siguranta printre cele mai mici, dar mai presus de asta, corecte.",
};

export const reviews: Review[] = [
  {
    author: "Dragos_Ioan",
    stars: 5,
    text: "Recomand! Un GSM excelent cu personal profesionist si amabil. Am ales acest loc pentru a imi inlocui bateria cu una originala la un iPhone 15. Operatiunea s-a realizat foarte rapid si sunt foarte multumit de serviciul oferit si de performanta bateriei noi.",
  },
  {
    author: "Florin C.",
    stars: 5,
    text: "Se încearcă pe cât posibil la prețuri accesibile să se găsească o soluție la problema cu care ne prezentăm la acest service Doar că: A apărut o problemă software după munca lor depusă 😌 Și la recomandarea echipei lor am mers și au rezolvat problema fără nici un cost suplimentar 😊 […]",
  },
  {
    author: "Dragos C.",
    stars: 5,
    text: "Cel mai bun service GSM din Iasi. Preturi foarte bune si servicii de cea mai buna calitate.",
  },
];
