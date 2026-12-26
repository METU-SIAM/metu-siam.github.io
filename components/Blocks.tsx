import Link from "next/link";
import { calendarUrls, site, type Person } from "@/lib/content";
import styles from "./Blocks.module.css";

export function CalendarLinks() {
  const c = calendarUrls(site.calendar_src);
  return (
    <>
      <a className="btn btn-ghost" href={c.view} target="_blank" rel="noopener noreferrer">
        Calendar
      </a>
      <a className="btn btn-ghost" href={c.subscribe} target="_blank" rel="noopener noreferrer">
        Subscribe
      </a>
    </>
  );
}

export function JoinSteps() {
  const steps = [
    {
      title: "Become a SIAM member",
      body: "Student members of SIAM chapters are eligible for a free SIAM student membership: SIAM News and SIAM Review, a discount on SIAM books, and travel awards for conferences.",
      link: { href: site.links.siam_membership, label: "Create a SIAM account" },
    },
    {
      title: "Register the chapter at METU",
      body: "If you already hold SIAM membership, complete the student-community registration with the Office of Cultural Affairs (Kültür ve Ders Dışı İşler Müdürlüğü).",
      link: { href: site.links.kdd, label: "Office of Cultural Affairs" },
    },
    {
      title: "Write to us",
      body: "Tell us you would like to join. Seminars, workshops, and chapter mail go out from the officers. We welcome students and faculty from mathematics, statistics, computer science, engineering, economics, physics, and neighbouring fields.",
      link: { href: `mailto:${site.email}`, label: site.email },
      extra: { href: "/contact/", label: "Contact form" },
    },
  ];
  return (
    <ol className={styles.steps}>
      {steps.map((s) => (
        <li key={s.title} className={styles.step}>
          <h3 className={styles.stepTitle}>{s.title}</h3>
          <p className={styles.stepBody}>{s.body}</p>
          <p className={styles.stepLinks}>
            <a href={s.link.href}>{s.link.label}</a>
            {s.extra ? (
              <Link href={s.extra.href}>{s.extra.label}</Link>
            ) : null}
          </p>
        </li>
      ))}
    </ol>
  );
}

/** A plain list: name, then role and affiliation. Sponsors link to their site. */
export function PeopleGrid({ people }: { people: Person[] }) {
  return (
    <ul className={styles.people}>
      {people.map((p) => (
        <li key={p.name} className={styles.person}>
          <h3 className={styles.personName}>
            {p.url ? (
              <a href={p.url} rel="noopener noreferrer">
                {p.name}
              </a>
            ) : (
              p.name
            )}
          </h3>
          <p className={styles.personRole}>{p.role}</p>
          {p.affiliation ? <p className={styles.personAffil}>{p.affiliation}</p> : null}
        </li>
      ))}
    </ul>
  );
}

export function PageHead({ title, lede, children }: { title: string; lede?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="page-head">
      <div className="container">
        <h1 className="page-title">{title}</h1>
        {lede ? <p className="lede">{lede}</p> : null}
        {children}
      </div>
    </header>
  );
}
