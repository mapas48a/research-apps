import { ArrowRight, Sparkles } from "lucide-react";

export function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <span className="hero-tag">
          <Sparkles size={15} /> Un mundo de apps, a tu alcance
        </span>
        <h1>
          Descubre algo
          <br />
          <em>extraordinario.</em>
        </h1>
        <p>
          Buenas ideas, herramientas útiles y nuevas experiencias para tu
          Android. Todo en un mismo lugar.
        </p>
        <button
          className="hero-button"
          onClick={() =>
            document
              .getElementById("catalogo")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          Explorar aplicaciones <ArrowRight size={18} />
        </button>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
        <div className="art-icon art-camera">◉</div>
        <div className="art-icon art-star">✳</div>
        <div className="art-icon art-play">▶</div>
        <div className="art-icon art-flower">✿</div>
        <div className="art-spark spark-one">✧</div>
        <div className="art-spark spark-two">✦</div>
        <div className="art-caption">
          pequeñas apps,
          <br />
          <strong>grandes ideas.</strong>
        </div>
      </div>
    </section>
  );
}
