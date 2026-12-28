import { Explore } from "@/features/explore";
import { traditions } from "@/lib/traditions";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/explore",
  "10 New Year Traditions & Celebration Ideas",
  "Explore New Year traditions around the world, from Spain’s twelve grapes to Japan’s temple bells. Find ideas for a quiet night in or a party with friends.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Explore />
      <noscript>
        <section className="wrap py-10">
          <h2>More New Year traditions around the world</h2>
          {traditions.slice(1).map(({ country, title, story, source, url }) => (
            <article className="mt-6" key={country}>
              <h3>
                {country} · {title}
              </h3>
              <p>{story}</p>
              <a className="under desktopResource" href={url}>
                {source}
              </a>
            </article>
          ))}
        </section>
      </noscript>
      {seo.schema}
    </>
  );
}
