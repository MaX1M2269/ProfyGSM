/**
 * The QIWI mark, redrawn as vectors from the kiosk in raw_GSM/Plateste cu cardul.gif: an open orange ring
 * with its tail, over the four letters. If QIWI ever hands over its own file, its outlines go here, and
 * the terminal in 3D, its display and its flat stand-in all follow.
 *
 * Drawn on 1000 by 1000 units. Absolute M L H V C A Z only: scripts/models/logo.py reads these lines too.
 */
/** The orange of the ring. Words on it are navy, 7:1; white would be 2.3:1. */
export const QIWI_ORANGE = "#ff8c00";

export const qiwiPaths = {
  /** Open at the lower right, and a little stronger on that side. */
  ring: "M742.4 475.4A300 300 0 1 0 602 604L555.4 517.8A210 210 0 1 1 653.7 427.8Z",
  /** Starts in the opening and runs off to a point. */
  tail: "M622 522C684 522 744 550 794 594C826 622 850 656 878 692C840 678 808 662 778 640C734 606 686 582 634 574Z",
  q: "M214 756A98 98 0 1 0 266 937L300 972L332 940L299 907A98 98 0 0 0 214 756ZM214 800A54 54 0 0 1 266 873L245 852L213 884L233 904A54 54 0 1 1 214 800Z",
  i1: "M366 760H416V948H366Z",
  w: "M450 760H502L537 885L575 760H619L657 885L692 760H744L683 948H633L597 834L561 948H511Z",
  i2: "M778 760H828V948H778Z",
} as const;
