/** Written by tools/food-art/app.py: the file of each dish that has a picture, and of each plate that follows the order. */
import boatNoodles from "./boat-noodles.svg?url&no-inline";
import gaiYang from "./gai-yang.svg?url&no-inline";
import greenCurry from "./green-curry.svg?url&no-inline";
import hoiTod from "./hoi-tod.svg?url&no-inline";
import joke from "./joke.svg?url&no-inline";
import kanaMooKrob from "./kana-moo-krob.svg?url&no-inline";
import khaoKaiJiao from "./khao-kai-jiao.svg?url&no-inline";
import khaoKhaMoo from "./khao-kha-moo.svg?url&no-inline";
import khaoManGai from "./khao-man-gai.svg?url&no-inline";
import khaoMokGai from "./khao-mok-gai.svg?url&no-inline";
import khaoPad from "./khao-pad.svg?url&no-inline";
import khaoSoi from "./khao-soi.svg?url&no-inline";
import larbMoo from "./larb-moo.svg?url&no-inline";
import mangoSmoothie from "./mango-smoothie.svg?url&no-inline";
import mangoStickyRice from "./mango-sticky-rice.svg?url&no-inline";
import massamanCurry from "./massaman-curry.svg?url&no-inline";
import mooPing from "./moo-ping.svg?url&no-inline";
import namTokMoo from "./nam-tok-moo.svg?url&no-inline";
import padKraPao from "./pad-kra-pao.svg?url&no-inline";
import padPakBoong from "./pad-pak-boong.svg?url&no-inline";
import padSeeEw from "./pad-see-ew.svg?url&no-inline";
import padThai from "./pad-thai.svg?url&no-inline";
import panangCurry from "./panang-curry.svg?url&no-inline";
import saiKrokIsan from "./sai-krok-isan.svg?url&no-inline";
import somTam from "./som-tam.svg?url&no-inline";
import stickyRice from "./sticky-rice.svg?url&no-inline";
import thaiIcedTea from "./thai-iced-tea.svg?url&no-inline";
import tomKhaGai from "./tom-kha-gai.svg?url&no-inline";
import tomYumGoong from "./tom-yum-goong.svg?url&no-inline";
import tomYumNoodles from "./tom-yum-noodles.svg?url&no-inline";
import padKraPaoLayers from "./pad-kra-pao-layers.svg?url&no-inline";
import padThaiLayers from "./pad-thai-layers.svg?url&no-inline";
import somTamLayers from "./som-tam-layers.svg?url&no-inline";
import padKraPaoBeefLayers from "./pad-kra-pao-beef-layers.svg?url&no-inline";
import padKraPaoChickenLayers from "./pad-kra-pao-chicken-layers.svg?url&no-inline";
import padKraPaoCrispyPorkLayers from "./pad-kra-pao-crispy-pork-layers.svg?url&no-inline";
import padKraPaoShrimpLayers from "./pad-kra-pao-shrimp-layers.svg?url&no-inline";
import padKraPaoBeefLessRiceLayers from "./pad-kra-pao-beef-less-rice-layers.svg?url&no-inline";
import padKraPaoBeefLessRiceMoreLayers from "./pad-kra-pao-beef-less-rice-more-layers.svg?url&no-inline";
import padKraPaoBeefMoreLayers from "./pad-kra-pao-beef-more-layers.svg?url&no-inline";
import padKraPaoChickenLessRiceLayers from "./pad-kra-pao-chicken-less-rice-layers.svg?url&no-inline";
import padKraPaoChickenLessRiceMoreLayers from "./pad-kra-pao-chicken-less-rice-more-layers.svg?url&no-inline";
import padKraPaoChickenMoreLayers from "./pad-kra-pao-chicken-more-layers.svg?url&no-inline";
import padKraPaoCrispyPorkLessRiceLayers from "./pad-kra-pao-crispy-pork-less-rice-layers.svg?url&no-inline";
import padKraPaoCrispyPorkLessRiceMoreLayers from "./pad-kra-pao-crispy-pork-less-rice-more-layers.svg?url&no-inline";
import padKraPaoCrispyPorkMoreLayers from "./pad-kra-pao-crispy-pork-more-layers.svg?url&no-inline";
import padKraPaoLessRiceLayers from "./pad-kra-pao-less-rice-layers.svg?url&no-inline";
import padKraPaoLessRiceMoreLayers from "./pad-kra-pao-less-rice-more-layers.svg?url&no-inline";
import padKraPaoMoreLayers from "./pad-kra-pao-more-layers.svg?url&no-inline";
import padKraPaoShrimpLessRiceLayers from "./pad-kra-pao-shrimp-less-rice-layers.svg?url&no-inline";
import padKraPaoShrimpLessRiceMoreLayers from "./pad-kra-pao-shrimp-less-rice-more-layers.svg?url&no-inline";
import padKraPaoShrimpMoreLayers from "./pad-kra-pao-shrimp-more-layers.svg?url&no-inline";
import padThaiFewerLayers from "./pad-thai-fewer-layers.svg?url&no-inline";
import padThaiFewerMoreLayers from "./pad-thai-fewer-more-layers.svg?url&no-inline";
import padThaiMoreLayers from "./pad-thai-more-layers.svg?url&no-inline";

