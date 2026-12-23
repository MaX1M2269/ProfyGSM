import { LOGO_COLORS, LOGO_VIEWBOX, logoPaths } from "./logo-paths";

const { yellow, blue } = LOGO_COLORS;

type Props = {
  className?: string;
  /** Accessible name. Leave out when text beside the logo already names the shop. */
  title?: string;
  /** The small wordmark is unreadable under about 90px. */
  wordmark?: boolean;
};

/** Each piece carries a data-part, so the hero can set the opacity of each. */
export function Logo({ className, title, wordmark = true }: Props) {
  return (
    <svg
      className={className}
      viewBox={LOGO_VIEWBOX}
      fillRule="evenodd"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path data-part="ring-yellow" fill={yellow} d={logoPaths.ringYellow} />
      <path data-part="ring-blue" fill={blue} d={logoPaths.ringBlue} />
      <path data-part="monogram" fill={yellow} d={logoPaths.monogram} />
      {wordmark && (
        <>
          <path data-part="word-profy" fill={blue} d={logoPaths.wordProfy} />
          <path data-part="word-gsm" fill={yellow} d={logoPaths.wordGsm} />
        </>
      )}
    </svg>
  );
}
