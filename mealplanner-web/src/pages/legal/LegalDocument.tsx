import { useEffect, type ReactNode } from "react";

export type LegalSection = {
    id: string;
    title: string;
    content: ReactNode;
};

type LegalDocumentProps = {
    title: string;
    lastUpdated: string;
    introduction: string;
    sections: readonly LegalSection[];
};

// Styles the plain tags inside a section, so the page files hold text rather than classes.
const sectionContentClassName =
    "mt-3 flex flex-col gap-4 leading-relaxed [&_a]:rounded [&_a]:font-medium [&_a]:text-primary-strong [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:decoration-2 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-ring [&_li]:pl-1 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5 [&_ul]:marker:text-primary";

/** A short legal text: title, introduction and sections. */
export function LegalDocument({ title, lastUpdated, introduction, sections }: LegalDocumentProps) {
    // The router keeps the old scroll position, and a footer link is clicked from the bottom of a page.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <article className="mx-auto flex w-full max-w-prose flex-col gap-10 pb-12">
            <header>
                <h1 className="text-4xl font-bold tracking-tight text-balance">{title}</h1>
                <p className="mt-3 text-sm text-muted-foreground">Last updated {lastUpdated}</p>
                <p className="mt-6 text-lg leading-relaxed text-pretty">{introduction}</p>
            </header>

            {sections.map(({ id, title: sectionTitle, content }) => (
                <section key={id} aria-labelledby={id}>
                    <h2 id={id} className="text-xl font-bold tracking-tight">
                        {sectionTitle}
                    </h2>
                    <div className={sectionContentClassName}>{content}</div>
                </section>
            ))}
        </article>
    );
}
