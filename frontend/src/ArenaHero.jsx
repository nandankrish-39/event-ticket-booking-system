import { useState, useEffect, useRef } from 'react'
import { ArrowUpRight, Pause, Play } from 'lucide-react'
import gsap from 'gsap'

const scenes = [
  { label: 'Concerts', kicker: 'THE LIVE MUSIC EXPERIENCE', a: 'LIVE', b: 'LOUD.', image: 'concert', description: 'The lights. The crowd. The moment. Find the experiences that make you feel alive.' },
  { label: 'Sports', kicker: 'THE STADIUM EXPERIENCE', a: 'FEEL THE', b: 'ROAR.', image: 'stadium', description: 'The floodlights are on. Thousands of voices. One unforgettable game.' },
  { label: 'Festivals', kicker: 'THE FESTIVAL EXPERIENCE', a: 'OWN THE', b: 'NIGHT.', image: 'festival', description: 'Step into the crowd. Lose yourself in the rhythm. Make the night yours.' },
]
const asset = name => `${import.meta.env.BASE_URL}arena/${name}.jpg`
export default function ArenaHero({ signedIn, onStart }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const root = useRef(null)
  const copy = useRef(null)
  const transition = useRef(null)
  const scene = scenes[index]
  useEffect(() => {
    if (!window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const scope = gsap.context(() => {
      gsap.fromTo('[data-reveal]', { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .85, stagger: .09, ease: 'power4.out', clearProps: 'transform,opacity' })
    }, copy)
    return () => scope.revert()
  }, [index])
  useEffect(() => () => transition.current?.kill(), [])
  function change(i) {
    if (i === index || transition.current?.isActive()) return
    if (!window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setIndex(i); return }
    const wipe = root.current.querySelector('.arena-wipe')
    transition.current = gsap.timeline().set(wipe, { xPercent: -105, visibility: 'visible' }).to(wipe, { xPercent: 0, duration: .36, ease: 'power3.inOut' }).call(() => setIndex(i)).to(wipe, { xPercent: 105, duration: .48, ease: 'power3.inOut' }).set(wipe, { visibility: 'hidden' })
  }
  function move(e) {
    if (paused || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches || e.pointerType === 'touch') return
    const r = root.current.getBoundingClientRect()
    root.current.style.setProperty('--mx', `${(e.clientX/r.width - r.left/r.width - .5)*-18}px`)
    root.current.style.setProperty('--my', `${(e.clientY/r.height - r.top/r.height - .5)*-12}px`)
  }
  return <section className={`arena-shell ${paused ? 'arena-paused' : ''}`} aria-label="Featured experiences">
    <div className="arena-stage" ref={root} onPointerMove={move} onPointerLeave={() => { root.current.style.setProperty('--mx','0px'); root.current.style.setProperty('--my','0px') }}>
      <div className="arena-photo-layer" aria-hidden="true"><img key={scene.image} className="arena-photo" src={asset(scene.image)} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden' }}/></div>
      <div className="arena-tint" aria-hidden="true"/>
      <div className="arena-fog arena-ambient" aria-hidden="true"/>
      <div className="arena-lighting" aria-hidden="true">{[0,1,2,3,4,5].map(i => <i key={i} className="arena-laser arena-ambient" style={{'--x':`${15+i*14}%`,'--start':`${-52+i*7}deg`,'--end':`${38+i*5}deg`,'--delay':`${-i*1.1}s`,'--speed':`${6+i*.8}s`}}/>)}<i className="arena-spot arena-ambient"/><i className="arena-spot arena-ambient"/></div>
      <div className="arena-particles" aria-hidden="true">{Array.from({length:32},(_,i)=><i key={i} className="arena-ambient" style={{left:`${i*37.17%100}%`,top:`${i*13.33%78}%`,animationDelay:`-${i%7}s`}}/>)}</div>
      <div className="arena-shade" aria-hidden="true"/>
      <div className="arena-copy" ref={copy}>
        <span className="arena-kicker"><i/> {scene.kicker}</span>
        <h1><span><b data-reveal>{scene.a}</b></span><span><b data-reveal>{scene.b}</b></span></h1>
        <p>{scene.description}</p>
        {signedIn ? <a className="arena-cta" href="#discover">Explore events <ArrowUpRight size={19}/></a> : <button type="button" className="arena-cta" onClick={onStart}>Get started <ArrowUpRight size={19}/></button>}
      </div>
      <span className="arena-count">0{index+1} / 03</span>
      <button className="arena-pause" type="button" aria-label={paused?'Resume ambient animations':'Pause ambient animations'} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={18}/>:<Pause size={18}/>}</button>
      <div className="arena-wipe" aria-hidden="true"/>
    </div>
    <div className="arena-scenes">{scenes.map((s,i)=><button key={s.label} type="button" aria-pressed={i===index} onClick={()=>change(i)}><img src={asset(s.image)} alt="" loading="lazy" onError={e=>{e.currentTarget.style.visibility='hidden'}}/><span><small>0{i+1} / EXPERIENCE</small>{s.label} ↗</span></button>)}</div>
    <div className="arena-ticker" aria-hidden="true"><span className="arena-ambient">{('✳ FEEL THE BEAT　　✳ OWN THE NIGHT　　✳ BE PART OF THE MOMENT　　').repeat(4)}</span></div>
  </section>
}
