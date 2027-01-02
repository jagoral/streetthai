import { useNavigate } from "@tanstack/react-router";
import { where } from "../three-places/where.ts";
import { deskInPage, FirstPicture, type FirstPictureProps } from "./first-picture.tsx";
import { scenes, type FirstScene } from "./first-scene.ts";
import { newHere } from "./new-here.ts";
import { talkChange } from "./talk-change.ts";
import { TodayView, type TodayViewProps } from "./today-view.tsx";

export interface TodayFirstProps
  extends Pick<TodayViewProps, "early">, Pick<FirstPictureProps, "drawn"> {
  /** Missing for somebody quite new, whose page is whole already. */
  scene: FirstScene | undefined;
  /** It is the page from the server, which `SceneShown` changes for everybody else. Nobody can start from it yet. */
  isFromServer?: boolean;
}

/** *Today* until its code and what the phone knows are there. */
export function TodayFirst({ scene, drawn, early, isFromServer = false }: TodayFirstProps) {
  const navigate = useNavigate();
  return (
    <TodayView
      shown={scene === undefined ? newHere : undefined}
      waits={scene}
      picture={
        <FirstPicture scene={scene ?? scenes.newHere} drawn={isFromServer ? deskInPage : drawn} />
      }
      ground={(scene ?? scenes.newHere).ground}
      isFromServer={isFromServer}
      onStart={() => void navigate({ to: where.start, viewTransition: talkChange })}
      early={early}
    />
  );
}
