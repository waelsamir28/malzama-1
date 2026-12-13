import { PageHeader } from "@/components/ui";
import { SubjectsView } from "@/components/taxonomy";
import { getTaxonomy } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function SubjectsPage() {
  const taxonomy = await getTaxonomy();
  return (
    <div>
      <PageHeader
        title="المواد الدراسية"
        subtitle="إدارة المواد وربطها بالصفوف الدراسية؛ تُستخدم لتنظيم رفوف المكتبة الرقمية."
        icon="subject"
      />
      <SubjectsView taxonomy={taxonomy} />
    </div>
  );
}
