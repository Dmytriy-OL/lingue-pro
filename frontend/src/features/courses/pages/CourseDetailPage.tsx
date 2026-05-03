import { useParams } from "react-router-dom";

import { ComingSoon } from "@/shared/components/ComingSoon";

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <ComingSoon
      title={`Course #${id}`}
      description="Detailed view for a single course."
    />
  );
}
