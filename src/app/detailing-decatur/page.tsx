import Image from "next/image";
import { contact, episodes, hero, venueFromSlug } from "@/data/detailingDecatur";
import { pageMetadata } from "@/lib/seo";
import s from "./page.module.css";

// Unlisted: not in the nav, the sitemap or search results. Shared by link only.
export const metadata = pageMetadata({
  title: "Be on Detailing Decatur | Every Detail",
  description: "What it looks like to be featured on Detailing Decatur, Every Detail's video series on the local businesses that make Decatur what it is.",
  path: "/detailing-decatur",
  noindex: true,
});

const steps = [
  {
    title: "The shoot",
    body: (
      <>
        <strong>About 45 minutes</strong> on site. A sit-down interview, plus footage of your space and what you&rsquo;re known for. A small crew
        with cameras and lighting. We don&rsquo;t bring our detailing rig, and we work around your customers.
      </>
    ),
  },
  {
    title: "What we need from you",
    list: [
      <><strong>One person to interview:</strong> an owner, manager, or whoever you feel represents the business best.</>,
      <><strong>A spot to film</strong> the conversation. Somewhere reasonably quiet works best.</>,
      <><strong>Parking, if you have it.</strong> Nice to have, not required.</>,
    ],
  },
  {
    title: "What we’ll talk about",
    note: "Nothing to prepare. It’s a relaxed conversation covering:",
    list: [
      <>Who you are and what your business is, for someone who doesn&rsquo;t know you.</>,
      <>Why you got started, and why you chose Decatur.</>,
      <>How you create the best possible experience for your customers.</>,
    ],
  },
  {
    title: "After the shoot",
    body: (
      <>
        We edit the episode and post it on Instagram at <strong>@everydetail.atl</strong> as a <strong>collab post with your account</strong>, so
        it shows up on both profiles and reaches both audiences. All you do is accept the collab invite.
      </>
    ),
  },
];

