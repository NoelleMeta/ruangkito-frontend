import React from "react";
import "./Toast.css";

export default function Toast({ visible, message, type = "success" }) {
  if (!visible) return null;
  return (
    <div className={`toast ${type}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}
