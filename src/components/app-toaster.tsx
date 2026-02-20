"use client";

import { Toaster } from "react-hot-toast";

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      gutter={12}
      toastOptions={{
        duration: 4200,
        style: {
          borderRadius: "14px",
          border: "1px solid var(--border)",
          background: "var(--card)",
          color: "var(--card-foreground)",
          boxShadow: "0 14px 28px rgba(0, 0, 0, 0.16)",
        },
      }}
    />
  );
}

