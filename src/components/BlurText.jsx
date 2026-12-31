import React from "react";

export default function BlurText({ text, className = "", delayStep = 45 }) {
  const words = text.split(" ");

  return (
    <span className={`blur-text ${className}`.trim()}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="blur-word"
          style={{ animationDelay: `${index * delayStep}ms` }}
        >
          {word}
          {index < words.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}
