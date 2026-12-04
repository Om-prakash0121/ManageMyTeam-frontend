import { Suspense } from 'react';
import { ManageRolesView } from '../../../modules/role-assign/ManageRolesView';

export default function RoleAssignPage() {
  return (
    <Suspense fallback={null}>
      <ManageRolesView currentPage={1} basePath="/role-assign" />
    </Suspense>
  );
}
