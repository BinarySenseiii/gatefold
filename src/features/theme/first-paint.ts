export const THEME_KEY = 'gatefold-theme';
export const WORLD_KEY = 'gatefold-world';

export const FIRST_PAINT = `(()=>{const e=document.documentElement,get=k=>{try{return localStorage.getItem(k)}catch{}};
let t=get('${THEME_KEY}')||'light';if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
e.classList.toggle('dark',t==='dark');e.classList.toggle('light',t==='light');e.style.colorScheme=t;
const w=(get('${WORLD_KEY}')||'').split(',');if(w.length===5&&w.every(c=>/^#[0-9a-f]{6}$/i.test(c)))['deep','back','page','night','mark'].forEach((n,i)=>e.style.setProperty('--'+n,w[i]))})()`;
