import { Suspense } from 'react';
import { ManageRolesView } from '../../../modules/role-assign/ManageRolesView';

export default function ManageRolesPage() {
  return (
    <Suspense fallback={null}>
      <ManageRolesView currentPage={1} basePath="/manage-roles" />
    </Suspense>
  );
}
