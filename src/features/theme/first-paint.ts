export const THEME_KEY = 'gatefold-theme';

/**
 * Runs in the head, ahead of any body to paint. The provider has a script of its
 * own, but that one is in the body, and a browser may draw a frame before it.
 */
export const FIRST_PAINT = `(()=>{let t='dark';try{t=localStorage.getItem('${THEME_KEY}')||t}catch{}
if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
const e=document.documentElement;e.classList.toggle('dark',t==='dark');e.classList.toggle('light',t==='light');e.style.colorScheme=t})()`;
