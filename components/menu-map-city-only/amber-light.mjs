export const amberPalette={core:'#fff4d9',glow:'#ffd17b',edge:'#e8a447',veil:'#fff0c8',auraCore:'#fff6cf',auraWarm:'#ffca57',seamOuter:'#ffae2b',seamInner:'#fff2c2',spark:'#ffcf5c'};

function glowFrames(peak, minimum, maximum) {
  const steps = 12;
  return Object.fromEntries(Array.from({ length: steps + 1 }, (_, step) => {
    const phase = (step % steps) / steps;
    const brightness = (1 + Math.cos(2 * Math.PI * (phase - peak))) / 2;
    return [`${100 * step / steps}%`, { opacity: minimum + (maximum - minimum) * brightness }];
  }));
}

export const ambientGlow = {
  duration: 18000,
  easing: 'linear',
  aura: glowFrames(0.5, 0.42, 0.49),
  threadOpacity: 0.14,
  shine: {
    period: 960,
    duration: 14400,
    width: 237.5,
    skew: -18,
  },
  threadFade: {
    duration: 1600,
    easing: 'ease-out',
    frames: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
  },
};

const shineProfile = [
  [0, 'edge', 0], [0.33, 'glow', 0.15], [0.48, 'core', 0.86],
  [0.52, 'peak', 0.96], [0.65, 'glow', 0.27], [1, 'edge', 0],
];
const shinePalettes = [
  { phase: 0, strength: 1, colors: { ...amberPalette, peak: '#fffdf5' } },
  { phase: 0.25, strength: 0.68, colors: { edge: '#7698ac', glow: '#b9d5e8', core: '#dbeefa', peak: '#edf8ff' } },
  { phase: 0.75, strength: 0.83, colors: { edge: '#be792d', glow: '#ffb95a', core: '#f8cc74', peak: '#ffdd8c' } },
];

export function shineStrips(sceneWidth, sceneHeight) {
  const { period, width, skew } = ambientGlow.shine;
  // Include the next period and the diagonal overhang so wrapping is pixel-identical.
  const stripWidth = sceneWidth + period + Math.ceil(Math.tan(-skew * Math.PI / 180) * sceneHeight) + width;
  const tiles = Array.from({ length: Math.ceil(stripWidth / period) + 1 }, (_, index) => (index - 1) * period);
  const bands = shinePalettes.map(({ phase, strength, colors }) => ({
    positions: tiles.map(x => x + phase * period).filter(x => x + width > 0 && x < stripWidth),
    stops: shineProfile.map(([offset, tone, opacity]) => [offset, colors[tone], opacity * strength]),
  }));
  return { stripWidth, bands };
}
const clamp=value=>Math.max(0,Math.min(1,value));
export function amberMotion(elapsed,{chargeMs,crestMs,revealMs,settleMs}){
  const total=chargeMs+crestMs+revealMs+settleMs,progress=clamp(elapsed/total);
  const reveal=clamp((elapsed-chargeMs-crestMs)/revealMs);
  const light=elapsed<0?0:elapsed<chargeMs?clamp(elapsed/chargeMs):elapsed<chargeMs+crestMs?1:1-clamp((elapsed-chargeMs-crestMs)/(revealMs+settleMs));
  const veil=elapsed<0?0:elapsed<chargeMs?.94*clamp(elapsed/chargeMs):.94*(1-reveal);
  return {progress,light,veil,radius:1000*(1-(1-reveal)**3),phase:elapsed<chargeMs?'charging':elapsed<chargeMs+crestMs?'crest':elapsed<chargeMs+crestMs+revealMs?'revealing':elapsed<total?'settling':'complete'};
}
const routes=[
  [[-20,660],[80,285],[340,120],[610,165],[850,65],[1170,180],[1300,450],[1400,590]],
  [[-10,390],[125,650],[75,920],[290,1110],[640,1140],[860,1040],[1180,1100],[1370,875]],
  [[390,55],[610,180],[850,95],[1170,100],[1380,350],[1280,560],[1390,790],[1190,1030]],
];
function smoothPath(points){
  let d=`M${points[0][0]},${points[0][1]}`;
  for(let i=0;i<points.length-1;i++){
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],e=points[Math.min(points.length-1,i+2)];
    d+=` C${b[0]+(c[0]-a[0])/6},${b[1]+(c[1]-a[1])/6} ${c[0]-(e[0]-b[0])/6},${c[1]-(e[1]-b[1])/6} ${c[0]},${c[1]}`;
  }
  return d;
}
const paths=routes.map(smoothPath);
export function lightThreads(value,intensity){
  const progress=clamp(Number.isFinite(value)?value:0),light=clamp(Number.isFinite(intensity)?intensity:0);
  const opacity=Math.sin(Math.PI*progress)**.7*light;
  return paths.map((d,i)=>({d,opacity:progress===0||progress===1?0:opacity,width:2.5,x:Math.sin(progress*.8+i*1.2)*11,y:Math.cos(progress*.7+i)*13,offset:180-progress*250-i*160,core:i===1?'#ffe4aa':'#fff9e7'}));
}
