import { LOGO_COLORS, LOGO_VIEWBOX, logoPaths } from "@/components/brand/logo-paths";
import { InlineScript } from "./InlineScript";
import styles from "./Intro.module.css";

/**
 * Runs while the page is parsed, before the first paint and before React.
 * Plays once per session, never on a deep link or with reduced motion.
 * Any click, key or scroll ends it early. Also turns on smooth scrolling once
 * the page has loaded.
 */
const script = `(function(){
var root=document.documentElement,key="profygsm-intro",seen;
addEventListener("load",function(){setTimeout(function(){root.dataset.smooth=""},100)});
try{seen=sessionStorage.getItem(key);sessionStorage.setItem(key,"1")}catch(e){}
if(seen||location.hash.length>1||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
root.dataset.intro="play";
var skips=["pointerdown","keydown","wheel","touchmove","scroll"];
function finish(){delete root.dataset.intro;skips.forEach(function(n){removeEventListener(n,skip,true)});document.removeEventListener("animationend",ended)}
function skip(){if(root.dataset.intro==="play"){root.dataset.intro="leave";setTimeout(finish,180)}}
function ended(e){if(e.target.id==="intro-iris")finish()}
skips.forEach(function(n){addEventListener(n,skip,{capture:true,passive:true})});
document.addEventListener("animationend",ended);
setTimeout(finish,3000);
})()`;

const { yellow, blue } = LOGO_COLORS;

/** Every logo piece is its own SVG, so each one is a separate GPU layer. */
function Piece({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg className={`${styles.piece} ${className}`} viewBox={LOGO_VIEWBOX} fillRule="evenodd">
      {children}
    </svg>
  );
}

export function Intro() {
  return (
    <>
      <div className={styles.intro} aria-hidden="true">
        <div id="intro-iris" className={styles.iris} />
        <div className={styles.shutter} />
        <div className={styles.logo}>
          <Piece className={styles.ring}>
            <path fill={yellow} d={logoPaths.arcYellow} />
            <path fill={blue} d={logoPaths.arcBlue} />
          </Piece>
          <Piece className={styles.yellow}>
            <path fill={yellow} d={logoPaths.ringYellow} />
          </Piece>
          <Piece className={styles.blue}>
            <path fill={blue} d={logoPaths.ringBlue} />
          </Piece>
          <Piece className={styles.monogram}>
            <path fill={yellow} d={logoPaths.monogram} />
          </Piece>
          <Piece className={styles.wordmark}>
            <path fill={blue} d={logoPaths.wordProfy} />
            <path fill={yellow} d={logoPaths.wordGsm} />
          </Piece>
        </div>
      </div>
      <InlineScript html={script} />
    </>
  );
}
