import Link from "next/link";
import { JoinSteps } from "@/components/Blocks";
import { Spotlight } from "@/components/Events";
import { Journey, Stop } from "@/components/Journey";
import journey from "@/components/Journey.module.css";
import { seminars, site, workshops } from "@/lib/content";
import styles from "./home.module.css";

const OFFER = [
  { title: "Seminars", href: "/seminars/", body: "Talks in applied mathematics, computation, and neighbouring fields, usually in the Hayri Körezlioğlu Seminar Room at the institute." },
  { title: "Workshops", href: "/workshops/", body: "Hands-on sessions in programming, tools, and topics from the programmes of the institute. The Python Lecture Series is one of them." },
  { title: "People", href: "/people/", body: "Students and faculty from mathematics, engineering, economics, physics, and the institute." },
];

export default function Home() {
  const all = [...seminars, ...workshops].sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  return (
    <>
      <Journey>
        <section className={journey.hero} data-chapter>
          <div className="container">
            <h1 className={styles.heroTitle}>METU SIAM</h1>
            <p className={styles.heroLede}>The student chapter for applied mathematics at Middle East Technical University, since {site.founded}.</p>
            <div className="btn-row" style={{ marginTop: "1.75rem" }}>
              <Link href="/seminars/" className="btn btn-primary">Seminars</Link>
              <Link href="/join/" className={`btn ${styles.heroGhost}`}>Join the chapter</Link>
            </div>
          </div>
        </section>
        <Stop title="Earth">Light from where we started needs a hundred million years to get here.</Stop>
        <Stop title="Türkiye">SIAM has student chapters in many countries. The first one in Türkiye is ours.</Stop>
        <Stop title="Ankara">Every line here is a real street. We are in the south-west, where the lights stop and the trees begin.</Stop>
        <Stop title="METU">The campus of Middle East Technical University, with its forest around it.</Stop>
        <Stop title="Institute of Applied Mathematics">Actuarial sciences, cryptography, financial mathematics, and scientific computing are in this building. So are we.</Stop>
        <section className={journey.room} data-chapter aria-labelledby="spotlight">
          <div className="container">
            <div className={journey.roomHead}>
              <h2 id="spotlight" className={journey.title}>Come in.</h2>
              <Link href="/seminars/">All seminars</Link>
            </div>
            <div className={journey.slide} data-slide data-theme="light"><Spotlight events={all} buildTime={new Date().toISOString()} /></div>
          </div>
        </section>
      </Journey>

      <section className="section container" aria-label="What we do">
        <ul className={styles.offer}>
          {OFFER.map((o) => <li key={o.title}><h2><Link href={o.href}>{o.title}</Link></h2><p>{o.body}</p></li>)}
        </ul>
      </section>

      <section className={styles.join} aria-labelledby="join">
        <div className="container">
          <h2 id="join" className={`section-title ${styles.joinHead}`}>Join the chapter</h2>
          <JoinSteps />
        </div>
      </section>
    </>
  );
}
