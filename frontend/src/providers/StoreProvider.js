"use client";

import { useRef } from "react";
import { Provider } from "react-redux";
import { makeStore } from "../store";

export default function StoreProvider({ children }) {
  const storeRef = useRef(null);
  if (!storeRef.current) {
    // Create the store instance once per client lifecycle to avoid re-creation on renders
    storeRef.current = makeStore();
  }

  return <Provider store={storeRef.current}>{children}</Provider>;
}

