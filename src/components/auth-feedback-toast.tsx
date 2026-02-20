"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";

export function AuthFeedbackToast() {
  const searchParams = useSearchParams();
  const lastShown = useRef<string>("");
  const message = searchParams.get("message");

  useEffect(() => {
    if (!message || message === lastShown.current) {
      return;
    }

    lastShown.current = message;
    toast(message, { id: "auth-feedback" });
  }, [message]);

  return null;
}

