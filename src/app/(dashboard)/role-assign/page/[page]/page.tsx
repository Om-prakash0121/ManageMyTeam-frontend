'use client';

import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { ManageRolesView } from '../../../../../modules/role-assign/ManageRolesView';

export default function RoleAssignPaginatedPage() {
  const params = useParams<{ page: string }>();
  const pageNum = Math.max(1, Number.parseInt(params?.page ?? '1', 10) || 1);

  return (
    <Suspense fallback={null}>
      <ManageRolesView currentPage={pageNum} basePath="/role-assign" />
    </Suspense>
  );
}
