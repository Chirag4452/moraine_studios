import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

const title = "Frequently asked questions – Moraine Studio";
const description = "Find answers about wallpaper packs, demo checkout, downloads and personal use.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: "https://morainestudio.com/faq" },
  twitter: { card: "summary", title, description },
};

const answerLink = "font-medium text-neutral-900 underline underline-offset-4";

const topics = [
  {
    id: "orders",
    title: "Orders & downloads",
    questions: [
      {
        question: "How do I download my pack?",
        answer: <>Sign in at checkout and choose <strong>Place demo order</strong>. On the confirmation page, select <strong>Download wallpapers</strong> beside your pack, then unzip the file on your device.</>,
      },
      {
        question: "Will I be charged at checkout?",
        answer: "Checkout is a demo. Downloads are available to invited testers.",
      },
      {
        question: "Where can I download my files again?",
        answer: <>Sign in with the email you used at checkout and open <Link className={answerLink} href="/account?view=orders">your orders</Link>. Each saved order includes a download link for each pack, even if your confirmation email is still pending.</>,
      },
    ],
  },
  {
    id: "wallpapers",
    title: "Wallpaper packs",
    questions: [
      {
        question: "Which wallpaper sizes are included?",
        answer: <>Sizes vary by pack. Open a pack in the <Link className={answerLink} href="/collections/wallpapers">wallpaper collection</Link> and check its description for the formats and devices it covers.</>,
      },
      {
        question: "Why are there two views of each Duo wallpaper?",
        answer: "Both previews show the same artwork. The open screen shows the wider landscape, while the closed screen shows a portrait crop. Use the previews to see how the subject fits each screen.",
      },
    ],
  },
  {
    id: "licensing",
    title: "Usage & licensing",
    questions: [
      {
        question: "Can I use a wallpaper on more than one device?",
        answer: "Yes. Your personal license covers all your own devices, so you can use the same design on your phone, tablet and computer.",
      },
      {
        question: "Can I use a wallpaper in a commercial project?",
        answer: "Contact Moraine Studio for clearance before using a wallpaper in a commercial project, including a setup video, broadcast backdrop or software demo.",
      },
    ],
  },
];

export default function FAQPage() {
  return (
    <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-12 text-neutral-950 sm:px-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-16 md:py-20 lg:px-10">
      <header>
        <div className="md:sticky md:top-28">
          <h1 className="max-w-[10ch] text-5xl font-semibold leading-[1.02] tracking-[-0.055em] lg:text-7xl">
            Frequently asked questions
          </h1>
          <nav aria-label="FAQ topics" className="mt-7 flex flex-wrap gap-2 md:mt-10 md:flex-col md:items-start md:gap-1">
            {topics.map((topic) => (
              <a key={topic.id} href={`#${topic.id}`} className="rounded-full border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 md:rounded-none md:border-0 md:px-0 md:text-base md:hover:bg-transparent md:hover:underline">
                {topic.title}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <div className="space-y-12 md:space-y-16">
        {topics.map((topic, index) => (
          <section key={topic.id} aria-labelledby={topic.id}>
            <h2 id={topic.id} className="mb-4 scroll-mt-28 text-2xl font-semibold tracking-tight sm:text-3xl">
              {topic.title}
            </h2>
            <div className="divide-y divide-neutral-200 border-y border-neutral-200">
              {topic.questions.map(({ question, answer }, row) => (
                <details key={question} open={index === 0 && row === 0} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-base font-medium hover:text-neutral-600 focus-visible:outline-offset-2 sm:text-lg [&::-webkit-details-marker]:hidden">
                    {question}
                    <Plus size={18} strokeWidth={1.5} aria-hidden="true" className="shrink-0 group-open:rotate-45 motion-safe:transition-transform" />
                  </summary>
                  <p className="max-w-prose pb-6 pr-6 text-base leading-7 text-neutral-600">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
