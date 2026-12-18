export function money(value:string|number|null|undefined,currency='USD') {if(value==null)return '—';return new Intl.NumberFormat('en-US',{style:'currency',currency,maximumFractionDigits:2}).format(Number(value));}
export function number(value:string|number|null|undefined,digits=2){if(value==null)return '—';return new Intl.NumberFormat('en-US',{maximumFractionDigits:digits}).format(Number(value));}
export function decimalInput(value:string|number|null|undefined){if(value==null)return '';const text=String(value);return /^-?\d+\.\d+$/.test(text)?text.replace(/\.?0+$/,''):text;}
export function percent(value:string|number|null|undefined){return value==null?'—':`${number(value,1)}%`;}
export function day(value:string,timezone='UTC'){return new Intl.DateTimeFormat('en-US',{timeZone:timezone,month:'short',day:'numeric',year:'numeric'}).format(new Date(value));}
export function dateKey(value:string,timezone='UTC'){return new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));}
