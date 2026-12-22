import Reveal from "./Reveal";

const faqs = [
  {
    q: "Does it tell me who owns a wallet?",
    a: "No. It shows where money went. The exchange knows its customer, and you get that identity from the exchange through legal process.",
  },
  {
    q: "Can I file the report in court?",
    a: "Not as it is. It is a draft written by a language model from the trace facts. The officer checks it and gives the certificate required by Section 63 of the Bharatiya Sakshya Adhiniyam, 2023.",
  },
  {
    q: "What if no live data comes back?",
    a: "You see a simulated route, clearly marked as not evidence. It lets you learn the tool, and none of its wallets or transactions are real.",
  },
  {
    q: "Which exchanges can it name?",
    a: "Only those in the registry, and today it lists Ethereum wallets only. On Bitcoin, BNB Smart Chain and Tron you get the route but no exchange name.",
  },
  {
    q: "Does it see through mixers and bridges?",
    a: "No. Live traces do not check for mixers and do not follow money from one blockchain to another.",
  },
  {
    q: "How long does a trace take?",
    a: "In single test runs, a three-hop Ethereum trace took about 2 seconds and a Bitcoin trace about 11. A slow data source adds to that.",
  },
];

export default function Faq() {
  return (
    <section id="limits" className="bg-surface px-4 py-24 md:px-8 md:py-36">
      <Reveal>
        <h2 className="display text-[11vw] sm:text-6xl lg:text-[5vw]">What it can’t tell you</h2>
      </Reveal>
      <dl className="mt-14 space-y-12 md:mt-20 md:space-y-16">
        {faqs.map((f) => (
          <Reveal key={f.q}>
            <div className="grid gap-x-12 gap-y-3 lg:grid-cols-2">
              <dt className="display text-3xl leading-[1.12] md:text-4xl">{f.q}</dt>
              <dd className="max-w-[52ch] text-lg">{f.a}</dd>
            </div>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}
