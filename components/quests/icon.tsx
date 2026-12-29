import css from "./quest.module.css"
export function Icon({n}:{n:number}){
  return <i className={css.icon} aria-hidden="true" style={{backgroundPosition:(n%6)*20+"% "+Math.floor(n/6)*20+"%"}}/>
}
