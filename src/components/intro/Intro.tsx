import type { CSSProperties } from "react";
import { preload } from "react-dom";
import { LOGO_COLORS, LOGO_VIEWBOX, logoPaths } from "@/components/brand/logo-paths";
import { chipPlace } from "@/components/graphics/Teardown";
import { InlineScript } from "./InlineScript";
import styles from "./Intro.module.css";

/**
 * Runs while the page is parsed, before the first paint and before React.
 *
 * Plays on every load and every refresh, always from the top of the page:
 *   - the browser must not restore the old scroll position, so restoration is
 *     manual, and Safari, which can still restore late, is corrected on load;
 *   - a refresh drops the "#section" left by the last jump. A first visit through
 *     a shared "#section" link keeps it and goes straight there, with no intro.
 * A click, a key or a deliberate scroll ends it early. A "scroll" event does not:
 * browsers fire one while restoring, which is why v1 often skipped itself.
 */
const script = `(function(){
var root=document.documentElement,nav=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0],old=performance.navigation;
var reload=nav&&nav.type?nav.type==="reload":!!old&&old.type===1;
try{history.scrollRestoration="manual"}catch(e){}
if(location.hash.length>1){
if(!reload)return;
history.replaceState(history.state,"",location.pathname+location.search);
}
var moved=false,over=false,skips=["pointerdown","keydown","wheel","touchmove"];
function top(){if(!moved&&scrollY)scrollTo(0,0)}
top();
root.dataset.intro=matchMedia("(prefers-reduced-motion: reduce)").matches?"fade":"play";
function finish(){if(over)return;over=true;delete root.dataset.intro;skips.forEach(function(n){removeEventListener(n,skip,true)});document.removeEventListener("animationend",ended);removeEventListener("scroll",top);dispatchEvent(new Event("introend"))}
function skip(){moved=true;if(root.dataset.intro!=="leave"){root.dataset.intro="leave";setTimeout(finish,200)}}
function ended(e){if(e.target.id==="intro-end")finish()}
skips.forEach(function(n){addEventListener(n,skip,{capture:true,passive:true})});
addEventListener("scroll",top,{passive:true});
document.addEventListener("animationend",ended);
addEventListener("load",top);
setTimeout(finish,root.dataset.intro==="fade"?420:3200);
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

/** `die` is the hero's processor, which the dark field and the coloured logo turn into on the way down. */
export function Intro({ die }: { die: string }) {
  // Used as a CSS background here and in the hero, by this very address, so it is fetched once. Not at
  // high priority: it first shows 1.4 s into the intro, and would hold up the fonts and the phone.
  preload(die, { as: "image" });
  return (
    <>
      <div className={styles.intro} style={{ ...chipPlace, "--die": `url(${die})` } as CSSProperties} aria-hidden="true">
        <div className={styles.field} />
        <div className={styles.die} />
        <div id="intro-end" className={styles.logo}>
          <Piece className={styles.yellow}>
            <path fill={yellow} d={logoPaths.ringYellow} />
          </Piece>
          <Piece className={styles.blue}>
            <path fill={blue} d={logoPaths.ringBlue} />
          </Piece>
          <Piece className={styles.monogram}>
            <path fill={yellow} d={logoPaths.monogram} />
          </Piece>
          <Piece className={styles.word}>
            <path fill={blue} d={logoPaths.wordProfy} />
            <path fill={yellow} d={logoPaths.wordGsm} />
          </Piece>
        </div>
      </div>
      <InlineScript html={script} />
    </>
  );
}
