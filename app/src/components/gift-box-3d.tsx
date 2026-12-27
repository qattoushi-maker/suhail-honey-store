import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * A gift box drawn in CSS 3D. It arrives closed, opens its lid and keeps
 * turning; drag with the mouse or a finger to spin it all the way round.
 */
type Kind = "vip" | "vvip";

const W = 270; // width  (27 cm)
const D = 150; // depth  (15 cm)
const HB = 70; // base height
const HL = 34; // lid height (total about 10.5 cm)
const G = "/assets/gift";

function Face({ w, h, t, style, children }: { w: number; h: number; t: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div
      style={{
        position: "absolute",
        left: -w / 2,
        top: -h / 2,
        width: w,
        height: h,
        transform: t,
        backfaceVisibility: "visible",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function GiftBox3D({ kind, size = 1, className = "" }: { kind: Kind; size?: number; className?: string }) {
  const rig = useRef<HTMLDivElement>(null);
  const st = useRef({ a: -35, x: -24, drag: false, lx: 0, ly: 0, idle: 0, moved: 0 });
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(0.8);
  // the whole box always fits its card: scale it from the card's width
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFit(Math.max(0.28, Math.min(1.6, el.clientWidth / 500))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const k = fit * size;

  useEffect(() => {
    const t = window.setTimeout(() => setOpen(true), 900);
    let raf = 0;
    const loop = () => {
      const s = st.current;
      if (!s.drag && performance.now() > s.idle) s.a += 0.12;
      if (rig.current) {
        rig.current.style.setProperty("--a", `${s.a}deg`);
        rig.current.style.transform = `translateY(${(HL - HB) / 2}px) rotateX(${s.x}deg) rotateY(var(--a))`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, []);

  const down = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    const s = st.current;
    s.drag = true;
    s.moved = 0;
    s.lx = e.clientX;
    s.ly = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const s = st.current;
    if (!s.drag) return;
    s.moved += Math.abs(e.clientX - s.lx) + Math.abs(e.clientY - s.ly);
    s.a += (e.clientX - s.lx) * 0.6;
    s.x = Math.max(-70, Math.min(8, s.x + (e.clientY - s.ly) * 0.4));
    s.lx = e.clientX;
    s.ly = e.clientY;
  };
  const up = () => {
    st.current.drag = false;
    st.current.idle = performance.now() + 2500;
  };

  const vv = kind === "vvip";
  const wood: CSSProperties = {
    backgroundImage: `linear-gradient(160deg, rgba(255,255,255,.16), rgba(255,255,255,0) 45%, rgba(0,0,0,.18)), url(${G}/${vv ? "vvipwood" : "vipwood"}.jpg)`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundColor: vv ? "#4a2616" : "#3a1d10",
  };
  const lining: CSSProperties = vv
    ? { backgroundImage: `url(${G}/beige.jpg)`, backgroundSize: "cover", backgroundColor: "#e8dcc8" }
    : { background: "radial-gradient(circle at 50% 40%, #1d2f5c, #0d1733)" };
  const shade = (b: number): CSSProperties => ({ ...wood, filter: `brightness(${b})` });
  const latch = (
    <div style={{ position: "absolute", left: "50%", top: 0, width: 26, height: 14, marginLeft: -13, borderRadius: 2, background: "linear-gradient(180deg,#f3d27a,#b88a2e)", boxShadow: "0 1px 2px rgba(0,0,0,.4)" }} />
  );
  const floorY = HB - 26;
  const JW = 46; // square jars
  const JH = 42;
  // two jars on each side, the spoons (and the frankincense plaque in VVIP) in the middle
  const xs = [-0.33, -0.33, 0.33, 0.33].map((f) => f * W);
  const zs = [-0.24, 0.24, -0.24, 0.24].map((f) => f * D);

  return (
    <div
      ref={wrap}
      className={`relative select-none ${className}`}
      style={{ height: 330 * k, cursor: "grab", userSelect: "none", WebkitUserSelect: "none", touchAction: "pan-y" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClickCapture={(e) => {
        // a spin with the finger or mouse is not a tap on the box
        if (st.current.moved > 6) e.stopPropagation();
      }}
    >
      <div style={{ position: "absolute", inset: 0, perspective: 1300 * k, display: "grid", placeItems: "center" }}>
        <div style={{ transform: `translateY(${34 * k}px) scale(${k})`, transformStyle: "preserve-3d" }}>
          <div ref={rig} style={{ position: "relative", width: 0, height: 0, transformStyle: "preserve-3d" }}>
            {/* shadow on the table */}
            <Face w={W + 60} h={D + 60} t={`translateY(${HB + 1}px) rotateX(90deg)`} style={{ background: "radial-gradient(closest-side, rgba(0,0,0,.45), transparent)" }} />
            {/* base */}
            <Face w={W} h={D} t={`translateY(${HB}px) rotateX(90deg)`} style={shade(0.6)} />
            <Face w={W} h={HB} t={`translateY(${HB / 2}px) translateZ(${D / 2}px)`} style={shade(1)}>{latch}</Face>
            <Face w={W} h={HB} t={`translateY(${HB / 2}px) translateZ(${-D / 2}px) rotateY(180deg)`} style={shade(0.75)} />
            <Face w={D} h={HB} t={`translateY(${HB / 2}px) translateX(${-W / 2}px) rotateY(-90deg)`} style={shade(0.85)} />
            <Face w={D} h={HB} t={`translateY(${HB / 2}px) translateX(${W / 2}px) rotateY(90deg)`} style={shade(0.85)} />
            {/* inside of the walls and the lined floor */}
            <Face w={W - 8} h={HB - 10} t={`translateY(${HB / 2 + 5}px) translateZ(${D / 2 - 4}px) rotateY(180deg)`} style={lining} />
            <Face w={W - 8} h={HB - 10} t={`translateY(${HB / 2 + 5}px) translateZ(${-D / 2 + 4}px)`} style={lining} />
            <Face w={D - 8} h={HB - 10} t={`translateY(${HB / 2 + 5}px) translateX(${-W / 2 + 4}px) rotateY(90deg)`} style={lining} />
            <Face w={D - 8} h={HB - 10} t={`translateY(${HB / 2 + 5}px) translateX(${W / 2 - 4}px) rotateY(-90deg)`} style={lining} />
            <Face w={W - 8} h={D - 8} t={`translateY(${floorY}px) rotateX(90deg)`} style={{ ...lining, filter: "brightness(.85)" }} />
            {/* the four square jars, two on each side, as real 3D blocks */}
            {xs.map((x, i) => (
              <div key={i} style={{ position: "absolute", transformStyle: "preserve-3d", transform: `translate3d(${x}px, ${floorY}px, ${zs[i]}px)` }}>
                {[0, 90, 180, 270].map((r) => (
                  <Face key={r} w={JW} h={JH} t={`translateY(${-JH / 2}px) rotateY(${r}deg) translateZ(${JW / 2}px)`} style={{ backgroundImage: `url(${G}/jar.webp)`, backgroundSize: "100% 100%", filter: `brightness(${r === 0 ? 1 : r === 180 ? 0.7 : 0.85})` }} />
                ))}
                <Face w={JW} h={JW} t={`translateY(${-JH}px) rotateX(90deg)`} style={{ background: "transparent" }}>
                  <div style={{ position: "absolute", inset: 1, borderRadius: "50%", background: "radial-gradient(circle at 40% 35%, #3a3a3a, #0b0b0b 70%)", boxShadow: "inset 0 0 0 3px #c9a24a, 0 0 0 1px #000" }}>
                    <img src="/assets/brand/logo-gold.png" alt="" draggable={false} style={{ position: "absolute", left: "50%", top: "50%", height: "55%", transform: "translate(-50%,-50%) rotate(180deg)" }} />
                  </div>
                </Face>
              </div>
            ))}
            <Face w={104} h={23} t={`translateY(${floorY - 2}px) translateZ(${-D * 0.33}px) rotateX(90deg)`} style={{ backgroundImage: `url(${G}/dipper.webp)`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", filter: "drop-shadow(0 2px 2px rgba(0,0,0,.35))" }} />
            <Face w={104} h={21} t={`translateY(${floorY - 2}px) translateZ(${D * 0.33}px) rotateX(90deg)`} style={{ backgroundImage: `url(${G}/spoon.webp)`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", filter: "drop-shadow(0 2px 2px rgba(0,0,0,.35))" }} />
            {vv ? (
              // the frankincense-tree plaque is a real piece, so it gets a few millimetres of thickness
              [0, 1, 2, 3, 4].map((k) => (
                <Face key={k} w={66} h={50} t={`translateY(${floorY - 1 - k * 1.2}px) rotateX(90deg)`} style={{ backgroundImage: `url(${G}/plaque.webp)`, backgroundSize: "100% 100%", filter: k < 4 ? "brightness(.45)" : "drop-shadow(0 1px 1px rgba(0,0,0,.4))" }} />
              ))
            ) : (
              <Face w={46} h={46} t={`translateY(${floorY - 1}px) rotateX(90deg)`} style={{ backgroundImage: "url(/assets/brand/logo-gold.png)", backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", opacity: 0.75 }} />
            )}

            {/* lid, hinged on the back top edge */}
            <div
              style={{
                position: "absolute",
                transformStyle: "preserve-3d",
                transform: `translateZ(${-D / 2}px) rotateX(${open ? 102 : 0}deg)`,
                transition: "transform 1.6s cubic-bezier(.3,.7,.2,1)",
              }}
            >
              <Face w={W} h={D} t={`translateY(${-HL}px) translateZ(${D / 2}px) rotateX(90deg)`} style={shade(1.08)}>
                <img src="/assets/brand/logo-gold.png" alt="" draggable={false} style={{ position: "absolute", left: "50%", top: "50%", height: "62%", transform: "translate(-50%,-50%)", filter: "drop-shadow(0 1px 0 rgba(0,0,0,.5))" }} />
              </Face>
              <Face w={W - 8} h={D - 8} t={`translateZ(${D / 2}px) rotateX(-90deg)`} style={lining}>
                {vv ? (
                  <div style={{ position: "absolute", left: "17%", right: "17%", top: "16%", bottom: "30%", background: "#000", borderRadius: 4, overflow: "hidden", boxShadow: "inset 0 0 0 3px #111" }}>
                    <video src="/assets/video/suhail-story.mp4" poster={`${G}/screen.jpg`} muted autoPlay loop playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                ) : (
                  <img src="/assets/brand/logo-gold.png" alt="" draggable={false} style={{ position: "absolute", left: "50%", top: "50%", height: "45%", transform: "translate(-50%,-50%)", opacity: 0.9 }} />
                )}
              </Face>
              <Face w={W} h={HL} t={`translateY(${-HL / 2}px) translateZ(${D}px)`} style={shade(1)} />
              <Face w={W} h={HL} t={`translateY(${-HL / 2}px) rotateY(180deg)`} style={shade(0.75)} />
              <Face w={D} h={HL} t={`translateY(${-HL / 2}px) translateZ(${D / 2}px) translateX(${-W / 2}px) rotateY(-90deg)`} style={shade(0.85)} />
              <Face w={D} h={HL} t={`translateY(${-HL / 2}px) translateZ(${D / 2}px) translateX(${W / 2}px) rotateY(90deg)`} style={shade(0.85)} />
            </div>
          </div>
        </div>
      </div>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="absolute bottom-1 start-1 rounded-full text-[10px] md:bottom-2 md:start-2 md:text-xs border border-gold/40 bg-ground/70 px-2.5 py-1 text-goldhi backdrop-blur"
      >
        {open ? "إغلاق ▢" : "فتح ▣"}
      </button>
      <span className="pointer-events-none absolute bottom-2 end-2 rounded-full bg-ground/60 px-2.5 py-1 text-[11px] text-muted">⟲ 360°</span>
    </div>
  );
}
