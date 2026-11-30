/** Shared by the homepage hero intro (HeroPlateIntro.tsx) and its inline prep script. Plain module, so the
 *  server component can render the script string. */
export const HERO_INTRO_KEY = "ed_hero_plate_intro";
export const HERO_INTRO_MIN_WIDTH = "(min-width: 901px)";
export const HERO_INTRO_BOT = /bot|crawl|spider|slurp|lighthouse|headless|chrome-lighthouse|pagespeed|inspectiontool/i;

/** Inline, runs before first paint so the eyebrow is already invisible when the intro is going to play. */
export const heroIntroPrepScript = `(function(){try{var d=document.documentElement;if(location.pathname!=="/")return;if(!matchMedia(${JSON.stringify(HERO_INTRO_MIN_WIDTH)}).matches)return;if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;if(navigator.webdriver||${HERO_INTRO_BOT}.test(navigator.userAgent))return;if(sessionStorage.getItem(${JSON.stringify(HERO_INTRO_KEY)}))return;d.setAttribute("data-hero-intro","")}catch(e){}})();`;
