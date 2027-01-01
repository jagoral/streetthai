import styles from "./talk.css?inline";

/** The styles of a talk. They come with the page that holds one, so no other page loads them. */
export function TalkStyles() {
  return (
    <style href="talk" precedence="talk">
      {styles}
    </style>
  );
}
