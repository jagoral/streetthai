export const digitWords = ["", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"] as const;

export const tenWord = "สิบ";
export const twentyWord = "ยี่";
export const finalOneWord = "เอ็ด";
export const spokenOneWord = "นึง";
export const hundredWord = "ร้อย";
export const thousandWord = "พัน";

export const numeralWords: readonly string[] = [
  ...digitWords.filter((word) => word !== ""),
  tenWord,
  twentyWord,
  finalOneWord,
  spokenOneWord,
  hundredWord,
  thousandWord,
  "หมื่น",
  "แสน",
  "ล้าน",
  "ศูนย์",
  "ครึ่ง",
];