export const dishPictureFiles: Readonly<Record<string, string>> = {
  "boat-noodles": boatNoodles,
  "gai-yang": gaiYang,
  "green-curry": greenCurry,
  "hoi-tod": hoiTod,
  joke: joke,
  "kana-moo-krob": kanaMooKrob,
  "khao-kai-jiao": khaoKaiJiao,
  "khao-kha-moo": khaoKhaMoo,
  "khao-man-gai": khaoManGai,
  "khao-mok-gai": khaoMokGai,
  "khao-pad": khaoPad,
  "khao-soi": khaoSoi,
  "larb-moo": larbMoo,
  "mango-smoothie": mangoSmoothie,
  "mango-sticky-rice": mangoStickyRice,
  "massaman-curry": massamanCurry,
  "moo-ping": mooPing,
  "nam-tok-moo": namTokMoo,
  "pad-kra-pao": padKraPao,
  "pad-pak-boong": padPakBoong,
  "pad-see-ew": padSeeEw,
  "pad-thai": padThai,
  "panang-curry": panangCurry,
  "sai-krok-isan": saiKrokIsan,
  "som-tam": somTam,
  "sticky-rice": stickyRice,
  "thai-iced-tea": thaiIcedTea,
  "tom-kha-gai": tomKhaGai,
  "tom-yum-goong": tomYumGoong,
  "tom-yum-noodles": tomYumNoodles,
};

export const livingPlateFiles: Readonly<Record<string, string>> = {
  "pad-kra-pao": padKraPaoLayers,
  "pad-thai": padThaiLayers,
  "som-tam": somTamLayers,
};

/** The plates of a dish with its other meats. The one above shows the usual meat. */
export const meatPlateFiles: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "pad-kra-pao": {
    beef: padKraPaoBeefLayers,
    chicken: padKraPaoChickenLayers,
    "crispy-pork": padKraPaoCrispyPorkLayers,
    shrimp: padKraPaoShrimpLayers,
  },
};

/** The plates of a dish with other portions, by its meat, when it is not the usual one, and the portions. */
export const portionPlateFiles: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "pad-kra-pao": {
    "less-rice": padKraPaoLessRiceLayers,
    more: padKraPaoMoreLayers,
    "less-rice more": padKraPaoLessRiceMoreLayers,
    "chicken less-rice": padKraPaoChickenLessRiceLayers,
    "chicken more": padKraPaoChickenMoreLayers,
    "chicken less-rice more": padKraPaoChickenLessRiceMoreLayers,
    "crispy-pork less-rice": padKraPaoCrispyPorkLessRiceLayers,
    "crispy-pork more": padKraPaoCrispyPorkMoreLayers,
    "crispy-pork less-rice more": padKraPaoCrispyPorkLessRiceMoreLayers,
    "beef less-rice": padKraPaoBeefLessRiceLayers,
    "beef more": padKraPaoBeefMoreLayers,
    "beef less-rice more": padKraPaoBeefLessRiceMoreLayers,
    "shrimp less-rice": padKraPaoShrimpLessRiceLayers,
    "shrimp more": padKraPaoShrimpMoreLayers,
    "shrimp less-rice more": padKraPaoShrimpLessRiceMoreLayers,
  },
  "pad-thai": {
    fewer: padThaiFewerLayers,
    more: padThaiMoreLayers,
    "fewer more": padThaiFewerMoreLayers,
  },
};
