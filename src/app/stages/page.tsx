import { PageHeader } from "@/components/ui";
import { StagesView } from "@/components/taxonomy";
import { getTaxonomy } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function StagesPage() {
  const taxonomy = await getTaxonomy();
  return (
    <div>
      <PageHeader
        title="المراحل التعليمية"
        subtitle="إدارة المراحل الكاملة: ابتدائي، إعدادي، ثانوي، وأي مراحل إضافية. كل الصفوف والمواد مرتبطة بها."
        icon="stage"
      />
      <StagesView taxonomy={taxonomy} />
    </div>
  );
}
