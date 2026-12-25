import { useListCatalogCategories } from "@isg/api-client";
import { useMemo, useState } from "react";

import { ChoiceField, type Choice } from "@/components/choice-field";
import { tr } from "@/messages/tr";

type Props = {
  value?: Choice;
  onChange: (choice: Choice | undefined) => void;
  label?: string;
  placeholder?: string;
};

const lower = (text: string) => text.toLocaleLowerCase("tr");

/** Picks a report or work order category, sub-categories listed under their main one. */
export function CategoryField({ label, placeholder, ...props }: Props) {
  const t = tr.report.details;
  const [query, setQuery] = useState("");
  const { data, isPending, isError, refetch } = useListCatalogCategories({
    query: { staleTime: 10 * 60_000 },
  });
  // Each main category followed by its own, which carry its name below theirs.
  const all = useMemo(() => {
    const categories = data?.data ?? [];
    return categories
      .filter((c) => !c.parentId)
      .flatMap((root) => [root, ...categories.filter((c) => c.parentId === root.id)])
      .map((c): Choice => ({
        id: c.id ?? "",
        title: c.name ?? "",
        subtitle: categories.find((parent) => parent.id === c.parentId)?.name,
      }));
  }, [data]);
  const wanted = lower(query.trim());
  return (
    <ChoiceField
      {...props}
      label={label ?? t.category}
      placeholder={placeholder ?? t.noCategory}
      searchLabel={t.categorySearch}
      query={query}
      onQuery={setQuery}
      choices={all.filter((c) => lower(`${c.title} ${c.subtitle ?? ""}`).includes(wanted))}
      emptyText={isPending ? tr.lists.loading : t.noMatch}
      onRetry={isError ? () => void refetch() : undefined}
    />
  );
}
