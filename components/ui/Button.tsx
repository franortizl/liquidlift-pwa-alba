"use client";

import React from "react";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solid" | "ghost";
  size?: "sm" | "md" | "lg";
};

export function Button({ variant = "solid", size = "md", className = "", ...props }: Props) {
  return (
    <button
      {...props}
      className={[
        "btn",
        variant === "ghost" ? "btnGhost" : "btnSolid",
        size === "sm" ? "btnSm" : size === "lg" ? "btnLg" : "btnMd",
        className,
      ].join(" ")}
    />
  );
}
