"use client";

import React from "react";

export function AdminShell({
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
