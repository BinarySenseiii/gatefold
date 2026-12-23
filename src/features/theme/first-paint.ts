export const THEME_KEY = 'gatefold-theme';

export const FIRST_PAINT = `(()=>{let t='dark';try{t=localStorage.getItem('${THEME_KEY}')||t}catch{}
if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
const e=document.documentElement;e.classList.toggle('dark',t==='dark');e.classList.toggle('light',t==='light');e.style.colorScheme=t})()`;
