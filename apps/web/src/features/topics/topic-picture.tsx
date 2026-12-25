import { cn } from "../../lib/utils.ts";
import { pictureFiles } from "./pictures/files.ts";

export interface TopicPictureProps {
  /** The id of the Topic. */
  topic: string;
  /** The small drawing has fewer and larger shapes, for the lists. */
  drawing: "large" | "small";
  /** Its size and corners. */
  className: string;
}

/**
 * The picture of a Topic, which is only for the eye: the title beside it says what it shows. One file
 * holds both drawings, and the page gives it the colours of its theme. A Topic whose picture is not drawn
 * yet has a plain coloured square.
 */
export function TopicPicture({ topic, drawing, className }: TopicPictureProps) {
  const file = pictureFiles[topic];
  return (
    <svg
      aria-hidden="true"
      data-slot="topic-picture"
      className={cn("shrink-0", file === undefined && plainGround(topic), className)}
    >
      {file !== undefined && <use href={`${file}#${drawing}`} />}
    </svg>
  );
}

/** Whether the picture of a Topic or a Word Set is drawn. */
export function hasPicture(id: string): boolean {
  return pictureFiles[id] !== undefined;
}

function plainGround(topic: string): string {
  return plainGrounds.find(({ topics }) => topics.includes(topic))?.className ?? "bg-picture-blue";
}

/** Two Topics that follow each other in the list have different colours, also while some have no audio. */
const plainGrounds: readonly { className: string; topics: readonly string[] }[] = [
  {
    className: "bg-picture-leaf",
    topics: ["first-days", "fruit", "out-and-about", "plans"],
  },
  { className: "bg-picture-rose", topics: ["street-food", "colours-clothes", "muay-thai"] },
  { className: "bg-picture-lilac", topics: ["introducing-yourself", "about-me", "home"] },
];
