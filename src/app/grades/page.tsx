import { PageHeader } from "@/components/ui";
import { GradesView } from "@/components/taxonomy";
import { getTaxonomy } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function GradesPage() {
  const taxonomy = await getTaxonomy();
  return (
    <div>
      <PageHeader
        title="الصفوف الدراسية"
        subtitle="إضافة وتعديل وحذف الصفوف وربطها بالمرحلة التعليمية، مع عرض عدد المواد لكل صف."
        icon="grade"
      />
      <GradesView taxonomy={taxonomy} />
    </div>
  );
}
