export const STARTING_CASH=40;export interface Product{id:string;name:string;category:string;cost:number;marketPrice:number;size:number;license:number;rarity:'common'|'uncommon'|'rare'|'epic'|'legendary'}export function shelfPrice(marketPrice:number,markup=0){return Math.max(.01,Math.round(marketPrice*(1+markup)*100)/100)}export function customerDemand(price:number,marketPrice:number){if(marketPrice<=0)return 0;return Math.max(0,Math.min(1.5,1.15-(price/marketPrice-1)*1.8))}export interface PlayerState{sessionId:string;name:string;x:number;y:number;z:number;skin:string}export interface StoreState{cash:number;day:number;open:boolean;rating:number}
export function clampPlayerPosition(x: number, z: number, min = -7.8, max = 7.8) {
  return { x: Math.max(min, Math.min(max, x)), z: Math.max(min, Math.min(max, z)) };
}
export function movementWithinLimit(
  previous: { x: number; z: number },
  next: { x: number; z: number },
  elapsedSeconds: number,
  maxSpeed = 6.5,
  tolerance = 0.35,
) {
  const distance = Math.hypot(next.x - previous.x, next.z - previous.z);
  return Number.isFinite(distance) && distance <= Math.max(0, elapsedSeconds) * maxSpeed + tolerance;
}
export function customerRating(served: number, lost: number, points: number, outcomes: number) {
  if (outcomes <= 0) return 5;
  const average = points / outcomes;
  const reliability = Math.max(0, Math.min(1, served / outcomes));
  return Math.round(Math.max(1, Math.min(5, average * 0.7 + reliability * 1.5 + 0.5)) * 10) / 10;
}
export function customerSatisfaction(waitSeconds: number) {
  return waitSeconds < 8 ? 5 : waitSeconds < 15 ? 4 : waitSeconds < 22 ? 3 : 2;
}
