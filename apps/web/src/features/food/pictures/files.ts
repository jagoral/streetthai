/** Written by tools/food-art/app.py: the file of each dish that has a picture. */
import gaiYang from "./gai-yang.svg?url&no-inline";
import greenCurry from "./green-curry.svg?url&no-inline";
import khaoKaiJiao from "./khao-kai-jiao.svg?url&no-inline";
import khaoSoi from "./khao-soi.svg?url&no-inline";
import mangoStickyRice from "./mango-sticky-rice.svg?url&no-inline";
import padKraPao from "./pad-kra-pao.svg?url&no-inline";
import padSeeEw from "./pad-see-ew.svg?url&no-inline";
import padThai from "./pad-thai.svg?url&no-inline";
import panangCurry from "./panang-curry.svg?url&no-inline";
import somTam from "./som-tam.svg?url&no-inline";
import tomKhaGai from "./tom-kha-gai.svg?url&no-inline";
import tomYumGoong from "./tom-yum-goong.svg?url&no-inline";

export const dishPictureFiles: Readonly<Record<string, string>> = {
  "gai-yang": gaiYang,
  "green-curry": greenCurry,
  "khao-kai-jiao": khaoKaiJiao,
  "khao-soi": khaoSoi,
  "mango-sticky-rice": mangoStickyRice,
  "pad-kra-pao": padKraPao,
  "pad-see-ew": padSeeEw,
  "pad-thai": padThai,
  "panang-curry": panangCurry,
  "som-tam": somTam,
  "tom-kha-gai": tomKhaGai,
  "tom-yum-goong": tomYumGoong,
};
