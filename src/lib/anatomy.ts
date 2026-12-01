import type { Muscle } from "./muscles";

/**
 * Hand-drawn front and back muscle map. Each figure is 200 x 450 units, centred on x = 100.
 * Paths describe the figure's left half; the right half is mirrored.
 */
export const SILHOUETTE = [
  // head and neck
  "M100 8 C114 8 124 20 124 36 C124 52 116 62 108 66 L110 80 L90 80 L92 66 C84 62 76 52 76 36 C76 20 86 8 100 8 Z",
  // torso
  "M100 76 C86 77 72 80 62 85 C51 91 49 106 51 126 C53 152 57 182 61 212 C57 228 53 244 53 258 L100 272 Z",
  // arm
  "M64 86 C46 84 35 97 35 117 C33 141 33 166 37 187 C33 210 31 236 35 256 C33 268 35 282 43 290 C50 288 52 276 50 260 C54 238 60 212 58 190 C61 168 61 146 59 126 Z",
  // leg
  "M54 248 C49 290 51 330 57 347 C53 373 55 401 61 422 C57 431 60 438 73 438 C79 433 79 425 77 419 C81 397 83 373 81 351 C89 330 97 300 99 266 Z",
];

/** A shape lights up as brightly as the most-worked muscle it stands for. */
type Shape = { muscle: Muscle | Muscle[]; d: string };

export const musclesOf = (s: Shape) => (Array.isArray(s.muscle) ? s.muscle : [s.muscle]);

export const FRONT: Shape[] = [
  { muscle: "traps", d: "M91 70 C86 79 76 84 66 87 C74 90 83 90 90 87 C93 83 94 77 91 70 Z" },
  { muscle: ["front_delts", "side_delts"], d: "M64 88 C51 87 41 96 39 112 C38 122 40 131 43 137 C49 129 55 119 60 109 C63 101 66 94 70 90 Z" },
  { muscle: "chest", d: "M98 92 C87 89 74 91 66 98 C59 106 58 121 63 131 C72 140 88 141 98 134 Z" },
  { muscle: "biceps", d: "M44 139 C40 151 40 168 43 182 C46 189 53 188 55 180 C58 165 58 149 57 137 C53 132 47 133 44 139 Z" },
  { muscle: "forearms", d: "M41 191 C36 207 35 230 39 252 L47 254 C53 236 57 214 56 194 C52 187 45 186 41 191 Z" },
  { muscle: "obliques", d: "M63 138 C60 160 63 190 69 214 C75 212 81 206 84 198 L85 147 C79 141 71 137 63 138 Z" },
  { muscle: "abs", d: "M87 143 L98 143 L98 162 L87 162 C86 155 86 149 87 143 Z" },
  { muscle: "abs", d: "M87 166 L98 166 L98 184 L86 184 C86 178 86 172 87 166 Z" },
  { muscle: "abs", d: "M86 188 L98 188 L98 206 L87 206 C86 200 86 194 86 188 Z" },
  { muscle: "abs", d: "M87 210 L98 210 L98 240 C93 236 89 226 87 210 Z" },
  { muscle: "quads", d: "M57 252 C51 282 52 316 60 340 C68 346 80 346 86 338 C91 312 92 283 89 259 C79 253 67 250 57 252 Z" },
  { muscle: "adductors", d: "M92 260 C96 271 98 286 96 303 C92 293 90 277 91 262 Z" },
  { muscle: "calves", d: "M59 353 C54 372 56 396 63 414 L71 414 C75 396 77 372 73 352 C68 349 63 349 59 353 Z" },
];

export const BACK: Shape[] = [
  { muscle: ["rear_delts", "side_delts"], d: "M64 88 C51 87 41 96 39 112 C38 122 40 131 43 137 C49 129 55 119 60 109 C63 101 66 94 70 90 Z" },
  { muscle: "upper_back", d: "M62 104 C59 113 61 121 66 124 C73 118 78 111 79 105 C73 100 67 100 62 104 Z" },
  { muscle: "lats", d: "M65 124 C58 138 58 158 64 176 C72 188 85 194 98 196 L98 162 C88 150 77 136 65 124 Z" },
  { muscle: "traps", d: "M100 64 C93 75 81 83 66 88 C78 97 91 116 100 154 Z" },
  { muscle: "triceps", d: "M43 139 C39 152 40 170 44 184 C48 190 54 188 56 180 C59 165 58 148 56 136 C52 131 46 133 43 139 Z" },
  { muscle: "forearms", d: "M41 191 C36 207 35 230 39 252 L47 254 C53 236 57 214 56 194 C52 187 45 186 41 191 Z" },
  { muscle: "lower_back", d: "M98 199 C90 199 84 203 83 210 C84 218 89 225 98 228 Z" },
  { muscle: "glutes", d: "M98 232 C84 228 65 232 57 248 C53 266 61 282 76 287 C88 289 96 283 98 272 Z" },
  { muscle: "hamstrings", d: "M60 292 C56 313 57 333 64 344 C72 349 84 349 91 344 C95 325 96 305 94 291 C84 295 70 295 60 292 Z" },
  { muscle: "calves", d: "M60 352 C52 368 54 388 64 399 C70 393 74 384 75 371 C76 362 72 354 67 350 C65 349 62 350 60 352 Z" },
  { muscle: "calves", d: "M77 355 C80 366 80 380 76 392 C72 386 71 372 72 362 Z" },
];