export default async function DetailingDecaturPage({ searchParams }: { searchParams: Promise<{ for?: string | string[] }> }) {
  const params = await searchParams;
  const venue = venueFromSlug(params.for);
  const subject = venue ? `Detailing Decatur: ${venue}` : "Detailing Decatur";
  const mailto = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}`;
  const nextEpisode = (episodes[0]?.number ?? 0) + 1;

  return (
    <div className={s.page}>
      <section className={s.hero} data-header-tone="light">
        <div className={s.shell}>
          <div className={s.heroGrid}>
            <div className={s.heroCopy}>
              <p className={s.greeting}>{venue ? <>Hey {venue} team,</> : <>Hey there,</>}</p>
              <h1 className={s.title}>
                let&rsquo;s put you on <span>Detailing Decatur.</span>
              </h1>
              <p className={s.lede}>
                Our video series on the local businesses that make Decatur what it is. We sit down with someone from your team, hear the story
                behind the place, and share it with our followers and yours.
              </p>
              <div className={s.actions}>
                <a href={contact.dm} target="_blank" rel="noopener noreferrer" className={`btn ${s.btnCream}`}>We&rsquo;re in</a>
                <a href="#episodes" className={s.ghostBtn}>Watch an episode</a>
              </div>
            </div>

            <div className={s.vfWrap}>
            <figure className={s.viewfinder} aria-label="Detailing Decatur camera view">
              <div className={s.vfMedia}>
                {hero.video ? (
                  <video src={hero.video} poster={hero.poster} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
                ) : (
                  <Image
                    src={hero.poster}
                    alt="Every Detail host on a Decatur sidewalk, filming the intro to an episode"
                    fill
                    sizes="(min-width: 960px) 38vw, 92vw"
                    priority
                  />
                )}
              </div>
              <span className={s.vfCorners} aria-hidden="true"><i /><i /><i /><i /></span>
              <div className={s.vfTop} aria-hidden="true">
                <span className={s.rec}><b />REC</span>
                <span>Decatur, GA</span>
              </div>
              <figcaption className={s.lowerThird}>
                <small>Detailing Decatur · Episode {nextEpisode}</small>
                <strong>{venue ?? "Your business"}</strong>
              </figcaption>
            </figure>
            </div>
          </div>

        </div>
      </section>

      <section id="episodes" className={s.episodes} data-header-tone="light" aria-labelledby="dd-episodes">
        <div className={s.shell}>
          <h2 id="dd-episodes" className={s.h2}>See what an episode looks like.</h2>
          <p className={s.proof}>
            From <strong>Every Detail</strong>, the student-run mobile detailing crew voted Best Car Wash in Decatur two years running.
          </p>
          <div className={s.episodeList}>
            {episodes.map((ep) => (
              <article key={ep.reelId} className={s.episode}>
                <div className={s.reel}>
                  {ep.video ? (
                    <video src={ep.video} poster={ep.poster} controls playsInline preload="none" />
                  ) : (
                    <a
                      className={s.reelCover}
                      href={`https://www.instagram.com/reel/${ep.reelId}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Watch Detailing Decatur, Episode ${ep.number}: ${ep.venue} on Instagram`}
                    >
                      <Image src={ep.poster} alt="" fill sizes="(min-width: 960px) 420px, 92vw" />
                      <span className={s.play} aria-hidden="true" />
                    </a>
                  )}
                </div>
                <div className={s.episodeCopy}>
                  <p className={s.episodeNo}>Episode {ep.number}</p>
                  <h3>{ep.venue}</h3>
                  <p>{ep.blurb}</p>
                  <a className={s.lightLink} href={`https://www.instagram.com/reel/${ep.reelId}/`} target="_blank" rel="noopener noreferrer">
                    Watch on Instagram
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={s.details} data-header-tone="ink" aria-labelledby="dd-how">
        <div className={s.shell}>
          <h2 id="dd-how" className={s.h2}>How it works</h2>
          <ol className={s.steps}>
            {steps.map((step, i) => (
              <li key={step.title} className={s.step}>
                <span className={s.stepNo} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{step.title}</h3>
                  {step.note ? <p className={s.stepNote}>{step.note}</p> : null}
                  {step.body ? <p>{step.body}</p> : null}
                  {step.list ? (
                    <ul>
                      {step.list.map((item, j) => <li key={j}>{item}</li>)}
                    </ul>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>

          <div className={s.bts}>
            <figure>
              <Image
                src="/images/detailing-decatur/dd-bts-interview-1.webp"
                alt="Every Detail crew filming a sit-down interview in a Decatur restaurant"
                width={540}
                height={360}
                sizes="(min-width: 960px) 40vw, 92vw"
              />
            </figure>
            <figure>
              <Image
                src="/images/detailing-decatur/dd-bts-interview-2.webp"
                alt="Lighting set up beside the interview table during a Detailing Decatur shoot"
                width={540}
                height={360}
                sizes="(min-width: 960px) 40vw, 92vw"
              />
            </figure>
            <p className={s.btsCaption}>Behind the scenes on a Detailing Decatur shoot.</p>
          </div>
        </div>
      </section>

      <section id="in" className={s.join} data-header-tone="light" aria-labelledby="dd-join">
        <div className={s.shell}>
          <h2 id="dd-join" className={s.joinTitle}>Sound good?</h2>
          <p className={s.joinCopy}>Send us a DM and we&rsquo;ll find a time that works around your schedule.</p>
          <div className={s.actions}>
            <a className={`btn ${s.btnCream}`} href={contact.dm} target="_blank" rel="noopener noreferrer">Message us on Instagram</a>
            <a className={s.ghostBtn} href={mailto}>Email {contact.name}</a>
          </div>
          <p className={s.joinContact}>{contact.instagram} · {contact.email}</p>
        </div>
      </section>
    </div>
  );
}
