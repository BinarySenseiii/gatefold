export const THEME_KEY = 'gatefold-theme';
export const GLOW_KEY = 'gatefold-glow';

export const FIRST_PAINT = `(()=>{const e=document.documentElement,get=k=>{try{return localStorage.getItem(k)}catch{}};
let t=get('${THEME_KEY}')||'dark';if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
e.classList.toggle('dark',t==='dark');e.classList.toggle('light',t==='light');e.style.colorScheme=t;
const g=(get('${GLOW_KEY}')||'').split(',');if(g.length===2&&g.every(c=>/^#[0-9a-f]{6}$/i.test(c)))['glow','glow-deep'].forEach((n,i)=>e.style.setProperty('--'+n,g[i]))})()`;
