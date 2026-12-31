"use client";
import { cardLinks } from "@/lib/shareLinks";
import { memo } from "react";
import { Card } from "@/components/Card";
import { signature } from "@/lib/greetingThemes";

const CelebrationCard = memo(function CelebrationCard({
  name,
  sign,
}: {
  name: string;
  sign: (name: string) => void;
}) {
  return (
    <>
      <label>
        Sign your card <span>(optional)</span>
        <input
          type="text"
          autoComplete="off"
          placeholder="Your name"
          maxLength={32}
          value={name}
          onChange={(e) => sign(e.target.value)}
        />
      </label>
      <Card
        shareLink={cardLinks.midnight}
        title="Happy New Year 2027!"
        paper={signature}
        artwork="/sky.webp"
        body="Sending you a little midnight magic. May this be the year we make more memories together."
        foot={name.trim() ? "With love, " + name.trim() : "HELLO 2027"}
      />
    </>
  );
});

export default CelebrationCard;
