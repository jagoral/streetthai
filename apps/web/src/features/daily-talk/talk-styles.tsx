import styles from "./talk.css?inline";

export function TalkStyles() {
  return (
    <style href="talk" precedence="talk">
      {styles}
    </style>
  );
}
