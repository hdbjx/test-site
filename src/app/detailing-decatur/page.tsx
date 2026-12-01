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

export default async function DetailingDecaturPage({ searchParams }: { searchParams: Promise<{ for?: string | string[] }> }) {
  const params = await searchParams;
  const venue = venueFromSlug(params.for);
  const subject = venue ? `Detailing Decatur: ${venue}` : "Detailing Decatur";
  const mailto = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}`;
  const nextEpisode = (episodes[0]?.number ?? 0) + 1;

  return (
    <div className={s.page}>
      <section className={`${s.hero} fx-pixel-out`} data-header-tone="ink">
        <div className={s.shell}>
          <div className={s.heroGrid}>
            <div>
              <h1 className={s.title}>
                {venue ? (
                  <>
                    Hey {venue} team, we&rsquo;d love to put you on <span>Detailing Decatur</span>.
                  </>
                ) : (
                  <>
                    We&rsquo;d love to put your business on <span>Detailing Decatur</span>.
                  </>
                )}
              </h1>
              <p className={s.lede}>
                It&rsquo;s our video series on the local businesses that make Decatur what it is. We sit down with someone from your team, hear the
                story behind the place, and share it with our followers and yours.
              </p>
              <div className={s.actions}>
                <a href={contact.dm} target="_blank" rel="noopener noreferrer" className="btn btn-primary">We&rsquo;re in</a>
                <a href="#episodes" className="btn btn-secondary">Watch an episode</a>
              </div>
              <p className={s.proof}>From Every Detail, the student-run mobile detailing crew voted Best Car Wash in Decatur two years running.</p>
            </div>
            <figure className={s.viewfinder} aria-label="Detailing Decatur camera view">
              <div className={s.vfMedia}>
                {hero.video ? (
                  <video src={hero.video} poster={hero.poster} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
                ) : (
                  <Image
                    src={hero.poster}
                    alt="Every Detail host on a Decatur sidewalk, filming the intro to an episode"
                    fill
                    sizes="(min-width: 900px) 36vw, 90vw"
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
      </section>

      <section id="episodes" className={s.episodes} data-header-tone="light" aria-labelledby="dd-episodes">
        <div className={s.shell}>
          <h2 id="dd-episodes" className={s.h2}>See what an episode looks like.</h2>
          <div className={s.episodeGrid}>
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
                      <Image src={ep.poster} alt="" fill sizes="340px" />
                      <span className={s.play} aria-hidden="true" />
                      <span className={s.reelTag}>Ep {ep.number} · {ep.venue}</span>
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
          <div className={s.columns}>
            <div className={s.col}>
              <h3>The shoot</h3>
              <ul>
                <li><strong>About 45 minutes</strong> on site.</li>
                <li>A sit-down interview, plus footage of your space and what you&rsquo;re known for.</li>
                <li>A small crew with cameras and lighting. We don&rsquo;t bring our detailing rig, and we work around your customers.</li>
              </ul>
            </div>
            <div className={s.col}>
              <h3>What we need from you</h3>
              <ul>
                <li><strong>One person to interview:</strong> an owner, manager, or whoever you feel represents the business best.</li>
                <li><strong>A spot to film</strong> the conversation. Somewhere reasonably quiet works best.</li>
                <li><strong>Parking, if you have it.</strong> Nice to have, not required.</li>
              </ul>
            </div>
            <div className={s.col}>
              <h3>What we&rsquo;ll talk about</h3>
              <p className={s.colNote}>Nothing to prepare. It&rsquo;s a relaxed conversation covering:</p>
              <ul>
                <li>Who you are and what your business is, for someone who doesn&rsquo;t know you.</li>
                <li>Why you got started, and why you chose Decatur.</li>
                <li>How you create the best possible experience for your customers.</li>
              </ul>
            </div>
          </div>
          <div className={s.bts}>
            <figure>
              <Image
                src="/images/detailing-decatur/dd-bts-interview-1.webp"
                alt="Every Detail crew filming a sit-down interview in a Decatur restaurant"
                width={540}
                height={360}
                sizes="(min-width: 900px) 40vw, 91vw"
              />
            </figure>
            <figure>
              <Image
                src="/images/detailing-decatur/dd-bts-interview-2.webp"
                alt="Lighting set up beside the interview table during a Detailing Decatur shoot"
                width={540}
                height={360}
                sizes="(min-width: 900px) 40vw, 91vw"
              />
            </figure>
            <p className={s.btsCaption}>Behind the scenes on a Detailing Decatur shoot.</p>
          </div>
          <div className={s.after}>
            <h3>After the shoot</h3>
            <p>
              We edit the episode and post it on Instagram at{" "}
              <a className="link" href="https://www.instagram.com/everydetail.atl/" target="_blank" rel="noopener noreferrer">@everydetail.atl</a> as a{" "}
              <strong>collab post with your account</strong>, so it shows up on both profiles and reaches both audiences. All you have to do is accept
              the collab invite when it comes through.
            </p>
          </div>
        </div>
      </section>

      <section id="in" className={s.join} data-header-tone="light" aria-labelledby="dd-join">
        <div className={s.shell}>
          <h2 id="dd-join" className={s.h2}>Sound good?</h2>
          <p className={s.joinCopy}>
            Send us a DM and we&rsquo;ll find a time that works around your schedule.
          </p>
          <div className={s.actions}>
            <a className="btn btn-secondary" href={contact.dm} target="_blank" rel="noopener noreferrer">Message us on Instagram</a>
            <a className={s.ghostBtn} href={mailto}>Email {contact.name}</a>
          </div>
          <p className={s.joinContact}>{contact.instagram} · {contact.email}</p>
        </div>
      </section>
    </div>
  );
}
