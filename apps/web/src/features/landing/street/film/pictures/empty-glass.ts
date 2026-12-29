import { iceCube } from "../../tea-glass.ts";
import { moved, oval, shape, stroke } from "../drawing.ts";

export function drawEmptyGlass(): string {
  return `${oval({ x: 58, y: 184, wide: 44, high: 3 }, "#dbe2ef")}${shape("M12 30H108L96 176C95 184 90 187 82 187H38C30 187 25 184 24 176Z", "#eef3f9")}${shape("M14.5 30H105.5L93.6 173C93 180 88 183 81 183H39C32 183 27 180 26.4 173Z", "#ffffff")}${shape("M96 30H105.5L93.6 173L89 177Z", "#e6ecf5")}${shape("M99 -8L106 -8L91 176L84 176Z", "#dbe2ef")}${shape("M103.5 -8L106 -8L91 176L88.5 176Z", "#c3cfe0")}${shape("M25.6 163C40 159 52 166 66 162S88 161 94.4 164L93.6 173C93 180 88 183 81 183H39C32 183 27 180 26.4 173Z", "#f3c194")}${moved("translate(46 158) rotate(-12)", iceCube(17))}${stroke("M12 30L24 176C25 184 30 187 38 187H82C90 187 95 184 96 176L108 30", "#a9bad3", 1.2)}${stroke("M12 30H108", "#8fa3c0", 4.4)}${stroke("M19 40L31 168", "#eef3f9", 3)}`;
}
