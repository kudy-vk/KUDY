export const amberPalette:{core:string;glow:string;edge:string;veil:string; auraCore:string; auraWarm:string; seamOuter:string; seamInner:string; spark:string;};
type GlowFrames = Record<`${number}%`, { opacity: number }>;
export const ambientGlow:{
  duration:number;easing:'linear';aura:GlowFrames;threadOpacity:number;
  shine:{period:number;duration:number;width:number;skew:number};
  threadFade:{duration:number;easing:'ease-out';frames:GlowFrames};
};
export function shineStrips(sceneWidth:number,sceneHeight:number):{
  stripWidth:number;
  bands:{positions:number[];stops:[offset:number,color:string,opacity:number][]}[];
};
export interface AmberTiming{chargeMs:number;crestMs:number;revealMs:number;settleMs:number}
export function amberMotion(elapsed:number,timing:AmberTiming):{progress:number;light:number;veil:number;radius:number;phase:'charging'|'crest'|'revealing'|'settling'|'complete'};
export function lightThreads(progress:number,intensity:number):{d:string;opacity:number;width:number;x:number;y:number;offset:number;core:string}[];
