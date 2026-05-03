import { PageHeader } from "@/shared/components/PageHeader";

interface ComingSoonProps {
  title: string;
  description?: string;
}

export function ComingSoon({ title, description }: ComingSoonProps) {
  return (
    <section className="flex flex-col gap-6">
      <PageHeader
        title={title}
        description={description ?? "This section is under construction."}
      />
      <div className="flex min-h-[40vh] items-center justify-center rounded-lg border border-dashed border-border p-10 text-sm text-muted-foreground">
        Nothing here yet. Wire this page to the API by creating hooks in
        <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">api/</code>
        and a feature component in
        <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">components/</code>.
      </div>
    </section>
  );
}
