"use client";

import { useEffect } from "react";
import { writeBag } from "@/lib/bag";

export function ClearBagOnPaid() {
  useEffect(() => {
    writeBag([]);
  }, []);
  return null;
}
