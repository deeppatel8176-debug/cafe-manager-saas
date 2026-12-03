import React from 'react';
import { AdminShell } from '@/components/layout/admin-shell';

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
