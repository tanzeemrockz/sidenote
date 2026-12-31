import React from "react";

export default function BlurText({ text, className = "", delayStep = 45 }) {
  const words = text.split(" ");

  return (
    <span className={`blur-text ${className}`.trim()}>
      {words.map((word, index) => (
        <React.Fragment key={`${word}-${index}`}>
          <span
            className="blur-word"
            style={{ animationDelay: `${index * delayStep}ms` }}
          >
            {word}
          </span>
          {index < words.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </span>
  );
}
