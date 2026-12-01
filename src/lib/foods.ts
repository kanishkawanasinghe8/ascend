/**
 * Typical nutrition per 100 g of food as eaten (cooked where it is usually cooked).
 * Values are rounded averages from common food tables; home recipes vary.
 * [name, kcal, protein g, carbs g, fat g, words that identify it]
 */
type Row = [string, number, number, number, number, string[]];

const TABLE: Row[] = [
  // Rice and Sri Lankan staples
  ["White rice, cooked", 130, 2.7, 28, 0.3, ["rice", "white rice", "samba", "nadu", "basmati", "bath"]],
  ["Red rice, cooked", 120, 2.6, 25, 0.9, ["red rice", "brown rice", "kekulu"]],
  ["Fried rice", 170, 4.5, 25, 6, ["fried rice"]],
  ["Chicken biryani", 190, 8, 25, 7, ["biryani", "buriyani", "biriyani"]],
  ["Milk rice (kiribath)", 170, 3, 28, 5, ["kiribath", "milk rice"]],
  ["String hoppers", 145, 2.5, 32, 0.5, ["string hopper", "idiyappam", "indiappa"]],
  ["Hoppers", 200, 3.5, 36, 4.5, ["hopper", "appa", "appam"]],
  ["Egg hopper", 210, 7, 25, 9, ["egg hopper", "biththara appa"]],
  ["Pittu", 220, 3.5, 38, 6, ["pittu", "puttu"]],
  ["Pol roti", 300, 6, 40, 13, ["pol roti", "coconut roti", "roti"]],
  ["Kottu roti", 190, 8, 22, 8, ["kottu"]],
  ["Godamba roti / paratha", 320, 7, 45, 13, ["godamba", "paratha", "parotta"]],
  ["Chapati", 300, 10, 46, 8, ["chapati", "chapathi"]],
  ["Dosa", 165, 4, 29, 3.7, ["dosa", "thosai"]],
  ["Idli", 130, 4, 27, 0.5, ["idli", "iddly"]],
  ["Parippu vadai", 320, 12, 30, 17, ["vadai", "wade", "vada"]],
  ["Bread, white", 265, 9, 49, 3.2, ["bread", "white bread", "paan"]],
  ["Bread, wholemeal", 250, 12, 43, 3.5, ["wholemeal", "whole wheat bread", "brown bread", "atta bread"]],
  ["Noodles, cooked", 138, 4.5, 25, 2, ["noodles"]],
  ["Pasta, cooked", 158, 5.8, 31, 0.9, ["pasta", "spaghetti", "macaroni"]],
  ["Oats, dry", 389, 17, 66, 7, ["oats", "oatmeal"]],
  ["Porridge (oats with water)", 71, 2.5, 12, 1.5, ["porridge", "kenda"]],
  // Pulses and plant protein
  ["Dhal curry", 120, 6, 14, 4.5, ["dhal", "dal", "parippu", "lentil curry"]],
  ["Lentils, boiled", 116, 9, 20, 0.4, ["lentils", "masoor"]],
  ["Chickpeas, boiled", 164, 8.9, 27, 2.6, ["chickpea", "kadala", "chana"]],
  ["Green gram, boiled", 105, 7, 19, 0.4, ["green gram", "mung", "moong", "mung ata"]],
  ["Kidney beans, boiled", 127, 8.7, 23, 0.5, ["kidney bean", "rajma"]],
  ["Soya meat, dry", 345, 52, 30, 1, ["soya meat", "soya chunks", "soy chunks", "tvp"]],
  ["Soya curry", 120, 12, 8, 4.5, ["soya curry"]],
  ["Tofu", 76, 8, 1.9, 4.8, ["tofu"]],
  ["Peanuts", 567, 26, 16, 49, ["peanut", "groundnut", "rata kaju"]],
  ["Peanut butter", 588, 25, 20, 50, ["peanut butter"]],
  ["Cashews", 553, 18, 30, 44, ["cashew", "kaju"]],
  ["Almonds", 579, 21, 22, 50, ["almond"]],
  // Meat, fish, eggs
  ["Chicken breast, cooked", 165, 31, 0, 3.6, ["chicken breast", "grilled chicken", "boiled chicken"]],
  ["Chicken thigh, cooked", 209, 26, 0, 10.9, ["chicken thigh", "chicken leg", "drumstick"]],
  ["Chicken curry", 180, 17, 4, 11, ["chicken curry", "chicken"]],
  ["Fried chicken", 260, 20, 10, 15, ["fried chicken", "devilled chicken", "chicken devil", "kfc"]],
  ["Fish curry", 130, 16, 3, 6, ["fish curry", "fish", "malu"]],
  ["Fried fish", 230, 20, 6, 14, ["fried fish", "fish fry", "malu baduma"]],
  ["Tuna", 130, 28, 0, 1.3, ["tuna", "kelawalla", "balaya"]],
  ["Salmon, cooked", 206, 22, 0, 12, ["salmon"]],
  ["Sardines / salaya", 208, 25, 0, 11, ["sardine", "salaya", "mackerel", "canned fish", "tin fish"]],
  ["Dried fish (karawala)", 290, 60, 0, 4, ["dried fish", "karawala", "dry fish"]],
  ["Sprats, fried (haal masso)", 350, 45, 5, 17, ["sprats", "haal masso", "halmasso", "nethili"]],
  ["Prawns, cooked", 99, 24, 0.2, 0.3, ["prawn", "shrimp", "isso"]],
  ["Cuttlefish / squid, cooked", 150, 25, 3, 3, ["cuttlefish", "squid", "dallo"]],
  ["Beef curry", 220, 20, 4, 14, ["beef"]],
  ["Pork, cooked", 242, 27, 0, 14, ["pork"]],
  ["Mutton curry", 230, 20, 4, 15, ["mutton", "goat", "lamb"]],
  ["Egg, boiled", 155, 13, 1.1, 11, ["egg", "boiled egg", "eggs"]],
  ["Egg, fried", 196, 13.6, 0.8, 15, ["fried egg"]],
  ["Omelette", 154, 11, 0.6, 12, ["omelette", "omelet"]],
  ["Egg white", 52, 11, 0.7, 0.2, ["egg white"]],
  // Dairy
  ["Milk, full cream", 61, 3.2, 4.8, 3.3, ["milk", "full cream milk", "fresh milk"]],
  ["Milk, low fat", 42, 3.4, 5, 1, ["low fat milk", "skim milk", "non fat milk"]],
  ["Buffalo curd", 100, 4.5, 5, 7, ["curd", "meekiri", "buffalo curd"]],
  ["Yoghurt", 61, 3.5, 4.7, 3.3, ["yoghurt", "yogurt"]],
  ["Greek yoghurt", 97, 9, 4, 5, ["greek yoghurt", "greek yogurt"]],
  ["Cheese", 403, 25, 1.3, 33, ["cheese", "cheddar"]],
  ["Paneer", 265, 18, 1.2, 21, ["paneer"]],
  ["Whey protein powder", 400, 80, 8, 6, ["whey", "protein powder", "isolate"]],
  // Vegetables
  ["Vegetable curry", 70, 2, 8, 3.5, ["vegetable curry", "veg curry", "beans curry", "pumpkin curry", "carrot curry"]],
  ["Green leaves (mallum)", 60, 3, 6, 3, ["mallum", "gotukola", "kankun", "spinach", "greens"]],
  ["Salad", 20, 1, 4, 0.2, ["salad", "cucumber", "tomato", "lettuce"]],
  ["Potato, boiled", 87, 1.9, 20, 0.1, ["potato", "boiled potato"]],
  ["Potato curry", 110, 2, 15, 5, ["potato curry", "ala curry"]],
  ["French fries", 312, 3.4, 41, 15, ["fries", "chips", "french fries"]],
  ["Sweet potato, boiled", 86, 1.6, 20, 0.1, ["sweet potato", "bathala"]],
  ["Manioc, boiled", 150, 1.4, 36, 0.3, ["manioc", "cassava", "manyokka"]],
  ["Jackfruit curry", 110, 2, 18, 4, ["jackfruit curry", "polos", "kos"]],
  ["Coconut sambol", 280, 3, 12, 25, ["sambol", "pol sambol", "coconut sambol"]],
  ["Coconut, grated", 354, 3.3, 15, 33, ["grated coconut", "coconut"]],
  ["Coconut milk", 230, 2.3, 6, 24, ["coconut milk", "kiri"]],
  // Fruit
  ["Banana", 89, 1.1, 23, 0.3, ["banana", "kesel"]],
  ["Apple", 52, 0.3, 14, 0.2, ["apple"]],
  ["Mango", 60, 0.8, 15, 0.4, ["mango", "amba"]],
  ["Papaya", 43, 0.5, 11, 0.3, ["papaya", "papol"]],
  ["Pineapple", 50, 0.5, 13, 0.1, ["pineapple", "annasi"]],
  ["Orange", 47, 0.9, 12, 0.1, ["orange"]],
  ["Watermelon", 30, 0.6, 8, 0.2, ["watermelon"]],
  ["Avocado", 160, 2, 9, 15, ["avocado", "butter fruit"]],
  ["Dates", 282, 2.5, 75, 0.4, ["dates"]],
  ["Ripe jackfruit", 95, 1.7, 23, 0.6, ["jackfruit"]],
  // Snacks, drinks, extras
  ["Sugar", 387, 0, 100, 0, ["sugar"]],
  ["Honey", 304, 0.3, 82, 0, ["honey"]],
  ["Biscuits", 440, 9, 68, 14, ["biscuit", "cream cracker", "cracker", "marie"]],
  ["Chocolate", 546, 4.9, 61, 31, ["chocolate"]],
  ["Tea with milk and sugar", 40, 1, 6, 1.2, ["milk tea", "kiri thea", "tea"]],
  ["Coffee with milk and sugar", 45, 1.2, 6.5, 1.5, ["coffee", "nescafe", "latte"]],
  ["Soft drink", 42, 0, 10.6, 0, ["soft drink", "coke", "cola", "soda", "pepsi", "sprite"]],
  ["Fruit juice", 45, 0.5, 10, 0.1, ["juice"]],
  ["Butter", 717, 0.9, 0.1, 81, ["butter"]],
  ["Cooking oil", 884, 0, 0, 100, ["oil", "coconut oil", "olive oil"]],
  ["Ghee", 900, 0, 0, 100, ["ghee"]],
  ["Pizza", 266, 11, 33, 10, ["pizza"]],
  ["Burger", 250, 13, 24, 11, ["burger"]],
  ["Roll / patty (short eats)", 280, 7, 30, 15, ["roll", "patty", "patties", "samosa", "cutlet", "short eat"]],
];

export type Per100 = { name: string; kcal: number; protein: number; carbs: number; fat: number };

const clean = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();

/** Best match from the built-in table: the longest identifying phrase found in the name wins. */
export function lookupFood(name: string): Per100 | null {
  const text = ` ${clean(name)} `;
  let best: { row: Row; len: number } | null = null;
  for (const row of TABLE) {
    for (const word of row[5]) {
      const w = clean(word);
      const hit = text.includes(` ${w} `) || text.includes(` ${w}s `) || text.includes(` ${w}es `);
      if (hit && (!best || w.length > best.len)) best = { row, len: w.length };
    }
  }
  if (!best) return null;
  const [n, kcal, protein, carbs, fat] = best.row;
  return { name: n, kcal, protein, carbs, fat };
}

export function scale(per: Per100, grams: number) {
  const f = grams / 100;
  const r = (n: number, d = 1) => Math.round(n * f * 10 ** d) / 10 ** d;
  return { calories: Math.round(per.kcal * f), protein_g: r(per.protein), carbs_g: r(per.carbs), fat_g: r(per.fat) };
}
