import type { RadicalInfo } from "./game/content";

export type PoolRelation = "true_friend" | "false_friend" | "half_friend";

export interface PoolWord {
  id: number;
  kanji: string;
  jp_reading: string;
  zh_pinyin: string;
  meaning_en: string;
  relation: PoolRelation;
  fun_fact: string;
  clues: [string, string];
  radical?: RadicalInfo;
}

export const wordPool: PoolWord[] = [
  {
    "id": 1,
    "kanji": "手紙",
    "jp_reading": "tegami",
    "zh_pinyin": "shǒuzhǐ",
    "meaning_en": "JP: letter; ZH: toilet paper",
    "relation": "false_friend",
    "fun_fact": "In ancient China, shouzhi referred to scrap paper for drafting notes, which later degraded to mean toilet paper, while Japan preserved the epistolary association.",
    "clues": [
      "She kept every _____ from her pen pal inside a wooden box.",
      "Please check the cabinet to see if we need another roll of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "手",
      "icon": "✋",
      "name": "Hand",
      "position": "whole",
      "breakdown": "手 (hand / action) + 糸 (fiber / silk) + 氏 (paper)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread / Fiber",
          "meaning": "fiber / silk",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "氏",
          "icon": "📜",
          "name": "Flat / Sheet",
          "meaning": "paper",
          "jaMeaning": "paper / letter",
          "zhMeaning": "paper / sheet",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 2,
    "kanji": "大家",
    "jp_reading": "ōya",
    "zh_pinyin": "dàjiā",
    "meaning_en": "JP: landlord; ZH: everyone or master/expert",
    "relation": "false_friend",
    "fun_fact": "In Japanese, oya literally denotes the master of the house (rented property), whereas in Chinese dajia evolved into the pronoun for everybody.",
    "clues": [
      "We signed the lease agreement with our _____ last week.",
      "After a long debate, _____ finally reached a consensus."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "大",
      "icon": "📏",
      "name": "Big / Person",
      "position": "whole",
      "breakdown": "大 (big / person) + 宀 (roof / house)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 3,
    "kanji": "汽車",
    "jp_reading": "kisha",
    "zh_pinyin": "qìchē",
    "meaning_en": "JP: steam train; ZH: automobile/car",
    "relation": "false_friend",
    "fun_fact": "Both derive from steam-powered origins, but Japanese kept kisha strictly for steam locomotives while Chinese adapted qiche for standard motor cars.",
    "clues": [
      "Smoke billowed from the funnel as the vintage _____ left the station.",
      "Make sure to check the tire pressure before taking the _____ on the highway."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 車 (vehicle / wheel)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "車",
          "icon": "🚗",
          "name": "Vehicle",
          "meaning": "vehicle / wheel",
          "jaMeaning": "train / vehicle",
          "zhMeaning": "car / vehicle",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 4,
    "kanji": "勉強",
    "jp_reading": "benkyō",
    "zh_pinyin": "miǎnqiǎng",
    "meaning_en": "JP: study or discount; ZH: reluctant or force oneself",
    "relation": "false_friend",
    "fun_fact": "The classical Chinese root means forcing oneself against hardship; Japanese applied this idea of exertion to academic studying and commercial price cuts.",
    "clues": [
      "Quiet corners in the library fill up quickly when students need to _____.",
      "Even though she felt exhausted, she had to _____ herself to finish the shift."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "力",
      "icon": "💪",
      "name": "Power / Effort",
      "position": "whole",
      "breakdown": "力 (strength / effort) + 弓 (bow / lineage)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "力",
          "icon": "💪",
          "name": "Power / Effort",
          "meaning": "strength / effort",
          "jaMeaning": "effort / study",
          "zhMeaning": "effort / force",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "弓",
          "icon": "🏹",
          "name": "Bow",
          "meaning": "bow / lineage",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 5,
    "kanji": "娘",
    "jp_reading": "musume",
    "zh_pinyin": "niáng",
    "meaning_en": "JP: daughter or young woman; ZH: mother or mature woman",
    "relation": "false_friend",
    "fun_fact": "In Japanese, musume refers down a generation to girls or daughters, whereas in Chinese, niang shifted upward in rank to mean mother or woman.",
    "clues": [
      "They threw a small party when their _____ turned twenty.",
      "He always picks up the phone right away whenever his _____ calls."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "女",
      "icon": "👩",
      "name": "Woman",
      "position": "left",
      "breakdown": "女 (woman / kin) + 良 (good / young)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "女",
          "icon": "👩",
          "name": "Woman",
          "meaning": "woman / kin",
          "jaMeaning": "daughter / young woman",
          "zhMeaning": "mother / woman",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "良",
          "icon": "✨",
          "name": "Good",
          "meaning": "good / young",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 6,
    "kanji": "愛人",
    "jp_reading": "aijin",
    "zh_pinyin": "àiren",
    "meaning_en": "JP: mistress/lover; ZH: spouse or husband/wife",
    "relation": "false_friend",
    "fun_fact": "Introducing your airen in Tokyo implies an illicit extramarital lover, while introducing your airen in Beijing refers to your legitimate spouse.",
    "clues": [
      "Rumors spread around the office about the director’s secret _____.",
      "They walked down the aisle together and officially became _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "爫",
      "icon": "🤲",
      "name": "Claw / Embrace",
      "position": "top",
      "breakdown": "爫 (cherish) + 心 (heart / love) + 人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "爫",
          "icon": "🤲",
          "name": "Claw / Embrace",
          "meaning": "cherish",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart",
          "meaning": "heart / love",
          "jaMeaning": "romance / lover",
          "zhMeaning": "love / spouse",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 7,
    "kanji": "先生",
    "jp_reading": "sensei",
    "zh_pinyin": "xiānsheng",
    "meaning_en": "JP: teacher, doctor, or master; ZH: mister, sir, or gentleman",
    "relation": "half_friend",
    "fun_fact": "Both mean born earlier; Japanese retained it as an honorific for professionals, while Chinese broadened it into the universal title for Mr.",
    "clues": [
      "You should schedule an appointment if the _____ recommends a follow-up.",
      "The receptionist politely addressed the visitor as _____ at the front desk."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "儿",
      "icon": "🧒",
      "name": "Person / Legs",
      "position": "whole",
      "breakdown": "儿 (person / legs) + 生 (life / birth)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "儿",
          "icon": "🧒",
          "name": "Person / Legs",
          "meaning": "person / legs",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "生",
          "icon": "🌱",
          "name": "Life / Birth",
          "meaning": "life / birth",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 8,
    "kanji": "老婆",
    "jp_reading": "rōba",
    "zh_pinyin": "lǎopo",
    "meaning_en": "JP: elderly woman; ZH: wife",
    "relation": "false_friend",
    "fun_fact": "Calling your young wife roba in Japanese directly translates to calling her an old crone.",
    "clues": [
      "We helped a frail _____ carry her groceries up the steep hill.",
      "He stopped by the bakery to pick up his _____’s favorite pastry."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "耂",
      "icon": "👴",
      "name": "Elder",
      "position": "top",
      "breakdown": "耂 (old / elder) + 匕 (aged / person) + 女 (woman / family)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "耂",
          "icon": "👴",
          "name": "Elder",
          "meaning": "old / elder",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "匕",
          "icon": "🦯",
          "name": "Cane / Change",
          "meaning": "aged / person",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "女",
          "icon": "👩",
          "name": "Woman",
          "meaning": "woman / family",
          "jaMeaning": "woman / elder",
          "zhMeaning": "woman / wife",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 9,
    "kanji": "放心",
    "jp_reading": "hōshin",
    "zh_pinyin": "fàngxīn",
    "meaning_en": "JP: absent-mindedness/daze; ZH: feel relieved/at ease",
    "relation": "false_friend",
    "fun_fact": "Chinese treats letting go of the heart as relaxing worry, whereas Japanese treats it as the soul vacating the body in a trance.",
    "clues": [
      "After hearing the shocking news, he stared ahead in complete _____.",
      "Once the flight landed smoothly, everyone could finally _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "方",
      "icon": "🧭",
      "name": "Direction / Square",
      "position": "whole",
      "breakdown": "方 (direction / method) + 心 (heart / emotion)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "方",
          "icon": "🧭",
          "name": "Direction / Square",
          "meaning": "direction / method",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart / Mind",
          "meaning": "heart / emotion",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 10,
    "kanji": "新聞",
    "jp_reading": "shinbun",
    "zh_pinyin": "xīnwén",
    "meaning_en": "JP: newspaper; ZH: news/broadcast",
    "relation": "half_friend",
    "fun_fact": "Literally newly heard things; Chinese kept the abstract concept of current events, whereas Meiji Japan applied it specifically to the printed medium.",
    "clues": [
      "Ink smudged slightly on his fingers as he turned pages of the _____.",
      "Millions tuned in at seven to catch the evening _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亲",
      "icon": "🌲",
      "name": "Hazel / Wood",
      "position": "left",
      "breakdown": "亲 (standing wood) + 斤 (axe / newly cut) + 門 (gate / doorway) + 耳 (hear / news)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亲",
          "icon": "🌲",
          "name": "Hazel / Wood",
          "meaning": "standing wood",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "斤",
          "icon": "🪓",
          "name": "Axe",
          "meaning": "axe / newly cut",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "門",
          "icon": "🚪",
          "name": "Gate",
          "meaning": "gate / doorway",
          "position": "surround"
        },
        {
          "charIndex": 1,
          "glyph": "耳",
          "icon": "👂",
          "name": "Ear",
          "meaning": "hear / news",
          "jaMeaning": "newspaper / hear",
          "zhMeaning": "news / hear",
          "position": "center"
        }
      ]
    }
  },
  {
    "id": 11,
    "kanji": "大丈夫",
    "jp_reading": "daijōbu",
    "zh_pinyin": "dàzhàngfu",
    "meaning_en": "JP: all right/safe; ZH: manly hero/true man",
    "relation": "false_friend",
    "fun_fact": "In classical China, a dazhangfu was a towering, virtuous gentleman; in Japan, his unyielding reliability shifted into meaning safe or OK.",
    "clues": [
      "Check the harness one more time to make sure everything is _____.",
      "The biography portrayed him as a fearless _____ who never backed down."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "大",
      "icon": "📏",
      "name": "Big / Person",
      "position": "whole",
      "breakdown": "大 (big / person) + 丈 (measure / elder) + 大 (big / person)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "丈",
          "icon": "📏",
          "name": "Measure / Elder",
          "meaning": "measure / elder",
          "position": "whole"
        },
        {
          "charIndex": 2,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 12,
    "kanji": "邪魔",
    "jp_reading": "jama",
    "zh_pinyin": "xiémó",
    "meaning_en": "JP: nuisance/obstacle; ZH: evil demon/devil",
    "relation": "half_friend",
    "fun_fact": "Originating as a Buddhist term for evil spirits distracting monks, Japanese everyday usage demoted it to simply being in the way.",
    "clues": [
      "Parking bikes across the narrow doorway became a daily _____.",
      "Old folklore warned villagers about a mischievous _____ haunting the woods."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "阝/邑",
      "icon": "🏘️",
      "name": "City / Mound",
      "position": "whole",
      "breakdown": "阝/邑 (town / place) + 鬼 (spirit / demon)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "阝/邑",
          "icon": "🏘️",
          "name": "City / Mound",
          "meaning": "town / place",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "鬼",
          "icon": "👹",
          "name": "Spirit / Demon",
          "meaning": "spirit / demon",
          "jaMeaning": "demon / hindrance",
          "zhMeaning": "demon / spirit",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 13,
    "kanji": "湯",
    "jp_reading": "yu",
    "zh_pinyin": "tāng",
    "meaning_en": "JP: hot bath water; ZH: soup/broth",
    "relation": "false_friend",
    "fun_fact": "In ancient China, tang originally signified hot boiling water (surviving in Japanese baths), before shifting in modern Chinese exclusively to edible broth.",
    "clues": [
      "After a chilly hike, nothing feels better than sinking into hot _____.",
      "She added a pinch of salt and herbs to the simmering _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵",
      "icon": "💧",
      "name": "Water (水)",
      "position": "left",
      "breakdown": "氵 (water) + 昜 (hot water)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵",
          "icon": "💧",
          "name": "Water (水)",
          "meaning": "water",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "昜",
          "icon": "☀️",
          "name": "Sun / Heat",
          "meaning": "hot water",
          "jaMeaning": "hot bathwater",
          "zhMeaning": "hot soup / broth",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 14,
    "kanji": "走",
    "jp_reading": "hashiru",
    "zh_pinyin": "zǒu",
    "meaning_en": "JP: run; ZH: walk",
    "relation": "false_friend",
    "fun_fact": "Classical Chinese used zou for sprinting and bu for walking; Japanese preserved the ancient fast running meaning, while modern Chinese shifted it to walking.",
    "clues": [
      "He laced up his sneakers and went outside to _____ around the park.",
      "Since the café was only two blocks away, they decided to _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "走",
      "icon": "🏃",
      "name": "Run / Move",
      "position": "whole",
      "breakdown": "走 (run / walk)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "走",
          "icon": "🏃",
          "name": "Run / Move",
          "meaning": "run / walk",
          "jaMeaning": "run",
          "zhMeaning": "walk / go",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 15,
    "kanji": "告訴",
    "jp_reading": "kokuso",
    "zh_pinyin": "gàosu",
    "meaning_en": "JP: legal accusation/indictment; ZH: tell/inform",
    "relation": "false_friend",
    "fun_fact": "In Japanese, kokuso is exclusively a formal legal criminal complaint, while in Chinese, gaosu is a mundane verb for simply telling someone something.",
    "clues": [
      "The attorney prepared paperwork to file a formal _____ in court.",
      "If plans change tonight, be sure to _____ me before six."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "口",
      "icon": "👄",
      "name": "Mouth",
      "position": "whole",
      "breakdown": "口 (mouth / voice) + 訴 (accuse / sue)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "訴",
          "icon": "⚖️",
          "name": "Accuse / Sue",
          "meaning": "accuse / sue",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 16,
    "kanji": "暗算",
    "jp_reading": "anzan",
    "zh_pinyin": "ànsuàn",
    "meaning_en": "JP: mental arithmetic; ZH: plot against/assassinate",
    "relation": "false_friend",
    "fun_fact": "Literally calculating in the dark; in Japan it means computing numbers in your head, while in China it means plotting covert betrayal.",
    "clues": [
      "She amazed the class by solving the complex _____ without paper.",
      "Rivals whispered in the corridor, trying to _____ his downfall."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "日",
      "icon": "☀️",
      "name": "Sun / Time",
      "position": "whole",
      "breakdown": "日 (sun / time) + 竹 (bamboo / craft)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "日",
          "icon": "☀️",
          "name": "Sun / Time",
          "meaning": "sun / time",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "竹",
          "icon": "🎋",
          "name": "Bamboo",
          "meaning": "bamboo / craft",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 17,
    "kanji": "工作",
    "jp_reading": "kōsaku",
    "zh_pinyin": "gōngzuò",
    "meaning_en": "JP: crafting, engineering, or covert operation; ZH: work/job",
    "relation": "half_friend",
    "fun_fact": "In Chinese, gongzuo is the standard word for ordinary employment, whereas in Japanese, kosaku denotes manual handicraft or intelligence scheming.",
    "clues": [
      "Children spent the rainy afternoon on a cardboard _____.",
      "She recently started a full-time _____ at a downtown agency."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "工",
      "icon": "🔧",
      "name": "Work / Craft",
      "position": "whole",
      "breakdown": "工 (work / craft) + 亻 (person) + 乍 (make / work)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "工",
          "icon": "🔧",
          "name": "Work / Craft",
          "meaning": "work / craft",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "亻",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "乍",
          "icon": "🛠️",
          "name": "Begin / Craft",
          "meaning": "make / work",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 18,
    "kanji": "高校",
    "jp_reading": "kōkō",
    "zh_pinyin": "gāoxiào",
    "meaning_en": "JP: senior high school; ZH: university/higher education institute",
    "relation": "false_friend",
    "fun_fact": "In Japan, koko abbreviates kotogakko (high school), while in China, gaoxiao abbreviates gaodeng xuexiao (colleges and universities).",
    "clues": [
      "Students wear matching uniforms during their years at _____.",
      "Thousands of applicants compete each year to enter a top _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亠",
      "icon": "🏯",
      "name": "Tower Roof",
      "position": "top",
      "breakdown": "亠 (high roof) + 冋 (tall / elevated) + 木 (wood / building) + 交 (exchange / learn)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亠",
          "icon": "🏯",
          "name": "Tower Roof",
          "meaning": "high roof",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "冋",
          "icon": "🏔️",
          "name": "Tall Base",
          "meaning": "tall / elevated",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood",
          "meaning": "wood / building",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "交",
          "icon": "🤝",
          "name": "Cross",
          "meaning": "exchange / learn",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 19,
    "kanji": "非常",
    "jp_reading": "hijō",
    "zh_pinyin": "fēicháng",
    "meaning_en": "JP: emergency/extraordinary; ZH: very/extremely",
    "relation": "half_friend",
    "fun_fact": "Literally not ordinary; Chinese developed it into a common intensifying adverb, while Japanese preserved the noun sense of a critical crisis.",
    "clues": [
      "Keep the hallway clear so everyone can reach the _____ door.",
      "From the summit, the sunset looked _____ dramatic."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "非",
      "icon": "✖️",
      "name": "Not / Wrong",
      "position": "whole",
      "breakdown": "非 (not / wrong) + 常 (constant / normal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "非",
          "icon": "✖️",
          "name": "Not / Wrong",
          "meaning": "not / wrong",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "常",
          "icon": "🔁",
          "name": "Constant / Normal",
          "meaning": "constant / normal",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 20,
    "kanji": "床",
    "jp_reading": "yuka",
    "zh_pinyin": "chuáng",
    "meaning_en": "JP: floor; ZH: bed",
    "relation": "false_friend",
    "fun_fact": "Ancient living quarters blurred sitting mats and sleeping platforms; Japanese came to designate the floorboards, while Chinese designated the raised bed.",
    "clues": [
      "Please take off your muddy boots before stepping onto the _____.",
      "Exhausted from the long trip, he collapsed onto the _____ to rest."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "广",
      "icon": "🏛️",
      "name": "Building",
      "position": "whole",
      "breakdown": "广 (shelter / hall)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "广",
          "icon": "🏛️",
          "name": "Building",
          "meaning": "shelter / hall",
          "jaMeaning": "floor / hall",
          "zhMeaning": "bed / hall",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 21,
    "kanji": "麻雀",
    "jp_reading": "mājan",
    "zh_pinyin": "máquè",
    "meaning_en": "JP: the tile game mahjong; ZH: sparrow bird",
    "relation": "false_friend",
    "fun_fact": "The Chinese word for the bird sparrow gave mahjong its name due to the clacking tile sounds resembling chirping, but Japanese uses it solely for the game.",
    "clues": [
      "Four neighbors spent Sunday afternoon clicking tiles over _____.",
      "A tiny brown _____ perched on the fence chirping at dawn."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "麻",
      "icon": "🌿",
      "name": "Hemp",
      "position": "whole",
      "breakdown": "麻 (hemp / numb) + 小 (small) + 隹 (sparrow)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "麻",
          "icon": "🌿",
          "name": "Hemp",
          "meaning": "hemp / numb",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "小",
          "icon": "🔹",
          "name": "Small",
          "meaning": "small",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "隹",
          "icon": "🐦",
          "name": "Short-Tailed Bird",
          "meaning": "sparrow",
          "jaMeaning": "mahjong / sparrow",
          "zhMeaning": "sparrow / bird",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 22,
    "kanji": "用心",
    "jp_reading": "yōjin",
    "zh_pinyin": "yòngxīn",
    "meaning_en": "JP: precaution/carefulness; ZH: motive/attentive intention",
    "relation": "half_friend",
    "fun_fact": "In Japanese, yojin means exercising defensive caution against risks, whereas in Chinese, yongxin means dedicating heart and intellect toward an endeavor.",
    "clues": [
      "Travelers are advised to exercise _____ in crowded train stations.",
      "She listened with sincere _____ to every word of the story."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "用",
      "icon": "🛠️",
      "name": "Use",
      "position": "whole",
      "breakdown": "用 (use / function) + 心 (heart / emotion)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "用",
          "icon": "🛠️",
          "name": "Use",
          "meaning": "use / function",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart / Mind",
          "meaning": "heart / emotion",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 23,
    "kanji": "天井",
    "jp_reading": "tenjō",
    "zh_pinyin": "tiānjǐng",
    "meaning_en": "JP: indoor ceiling; ZH: open-air courtyard/skylight well",
    "relation": "false_friend",
    "fun_fact": "Literally heaven's well; in traditional Chinese architecture it is an interior open courtyard, while in Japanese architecture it became the overhead ceiling.",
    "clues": [
      "Water stains appeared on the _____ right beneath the upstairs bath.",
      "Morning sunlight poured straight down through the open _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "大",
      "icon": "📏",
      "name": "Big / Person",
      "position": "whole",
      "breakdown": "大 (big / person) + 井 (well / shaft)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "井",
          "icon": "🕳️",
          "name": "Well",
          "meaning": "well / shaft",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 24,
    "kanji": "怪我",
    "jp_reading": "kega",
    "zh_pinyin": "guàiwǒ",
    "meaning_en": "JP: bodily injury/wound; ZH: blame me",
    "relation": "false_friend",
    "fun_fact": "In Japanese, kega (injury) is an ateji phonetic spelling whose characters literally read blame me in Mandarin Chinese.",
    "clues": [
      "The referee paused the match when the winger suffered a _____.",
      "When the project failed, he sighed and told the team not to _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "忄/心",
      "icon": "❤️",
      "name": "Heart / Mind",
      "position": "whole",
      "breakdown": "忄/心 (heart / emotion) + 戈 (weapon / self)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "忄/心",
          "icon": "❤️",
          "name": "Heart / Mind",
          "meaning": "heart / emotion",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "戈",
          "icon": "⚔️",
          "name": "Halberd / Self",
          "meaning": "weapon / self",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 25,
    "kanji": "泥棒",
    "jp_reading": "dorobō",
    "zh_pinyin": "níbàng",
    "meaning_en": "JP: thief/burglar; ZH: mud stick",
    "relation": "false_friend",
    "fun_fact": "A Japanese kanji compound for burglar derived from mud-smeared faces that reads as nonsensical mud club to a Chinese reader.",
    "clues": [
      "Security cameras caught a masked _____ sneaking out the back.",
      "Kids splashed in the puddle with a wooden _____ after the rain."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 木 (wood / tree)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 26,
    "kanji": "都合",
    "jp_reading": "tsugō",
    "zh_pinyin": "dōuhé",
    "meaning_en": "JP: schedule convenience/circumstances; ZH: sum total",
    "relation": "false_friend",
    "fun_fact": "In Chinese, douhe historically meant summing amounts, whereas Japanese shifted it to signify how neatly circumstances align for one's schedule.",
    "clues": [
      "Let me check my calendar to see what fits my _____ best.",
      "Adding all the invoices together gave them the exact _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "阝/邑",
      "icon": "🏘️",
      "name": "City / Mound",
      "position": "whole",
      "breakdown": "阝/邑 (town / place) + 人 (bring together) + 口 (fit / match)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "阝/邑",
          "icon": "🏘️",
          "name": "City / Mound",
          "meaning": "town / place",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Cover / Join",
          "meaning": "bring together",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth / Vessel",
          "meaning": "fit / match",
          "jaMeaning": "schedule / fit",
          "zhMeaning": "contract / match",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 27,
    "kanji": "無茶",
    "jp_reading": "mucha",
    "zh_pinyin": "wúchá",
    "meaning_en": "JP: reckless/absurd; ZH: no tea",
    "relation": "false_friend",
    "fun_fact": "Literally lacking tea; Japanese coined this ateji to describe thoughtless behavior, evoking a host serving guests without proper refreshments.",
    "clues": [
      "Crossing the swollen river without a rope would be _____.",
      "The teapot was empty, leaving the guests with _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "灬/火",
      "icon": "🔥",
      "name": "Fire",
      "position": "whole",
      "breakdown": "灬/火 (fire / heat) + 艹 (leaf / herb) + 余 (tea / reckless)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "灬/火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "jaMeaning": "fire / smoke",
          "zhMeaning": "fire / heat",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Leaf",
          "meaning": "leaf / herb",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "余",
          "icon": "🍵",
          "name": "Tea Plant",
          "meaning": "tea / reckless",
          "jaMeaning": "tea / absurd",
          "zhMeaning": "tea / brew",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 28,
    "kanji": "真面目",
    "jp_reading": "majime",
    "zh_pinyin": "zhēnjiànmù",
    "meaning_en": "JP: serious/earnest; ZH: true face/original appearance",
    "relation": "half_friend",
    "fun_fact": "Derived from seeing one's true facial expression; Chinese keeps it as authentic reality, while Japanese evolved it into personal diligence.",
    "clues": [
      "Unlike his carefree brother, he approaches every task _____.",
      "Years later, the documentary uncovered the case’s _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "真",
      "icon": "✨",
      "name": "True / Real",
      "position": "whole",
      "breakdown": "真 (true / real) + 面 (face / surface) + 目 (eye / sight)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "真",
          "icon": "✨",
          "name": "True / Real",
          "meaning": "true / real",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "面",
          "icon": "👤",
          "name": "Face / Surface",
          "meaning": "face / surface",
          "position": "whole"
        },
        {
          "charIndex": 2,
          "glyph": "目",
          "icon": "👁️",
          "name": "Eye / Sight",
          "meaning": "eye / sight",
          "jaMeaning": "eye / demeanor",
          "zhMeaning": "eye / face",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 29,
    "kanji": "迷惑",
    "jp_reading": "meiwaku",
    "zh_pinyin": "míhuò",
    "meaning_en": "JP: trouble/nuisance; ZH: bewildered/confused",
    "relation": "false_friend",
    "fun_fact": "Originally meaning spiritually lost or deceived, in Japanese it migrated to mean causing inconvenience or annoyance to others around you.",
    "clues": [
      "Playing drums late at night causes terrible _____ to neighbors.",
      "The contradictory clues left the entire team completely _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "whole",
      "breakdown": "辶 (path / movement) + 惑 (bewilder / doubt)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "path / movement",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "惑",
          "icon": "🌀",
          "name": "Bewilder / Doubt",
          "meaning": "bewilder / doubt",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 30,
    "kanji": "階段",
    "jp_reading": "kaidan",
    "zh_pinyin": "jiēduàn",
    "meaning_en": "JP: staircase/steps; ZH: phase/stage",
    "relation": "false_friend",
    "fun_fact": "Both relate to graduated steps; Chinese primarily uses it figuratively for temporal milestones, while Japanese uses it literally for physical stairs.",
    "clues": [
      "She paused to catch her breath halfway up the steep _____.",
      "The clinical trial has now advanced to its third _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "階",
      "icon": "🪜",
      "name": "Step / Floor",
      "position": "whole",
      "breakdown": "階 (step / floor) + 段 (step / stage)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "階",
          "icon": "🪜",
          "name": "Step / Floor",
          "meaning": "step / floor",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "段",
          "icon": "🪜",
          "name": "Step / Stage",
          "meaning": "step / stage",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 31,
    "kanji": "切手",
    "jp_reading": "kitte",
    "zh_pinyin": "qiēshǒu",
    "meaning_en": "JP: postage stamp; ZH: cut hand",
    "relation": "false_friend",
    "fun_fact": "Short for kirite-tegata (cut redemption ticket), it looks alarmed to a Chinese reader as severed hand.",
    "clues": [
      "The clerk weighed the parcel to see how much _____ it needed.",
      "Always curl your fingers inward when slicing to avoid a _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "刂/刀",
      "icon": "⚔️",
      "name": "Blade / Cut",
      "position": "whole",
      "breakdown": "刂/刀 (blade / cut) + 手 (hand / action)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "刂/刀",
          "icon": "⚔️",
          "name": "Blade / Cut",
          "meaning": "blade / cut",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 32,
    "kanji": "看病",
    "jp_reading": "kanbyō",
    "zh_pinyin": "kànbìng",
    "meaning_en": "JP: nursing the sick; ZH: examining patients as a doctor",
    "relation": "false_friend",
    "fun_fact": "In Japanese, kanbyo is the act of a caregiver looking after an invalid; in Chinese, kanbing describes the medical consultation of a physician.",
    "clues": [
      "She took leave from work to stay by her father’s bedside for _____.",
      "Patients filled the waiting room early in the morning for _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "目",
      "icon": "👁️",
      "name": "Eye / Sight",
      "position": "whole",
      "breakdown": "目 (eye / sight) + 疒 (illness bed) + 丙 (disease / sick)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "目",
          "icon": "👁️",
          "name": "Eye / Sight",
          "meaning": "eye / sight",
          "jaMeaning": "eye / demeanor",
          "zhMeaning": "eye / face",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "疒",
          "icon": "🏥",
          "name": "Sickness",
          "meaning": "illness bed",
          "position": "wrap-tl"
        },
        {
          "charIndex": 1,
          "glyph": "丙",
          "icon": "🤒",
          "name": "Ailment",
          "meaning": "disease / sick",
          "position": "inner-br"
        }
      ]
    }
  },
  {
    "id": 33,
    "kanji": "遠慮",
    "jp_reading": "enryo",
    "zh_pinyin": "yuǎnlǜ",
    "meaning_en": "JP: restraint/hesitation; ZH: long-term forethought",
    "relation": "false_friend",
    "fun_fact": "Originating from Confucius' adage that one without far-sighted thought faces near-term worry, Japanese turned it into polite social reservation.",
    "clues": [
      "Out of polite _____, nobody took the final slice on the plate.",
      "Seasoned leaders make decisions with _____ for the future."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "whole",
      "breakdown": "辶 (path / movement) + 慮 (think / consider)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "path / movement",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "慮",
          "icon": "🧠",
          "name": "Think / Consider",
          "meaning": "think / consider",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 34,
    "kanji": "無理",
    "jp_reading": "muri",
    "zh_pinyin": "wúlǐ",
    "meaning_en": "JP: impossible or overdoing it; ZH: unreasonable or baseless",
    "relation": "half_friend",
    "fun_fact": "Both convey acting contrary to reason; Japanese extended it to encompass physical impossibility or overtaxing one's physical limits.",
    "clues": [
      "Running a marathon without training is physically _____.",
      "Everyone agreed the client’s last-minute request was _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "灬/火",
      "icon": "🔥",
      "name": "Fire",
      "position": "whole",
      "breakdown": "灬/火 (fire / heat) + 王 (jade / royal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "灬/火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "jaMeaning": "fire / smoke",
          "zhMeaning": "fire / heat",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "王",
          "icon": "👑",
          "name": "Jade / King",
          "meaning": "jade / royal",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 35,
    "kanji": "合同",
    "jp_reading": "gōdō",
    "zh_pinyin": "hétong",
    "meaning_en": "JP: joint/combined union; ZH: legal contract",
    "relation": "false_friend",
    "fun_fact": "In Japanese, godo signifies combining forces or joint operations, while in Chinese, hetong is the universal legal term for a binding agreement.",
    "clues": [
      "The two labs announced a _____ project to share equipment.",
      "Both parties reviewed every clause before signing the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "人",
      "icon": "🧍",
      "name": "Cover / Join",
      "position": "top",
      "breakdown": "人 (bring together) + 口 (fit / match) + 同 (same / together)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "人",
          "icon": "🧍",
          "name": "Cover / Join",
          "meaning": "bring together",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth / Vessel",
          "meaning": "fit / match",
          "jaMeaning": "schedule / fit",
          "zhMeaning": "contract / match",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "同",
          "icon": "🧑‍🤝‍🧑",
          "name": "Same / Together",
          "meaning": "same / together",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 36,
    "kanji": "風邪",
    "jp_reading": "kaze",
    "zh_pinyin": "fēngxié",
    "meaning_en": "JP: common cold; ZH: pathogenic wind/evil wind",
    "relation": "half_friend",
    "fun_fact": "Traditional Chinese medicine diagnoses cold ailments as evil wind invading the body; Japan adopted the diagnosis as the common word for a cold.",
    "clues": [
      "Drink plenty of fluids and rest if you feel a _____ coming on.",
      "Ancient physicians attributed sudden chills to an external _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "風",
      "icon": "🌬️",
      "name": "Wind",
      "position": "whole",
      "breakdown": "風 (wind / air) + 阝/邑 (town / place)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "風",
          "icon": "🌬️",
          "name": "Wind",
          "meaning": "wind / air",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "阝/邑",
          "icon": "🏘️",
          "name": "City / Mound",
          "meaning": "town / place",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 37,
    "kanji": "人形",
    "jp_reading": "ningyō",
    "zh_pinyin": "rénxíng",
    "meaning_en": "JP: doll or puppet; ZH: human figure/shape",
    "relation": "half_friend",
    "fun_fact": "While Chinese uses renxing descriptively for humanoid silhouettes, Japanese uses ningyo specifically for toys, puppets, and miniature figures.",
    "clues": [
      "Glass display cases lined the museum hall filled with antique _____.",
      "Through the heavy mist, they glimpsed the silhouette of a _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "人",
      "icon": "🧍",
      "name": "Person",
      "position": "whole",
      "breakdown": "人 (person / human) + 彡 (pattern / form)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "彡",
          "icon": "🎨",
          "name": "Brush / Shape",
          "meaning": "pattern / form",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 38,
    "kanji": "皮肉",
    "jp_reading": "hiniku",
    "zh_pinyin": "píròu",
    "meaning_en": "JP: irony/sarcasm; ZH: superficial skin and flesh",
    "relation": "false_friend",
    "fun_fact": "Derived from Zen teaching that skin and flesh represent superficial exterior understanding, Japanese morphed it into stinging satirical wit.",
    "clues": [
      "Everyone smiled politely, though his tone carried sharp _____.",
      "A jagged branch tore right through the outer layer of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "皮",
      "icon": "🧤",
      "name": "Skin",
      "position": "whole",
      "breakdown": "皮 (skin / surface) + 月 (moon / body)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "皮",
          "icon": "🧤",
          "name": "Skin",
          "meaning": "skin / surface",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "月",
          "icon": "🌙",
          "name": "Moon / Body",
          "meaning": "moon / body",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 39,
    "kanji": "是非",
    "jp_reading": "zehi",
    "zh_pinyin": "shìfēi",
    "meaning_en": "JP: by all means/certainly; ZH: right versus wrong or dispute",
    "relation": "false_friend",
    "fun_fact": "Literally right and wrong; Chinese retains ethical appraisal, whereas Japanese idiomatically transformed it into an enthusiastic insistence.",
    "clues": [
      "If you pass through the neighborhood, _____ drop by for tea.",
      "Getting dragged into other people’s _____ rarely ends well."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "日",
      "icon": "☀️",
      "name": "Sun",
      "position": "top",
      "breakdown": "日 (sun / clear) + 疋 (upright / right) + 非 (not / wrong)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "日",
          "icon": "☀️",
          "name": "Sun",
          "meaning": "sun / clear",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "疋",
          "icon": "👣",
          "name": "Foot / Straight",
          "meaning": "upright / right",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "非",
          "icon": "✖️",
          "name": "Not / Wrong",
          "meaning": "not / wrong",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 40,
    "kanji": "経理",
    "jp_reading": "keiri",
    "zh_pinyin": "jīnglǐ",
    "meaning_en": "JP: accounting/bookkeeping; ZH: company manager/director",
    "relation": "false_friend",
    "fun_fact": "In China, jingli is the corporate title for an executive manager, while in Japan, keiri is the internal department balancing financial ledgers.",
    "clues": [
      "Every receipt must be submitted to _____ before Friday.",
      "She was recently promoted to regional _____ of the branch."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "whole",
      "breakdown": "糸 (thread / tie) + 王 (jade / royal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / tie",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "王",
          "icon": "👑",
          "name": "Jade / King",
          "meaning": "jade / royal",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 41,
    "kanji": "心中",
    "jp_reading": "shinjū",
    "zh_pinyin": "xīnzhōng",
    "meaning_en": "JP: double suicide or lovers' pact; ZH: deep inside one's heart",
    "relation": "false_friend",
    "fun_fact": "Literally in the heart; in Edo Japan, lovers proved pure inner devotion by pledging mutual suicide pacts, forever changing the Japanese meaning.",
    "clues": [
      "The classical tragedy ended with the devoted couple’s _____.",
      "He kept his true feelings locked away deep in his _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "心",
      "icon": "❤️",
      "name": "Heart / Mind",
      "position": "whole",
      "breakdown": "心 (heart / emotion) + 中 (middle / center)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart / Mind",
          "meaning": "heart / emotion",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "中",
          "icon": "🎯",
          "name": "Center",
          "meaning": "middle / center",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 42,
    "kanji": "八百屋",
    "jp_reading": "yaoya",
    "zh_pinyin": "bābǎiwū",
    "meaning_en": "JP: greengrocer; ZH: eight hundred shops",
    "relation": "false_friend",
    "fun_fact": "Yaoya comes from yaoyorozu (innumerable myriad goods), symbolizing a market vendor with hundreds of fresh fruits and vegetables.",
    "clues": [
      "We picked up fresh greens and apples from the corner _____.",
      "Colorful banners stretched across nearly _____ along the avenue."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "八",
      "icon": "8️⃣",
      "name": "Eight / Divide",
      "position": "whole",
      "breakdown": "八 (eight / divide) + 白 (white / pure) + 屋 (house / shop)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "八",
          "icon": "8️⃣",
          "name": "Eight / Divide",
          "meaning": "eight / divide",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "白",
          "icon": "⬜",
          "name": "White / Clear",
          "meaning": "white / pure",
          "position": "whole"
        },
        {
          "charIndex": 2,
          "glyph": "屋",
          "icon": "🏠",
          "name": "Roof / Shop",
          "meaning": "house / shop",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 43,
    "kanji": "人間",
    "jp_reading": "ningen",
    "zh_pinyin": "rénjiān",
    "meaning_en": "JP: human being; ZH: mortal human world",
    "relation": "half_friend",
    "fun_fact": "In classical Chinese literature, renjian designates the terrestrial realm of mortals rather than an individual person, which is Japanese ningen.",
    "clues": [
      "Every _____ has strengths, flaws, and stories to tell.",
      "Old legends spoke of immortals visiting the mortal _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "人",
      "icon": "🧍",
      "name": "Person",
      "position": "whole",
      "breakdown": "人 (person / human) + 門 (gate / doors) + 日 (interval / space)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "門",
          "icon": "🚪",
          "name": "Gate",
          "meaning": "gate / doors",
          "position": "surround"
        },
        {
          "charIndex": 1,
          "glyph": "日",
          "icon": "☀️",
          "name": "Sun / Gap",
          "meaning": "interval / space",
          "jaMeaning": "human / interval",
          "zhMeaning": "mortal world / space",
          "position": "center"
        }
      ]
    }
  },
  {
    "id": 44,
    "kanji": "得意",
    "jp_reading": "tokui",
    "zh_pinyin": "déyì",
    "meaning_en": "JP: one's specialty or customer; ZH: proud or self-satisfied",
    "relation": "half_friend",
    "fun_fact": "Both stem from attaining one's satisfaction; Japanese further expanded tokui to mean regular commercial patrons who favor your business.",
    "clues": [
      "Pastry making has been her strongest _____ since culinary school.",
      "After hearing the applause, he beamed with _____ satisfaction."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "彳",
      "icon": "🚶",
      "name": "Step",
      "position": "whole",
      "breakdown": "彳 (walk / step) + 音 (sound / voice) + 心 (heart / intent)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "彳",
          "icon": "🚶",
          "name": "Step",
          "meaning": "walk / step",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "音",
          "icon": "🔊",
          "name": "Sound",
          "meaning": "sound / voice",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart",
          "meaning": "heart / intent",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 45,
    "kanji": "約束",
    "jp_reading": "yakusoku",
    "zh_pinyin": "yuēshù",
    "meaning_en": "JP: promise or appointment; ZH: restrain/restrict",
    "relation": "half_friend",
    "fun_fact": "In Chinese, yueshu means to restrict or bind behavior, whereas in Japanese, yakusoku highlights the mutual promise binding both parties.",
    "clues": [
      "Once you make a _____, people count on you to keep it.",
      "Company guidelines _____ staff from disclosing client records."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "left",
      "breakdown": "糸 (cord / bind) + 勺 (promise / brief) + 束 (bind / bundle)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "cord / bind",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "勺",
          "icon": "🤝",
          "name": "Ladle / Compact",
          "meaning": "promise / brief",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "束",
          "icon": "🪢",
          "name": "Bundle",
          "meaning": "bind / bundle",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 46,
    "kanji": "案内",
    "jp_reading": "annai",
    "zh_pinyin": "ànnèi",
    "meaning_en": "JP: guidance/tour or invitation; ZH: inside the judicial case",
    "relation": "false_friend",
    "fun_fact": "Originally referring to knowing the inner details of an affair, Japanese turned annai into the standard word for guiding tourists and visitors.",
    "clues": [
      "A staff member met us at the lobby to provide _____.",
      "Investigators examined every document filed inside _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "宀",
      "icon": "🏠",
      "name": "Roof / Home",
      "position": "whole",
      "breakdown": "宀 (roof / house) + 内 (inside / inner)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "内",
          "icon": "📥",
          "name": "Inside",
          "meaning": "inside / inner",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 47,
    "kanji": "注意",
    "jp_reading": "chūi",
    "zh_pinyin": "zhùyì",
    "meaning_en": "JP: warning, caution, or reprimand; ZH: pay attention to",
    "relation": "half_friend",
    "fun_fact": "While both mean focusing conscious intention, Japanese frequently uses chui as a stern disciplinary scolding or hazard warning.",
    "clues": [
      "The sign posted near the cliff issued a clear _____.",
      "Drivers need to pay extra _____ at unmarked intersections."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 音 (sound / voice) + 心 (heart / intent)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "音",
          "icon": "🔊",
          "name": "Sound",
          "meaning": "sound / voice",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart",
          "meaning": "heart / intent",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 48,
    "kanji": "趣味",
    "jp_reading": "shumi",
    "zh_pinyin": "qùwèi",
    "meaning_en": "JP: personal hobby; ZH: interesting flavor or amusement",
    "relation": "half_friend",
    "fun_fact": "In Chinese, quwei expresses delightfulness or zest, while Japanese turned it into the standard category for personal leisure hobbies.",
    "clues": [
      "Restoring old bicycles has become his favorite weekend _____.",
      "Her dry humor brought unexpected _____ to the discussion."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "走",
      "icon": "🏃",
      "name": "Run / Move",
      "position": "whole",
      "breakdown": "走 (run / walk) + 口 (mouth / voice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "走",
          "icon": "🏃",
          "name": "Run / Move",
          "meaning": "run / walk",
          "jaMeaning": "run",
          "zhMeaning": "walk / go",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 49,
    "kanji": "格好",
    "jp_reading": "kakkō",
    "zh_pinyin": "géhǎo",
    "meaning_en": "JP: personal appearance/shape; ZH: standard good",
    "relation": "false_friend",
    "fun_fact": "In Japanese, kakko describes one's outward style or posture, forming phrases like kakkoii (stylish), which makes little sense directly in Chinese.",
    "clues": [
      "He straightened his collar in the mirror to check his _____.",
      "The batch passed inspection because every unit was _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "木",
      "icon": "🌳",
      "name": "Wood / Tree",
      "position": "whole",
      "breakdown": "木 (wood / tree) + 女 (mother / woman) + 子 (child / fondness)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "女",
          "icon": "👩",
          "name": "Woman",
          "meaning": "mother / woman",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / fondness",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 50,
    "kanji": "結構",
    "jp_reading": "kekkō",
    "zh_pinyin": "jiégòu",
    "meaning_en": "JP: fine/splendid or quite; ZH: physical/abstract structure",
    "relation": "half_friend",
    "fun_fact": "Originally describing the well-balanced construction of an architectural edifice, Japanese evolved it into an expression of satisfactory perfection.",
    "clues": [
      "That portion was _____ filling—I couldn’t eat another bite.",
      "Architects reinforced the internal _____ of the old hall."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "left",
      "breakdown": "糸 (thread / cord) + 吉 (tie / bind) + 構 (build / structure)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / cord",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "吉",
          "icon": "🎀",
          "name": "Auspicious",
          "meaning": "tie / bind",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "構",
          "icon": "🏗️",
          "name": "Build / Structure",
          "meaning": "build / structure",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 51,
    "kanji": "世界",
    "jp_reading": "sekai",
    "zh_pinyin": "shìjiè",
    "meaning_en": "world/universe",
    "relation": "true_friend",
    "fun_fact": "A Buddhist loanword combining time (shi/se) and spatial boundaries (jie/kai), universally shared between both modern languages.",
    "clues": [
      "Satellites orbit high above the curve of the _____.",
      "Satellites orbit high above the curve of the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "一",
      "icon": "1️⃣",
      "name": "One / Horizon",
      "position": "whole",
      "breakdown": "一 (one / unity) + 田 (field / land)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "一",
          "icon": "1️⃣",
          "name": "One / Horizon",
          "meaning": "one / unity",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "田",
          "icon": "🌾",
          "name": "Field",
          "meaning": "field / land",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 52,
    "kanji": "学校",
    "jp_reading": "gakkō",
    "zh_pinyin": "xuéxiào",
    "meaning_en": "school",
    "relation": "true_friend",
    "fun_fact": "Shared classical term used continuously across the Sinosphere to denote educational institutions.",
    "clues": [
      "The morning bell rang just as students reached the _____.",
      "The morning bell rang just as students reached the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "子",
      "icon": "👶",
      "name": "Child",
      "position": "whole",
      "breakdown": "子 (child / offspring) + 木 (wood / building) + 交 (exchange / learn)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood",
          "meaning": "wood / building",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "交",
          "icon": "🤝",
          "name": "Cross",
          "meaning": "exchange / learn",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 53,
    "kanji": "電話",
    "jp_reading": "denwa",
    "zh_pinyin": "diànhuà",
    "meaning_en": "telephone",
    "relation": "true_friend",
    "fun_fact": "Coined in Japan during the Meiji era as a kanji neologism for telephone, it was subsequently re-imported into modern Chinese.",
    "clues": [
      "She reached across the desk when the _____ started ringing.",
      "She reached across the desk when the _____ started ringing."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "雨",
      "icon": "🌧️",
      "name": "Weather / Sky",
      "position": "whole",
      "breakdown": "雨 (rain / weather) + 言 (words / speech) + 舌 (tongue / speak)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "雨",
          "icon": "🌧️",
          "name": "Weather / Sky",
          "meaning": "rain / weather",
          "jaMeaning": "rain / electric",
          "zhMeaning": "rain / weather",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "words / speech",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "舌",
          "icon": "👅",
          "name": "Tongue",
          "meaning": "tongue / speak",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 54,
    "kanji": "時間",
    "jp_reading": "jikan",
    "zh_pinyin": "shíjiān",
    "meaning_en": "time/interval",
    "relation": "true_friend",
    "fun_fact": "Used identically in both languages to represent temporal duration and hours.",
    "clues": [
      "Keep an eye on the clock so we don’t lose track of _____.",
      "Keep an eye on the clock so we don’t lose track of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "日",
      "icon": "☀️",
      "name": "Sun",
      "position": "left",
      "breakdown": "日 (sun / time) + 寺 (hour / watch) + 門 (gate / doors) + 日 (interval / space)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "日",
          "icon": "☀️",
          "name": "Sun",
          "meaning": "sun / time",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "寺",
          "icon": "🛕",
          "name": "Temple",
          "meaning": "hour / watch",
          "jaMeaning": "clock / hour",
          "zhMeaning": "timepiece / hour",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "門",
          "icon": "🚪",
          "name": "Gate",
          "meaning": "gate / doors",
          "position": "surround"
        },
        {
          "charIndex": 1,
          "glyph": "日",
          "icon": "☀️",
          "name": "Sun / Gap",
          "meaning": "interval / space",
          "jaMeaning": "human / interval",
          "zhMeaning": "mortal world / space",
          "position": "center"
        }
      ]
    }
  },
  {
    "id": 55,
    "kanji": "文化",
    "jp_reading": "bunka",
    "zh_pinyin": "wénhuà",
    "meaning_en": "culture/civilization",
    "relation": "true_friend",
    "fun_fact": "Originally meaning transforming people through literature and virtue, it became the established Sino-Japanese translation for Western culture.",
    "clues": [
      "Festivals, cuisine, and folklore all reflect local _____.",
      "Festivals, cuisine, and folklore all reflect local _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "文",
      "icon": "📜",
      "name": "Writing / Culture",
      "position": "whole",
      "breakdown": "文 (writing / script) + 匕 (change / turn)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "文",
          "icon": "📜",
          "name": "Writing / Culture",
          "meaning": "writing / script",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "匕",
          "icon": "🥄",
          "name": "Spoon / Change",
          "meaning": "change / turn",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 56,
    "kanji": "経済",
    "jp_reading": "keizai",
    "zh_pinyin": "jīngjì",
    "meaning_en": "economy/economics",
    "relation": "true_friend",
    "fun_fact": "Truncated from the classical Chinese idiom keisei saimin (governing the state and relieving the people's suffering) to translate political economy.",
    "clues": [
      "Exports and consumer spending drive growth across the _____.",
      "Exports and consumer spending drive growth across the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "whole",
      "breakdown": "糸 (thread / tie) + 済 (settle / finish)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / tie",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "済",
          "icon": "✅",
          "name": "Settle / Finish",
          "meaning": "settle / finish",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 57,
    "kanji": "社会",
    "jp_reading": "shakai",
    "zh_pinyin": "shèhuì",
    "meaning_en": "society",
    "relation": "true_friend",
    "fun_fact": "Originally communal altar assemblies in ancient China; inverted and repurposed in Meiji Japan to translate society, then re-adopted into Chinese.",
    "clues": [
      "Shared norms and institutions hold modern _____ together.",
      "Shared norms and institutions hold modern _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "礻",
      "icon": "⛩️",
      "name": "Altar (示)",
      "position": "left",
      "breakdown": "礻 (sacred / community) + 土 (land / community) + 人 (gather / people) + 云 (meet / speak)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "礻",
          "icon": "⛩️",
          "name": "Altar (示)",
          "meaning": "sacred / community",
          "jaMeaning": "company / shrine",
          "zhMeaning": "society / association",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "land / community",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person / Roof",
          "meaning": "gather / people",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "云",
          "icon": "☁️",
          "name": "Speak / Cloud",
          "meaning": "meet / speak",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 58,
    "kanji": "科学",
    "jp_reading": "kagaku",
    "zh_pinyin": "kēxué",
    "meaning_en": "science",
    "relation": "true_friend",
    "fun_fact": "Coined by Japanese scholar Nishi Amane in 1874 to express specialized discipline-based study, becoming standard across East Asia.",
    "clues": [
      "Careful experiments and peer review form the backbone of _____.",
      "Careful experiments and peer review form the backbone of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "禾",
      "icon": "🌱",
      "name": "Grain Stalk",
      "position": "whole",
      "breakdown": "禾 (grain / harvest) + 子 (child / offspring)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "禾",
          "icon": "🌱",
          "name": "Grain Stalk",
          "meaning": "grain / harvest",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 59,
    "kanji": "歴史",
    "jp_reading": "rekishi",
    "zh_pinyin": "lìshǐ",
    "meaning_en": "history",
    "relation": "true_friend",
    "fun_fact": "Both characters date back millennia in Chinese texts to document passed calendars and chroniclers, remaining identical in meaning.",
    "clues": [
      "Archaeologists study artifacts to piece together ancient _____.",
      "Archaeologists study artifacts to piece together ancient _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "歴",
      "icon": "📜",
      "name": "History",
      "position": "whole",
      "breakdown": "歴 (pass / history) + 史 (scribe / history)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "歴",
          "icon": "📜",
          "name": "History",
          "meaning": "pass / history",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "史",
          "icon": "📖",
          "name": "Chronicler",
          "meaning": "scribe / history",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 60,
    "kanji": "音楽",
    "jp_reading": "ongaku",
    "zh_pinyin": "yīnyuè",
    "meaning_en": "music",
    "relation": "true_friend",
    "fun_fact": "Literally organized tone and joyous harmony; found in ancient texts like the Book of Rites and shared without semantic drift.",
    "clues": [
      "The quartet tuned their instruments before playing _____.",
      "The quartet tuned their instruments before playing _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "立",
      "icon": "🗣️",
      "name": "Stand / Voice",
      "position": "top",
      "breakdown": "立 (rise / utter) + 日 (sound / tone) + 木 (wood / tree)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "立",
          "icon": "🗣️",
          "name": "Stand / Voice",
          "meaning": "rise / utter",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "日",
          "icon": "🎵",
          "name": "Mouth / Tone",
          "meaning": "sound / tone",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 61,
    "kanji": "旅行",
    "jp_reading": "ryokō",
    "zh_pinyin": "lǚxíng",
    "meaning_en": "travel/journey",
    "relation": "true_friend",
    "fun_fact": "Used across East Asia to represent travel, combining military dispatch encampment (lu) with journeying forward (xing).",
    "clues": [
      "They booked train passes for an autumn _____ through the mountains.",
      "They booked train passes for an autumn _____ through the mountains."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "方",
      "icon": "🧭",
      "name": "Direction / Square",
      "position": "whole",
      "breakdown": "方 (direction / method) + 彳 (walk / step)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "方",
          "icon": "🧭",
          "name": "Direction / Square",
          "meaning": "direction / method",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "彳",
          "icon": "🚶",
          "name": "Step",
          "meaning": "walk / step",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 62,
    "kanji": "運動",
    "jp_reading": "undō",
    "zh_pinyin": "yùndòng",
    "meaning_en": "physical exercise or campaign",
    "relation": "true_friend",
    "fun_fact": "Both languages use this term identically for both physical athletic sports and socio-political grassroots movements.",
    "clues": [
      "Regular stretching and brisk _____ improve sleep and stamina.",
      "Regular stretching and brisk _____ improve sleep and stamina."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "wrap-bl",
      "breakdown": "辶 (move / carry) + 軍 (transport / fate) + 力 (strength / effort)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "move / carry",
          "position": "wrap-bl"
        },
        {
          "charIndex": 0,
          "glyph": "軍",
          "icon": "🚚",
          "name": "Transport / Army",
          "meaning": "transport / fate",
          "position": "inner-tr"
        },
        {
          "charIndex": 1,
          "glyph": "力",
          "icon": "💪",
          "name": "Power / Effort",
          "meaning": "strength / effort",
          "jaMeaning": "effort / study",
          "zhMeaning": "effort / force",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 63,
    "kanji": "病院",
    "jp_reading": "byōin",
    "zh_pinyin": "bìngyuàn",
    "meaning_en": "hospital",
    "relation": "true_friend",
    "fun_fact": "A compound combining sickness and institutional hall, shared universally across Chinese and Japanese medical systems.",
    "clues": [
      "The ambulance pulled up to the emergency entrance of the _____.",
      "The ambulance pulled up to the emergency entrance of the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "疒",
      "icon": "🏥",
      "name": "Sickness",
      "position": "wrap-tl",
      "breakdown": "疒 (illness bed) + 丙 (disease / sick) + 阝 (walled compound) + 完 (hall / temple)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "疒",
          "icon": "🏥",
          "name": "Sickness",
          "meaning": "illness bed",
          "position": "wrap-tl"
        },
        {
          "charIndex": 0,
          "glyph": "丙",
          "icon": "🤒",
          "name": "Ailment",
          "meaning": "disease / sick",
          "position": "inner-br"
        },
        {
          "charIndex": 1,
          "glyph": "阝",
          "icon": "🏘️",
          "name": "Mound / Wall",
          "meaning": "walled compound",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "完",
          "icon": "🏛️",
          "name": "Complete / Hall",
          "meaning": "hall / temple",
          "jaMeaning": "Buddhist temple / hospital",
          "zhMeaning": "courtyard / institution",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 64,
    "kanji": "警察",
    "jp_reading": "keisatsu",
    "zh_pinyin": "jǐngchá",
    "meaning_en": "police",
    "relation": "true_friend",
    "fun_fact": "A Meiji Japanese administrative coinage derived from watchful observation that was adopted wholesale into modern Chinese law enforcement.",
    "clues": [
      "Detectives from the local _____ interviewed witnesses at the scene.",
      "Detectives from the local _____ interviewed witnesses at the scene."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "讠/言",
      "icon": "💬",
      "name": "Speech",
      "position": "whole",
      "breakdown": "讠/言 (speech / words) + 察 (observe / inspect)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "讠/言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "察",
          "icon": "🔍",
          "name": "Inspect",
          "meaning": "observe / inspect",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 65,
    "kanji": "銀行",
    "jp_reading": "ginkō",
    "zh_pinyin": "yínháng",
    "meaning_en": "bank/financial institution",
    "relation": "true_friend",
    "fun_fact": "Formed in Japan combining silver (gin) with mercantile guild (ko/hang), becoming the standard banking term throughout the Sinosphere.",
    "clues": [
      "He walked into the downtown _____ to open a savings account.",
      "He walked into the downtown _____ to open a savings account."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "金",
      "icon": "🪙",
      "name": "Metal / Gold",
      "position": "left",
      "breakdown": "金 (metal / ore) + 艮 (silver) + 彳 (walk / step)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "金",
          "icon": "🪙",
          "name": "Metal / Gold",
          "meaning": "metal / ore",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "艮",
          "icon": "🥈",
          "name": "Still / Bright",
          "meaning": "silver",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "彳",
          "icon": "🚶",
          "name": "Step",
          "meaning": "walk / step",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 66,
    "kanji": "平和",
    "jp_reading": "heiwa",
    "zh_pinyin": "pínghé",
    "meaning_en": "peace/harmony",
    "relation": "true_friend",
    "fun_fact": "In Chinese, both heping and pinghe are used, with pinghe emphasizing tranquil mildness, whereas Japanese standardized heiwa for geopolitical peace.",
    "clues": [
      "Diplomats worked for months to negotiate lasting _____.",
      "Diplomats worked for months to negotiate lasting _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "干",
      "icon": "⚖️",
      "name": "Dry / Even",
      "position": "whole",
      "breakdown": "干 (even / shield) + 禾 (grain / harvest)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "干",
          "icon": "⚖️",
          "name": "Dry / Even",
          "meaning": "even / shield",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "禾",
          "icon": "🌱",
          "name": "Grain Stalk",
          "meaning": "grain / harvest",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 67,
    "kanji": "自然",
    "jp_reading": "shizen",
    "zh_pinyin": "zìrán",
    "meaning_en": "nature/natural",
    "relation": "true_friend",
    "fun_fact": "Originally a philosophical Daoist term meaning of its own accord, it was adapted to translate the Western physical concept of nature.",
    "clues": [
      "Spending weekends in the woods helps you reconnect with _____.",
      "Spending weekends in the woods helps you reconnect with _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "自",
      "icon": "🪞",
      "name": "Self / Origin",
      "position": "whole",
      "breakdown": "自 (self / natural) + 灬/火 (fire / heat)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "自",
          "icon": "🪞",
          "name": "Self / Origin",
          "meaning": "self / natural",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "灬/火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "jaMeaning": "fire / smoke",
          "zhMeaning": "fire / heat",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 68,
    "kanji": "態度",
    "jp_reading": "taido",
    "zh_pinyin": "tàidu",
    "meaning_en": "attitude/bearing",
    "relation": "true_friend",
    "fun_fact": "Both languages use this word to evaluate both physical body demeanor and psychological posture toward circumstances.",
    "clues": [
      "A calm, constructive _____ makes difficult teamwork smoother.",
      "A calm, constructive _____ makes difficult teamwork smoother."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "忄/心",
      "icon": "❤️",
      "name": "Heart / Mind",
      "position": "whole",
      "breakdown": "忄/心 (heart / emotion) + 广 (shelter / hall)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "忄/心",
          "icon": "❤️",
          "name": "Heart / Mind",
          "meaning": "heart / emotion",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "广",
          "icon": "🏛️",
          "name": "Building",
          "meaning": "shelter / hall",
          "jaMeaning": "floor / hall",
          "zhMeaning": "bed / hall",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 69,
    "kanji": "成功",
    "jp_reading": "seikō",
    "zh_pinyin": "chénggōng",
    "meaning_en": "success/achievement",
    "relation": "true_friend",
    "fun_fact": "A perfectly identical compound dating back to antiquity meaning achieving accomplishment.",
    "clues": [
      "Months of late nights finally paid off with the launch’s _____.",
      "Months of late nights finally paid off with the launch’s _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "戈",
      "icon": "⚔️",
      "name": "Halberd / Self",
      "position": "whole",
      "breakdown": "戈 (weapon / self) + 力 (strength / effort)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "戈",
          "icon": "⚔️",
          "name": "Halberd / Self",
          "meaning": "weapon / self",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "力",
          "icon": "💪",
          "name": "Power / Effort",
          "meaning": "strength / effort",
          "jaMeaning": "effort / study",
          "zhMeaning": "effort / force",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 70,
    "kanji": "簡単",
    "jp_reading": "kantan",
    "zh_pinyin": "jiǎndān",
    "meaning_en": "simple/uncomplicated",
    "relation": "true_friend",
    "fun_fact": "Combining bamboo tally strip (jian) and single slip (dan), signifying brevity and ease across both cultures.",
    "clues": [
      "The setup was so _____ that nobody needed to read the manual.",
      "The setup was so _____ that nobody needed to read the manual."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "竹",
      "icon": "🎋",
      "name": "Bamboo",
      "position": "whole",
      "breakdown": "竹 (bamboo / craft) + 単 (simple / single)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "竹",
          "icon": "🎋",
          "name": "Bamboo",
          "meaning": "bamboo / craft",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "単",
          "icon": "🔹",
          "name": "Simple / Single",
          "meaning": "simple / single",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 71,
    "kanji": "留守",
    "jp_reading": "rusu",
    "zh_pinyin": "liúshǒu",
    "meaning_en": "JP: away from home / absent; ZH: stay behind to guard",
    "relation": "false_friend",
    "fun_fact": "In classical Chinese, liushou meant remaining behind to defend a post while the master was away, but in Japanese, the meaning inverted to focus on the person being away.",
    "clues": [
      "We left the package by the porch since they were _____.",
      "Two guards stayed behind to _____ while the rest marched on."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "田",
      "icon": "🌾",
      "name": "Field",
      "position": "whole",
      "breakdown": "田 (field / land) + 寸 (measure / hand)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "田",
          "icon": "🌾",
          "name": "Field",
          "meaning": "field / land",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "寸",
          "icon": "📐",
          "name": "Inch / Hand",
          "meaning": "measure / hand",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 72,
    "kanji": "餅",
    "jp_reading": "mochi",
    "zh_pinyin": "bǐng",
    "meaning_en": "JP: pounded glutinous rice cake; ZH: wheat flatbread / pancake",
    "relation": "false_friend",
    "fun_fact": "In China, bing denotes flat wheat-flour foods like scallion pancakes, whereas in Japan, mochi refers exclusively to dense pounded glutinous rice cakes.",
    "clues": [
      "They toasted squares of chewy _____ over a small charcoal grill.",
      "Steam rose from golden _____ sizzling on the street vendor’s pan."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "飠/食",
      "icon": "🍜",
      "name": "Food",
      "position": "whole",
      "breakdown": "飠/食 (food / meal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "飠/食",
          "icon": "🍜",
          "name": "Food",
          "meaning": "food / meal",
          "jaMeaning": "food / meal",
          "zhMeaning": "food / flatbread",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 73,
    "kanji": "結束",
    "jp_reading": "kessoku",
    "zh_pinyin": "jiéshù",
    "meaning_en": "JP: solidarity / banding together; ZH: conclude / finish",
    "relation": "false_friend",
    "fun_fact": "Literally tying a bundle; Japanese took it metaphorically as people uniting firmly together, while Chinese used the binding of a bundle to denote bringing an affair to a close.",
    "clues": [
      "Crisis brought a remarkable sense of _____ among the neighbors.",
      "Everyone stood up to clap once the performance reached its _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "left",
      "breakdown": "糸 (thread / cord) + 吉 (tie / bind) + 束 (bind / bundle)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / cord",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "吉",
          "icon": "🎀",
          "name": "Auspicious",
          "meaning": "tie / bind",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "束",
          "icon": "🪢",
          "name": "Bundle",
          "meaning": "bind / bundle",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 74,
    "kanji": "挨拶",
    "jp_reading": "aisatsu",
    "zh_pinyin": "áizā",
    "meaning_en": "JP: greeting / polite salutation; ZH: suffer beating / endure scolding",
    "relation": "false_friend",
    "fun_fact": "Originating as a Zen dialogue term testing a disciple's enlightenment, it became daily pleasant greetings in Japan, whereas the individual characters in Chinese mean to endure physical abuse.",
    "clues": [
      "In Japan, bowing is an essential part of a polite _____.",
      "He braced himself for a stern _____ after missing the deadline."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "扌/手",
      "icon": "✋",
      "name": "Hand",
      "position": "whole",
      "breakdown": "扌/手 (hand / action) + 扌/手 (hand / action)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "扌/手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "扌/手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 75,
    "kanji": "人参",
    "jp_reading": "ninjin",
    "zh_pinyin": "rénshēn",
    "meaning_en": "JP: orange carrot; ZH: ginseng root",
    "relation": "false_friend",
    "fun_fact": "When carrots were introduced to Japan, their root resembled medicinal ginseng, so the name stuck to carrots, requiring modern Japanese to call true ginseng otane-ninjin or korai-ninjin.",
    "clues": [
      "She sliced bright orange _____ into rounds for the stew.",
      "The apothecary weighed dried _____ roots on a brass scale."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "人",
      "icon": "🧍",
      "name": "Person",
      "position": "whole",
      "breakdown": "人 (person / human) + 参 (join / attend)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "参",
          "icon": "🙋",
          "name": "Join / Attend",
          "meaning": "join / attend",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 76,
    "kanji": "大根",
    "jp_reading": "daikon",
    "zh_pinyin": "dàgēn",
    "meaning_en": "JP: giant white radish; ZH: big root",
    "relation": "false_friend",
    "fun_fact": "Literally big root; in Japanese it is the staple winter vegetable Raphanus sativus, while in Chinese it is simply an adjective-noun description of any thick plant root.",
    "clues": [
      "Grated _____ added a crisp, refreshing bite to the dish.",
      "Workers had to cut through a thick _____ blocking the pipe."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "大",
      "icon": "📏",
      "name": "Big / Person",
      "position": "whole",
      "breakdown": "大 (big / person) + 木 (tree / plant) + 艮 (root / base)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Plant",
          "meaning": "tree / plant",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "艮",
          "icon": "🌱",
          "name": "Still / Root",
          "meaning": "root / base",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 77,
    "kanji": "汽水",
    "jp_reading": "kisui",
    "zh_pinyin": "qìshuǐ",
    "meaning_en": "JP: brackish water; ZH: carbonated soft drink / soda",
    "relation": "false_friend",
    "fun_fact": "In Japanese, kisui is a technical ecological term for the mix of fresh and sea water where rivers meet the sea, whereas in Chinese it is the everyday word for soda.",
    "clues": [
      "Biologists sampled the _____ where the river meets the bay.",
      "She popped open a cold can of lemon _____ on the patio."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 水 (water / liquid)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 78,
    "kanji": "金玉",
    "jp_reading": "kintama",
    "zh_pinyin": "jīnyù",
    "meaning_en": "JP: testicles; ZH: gold and jade / treasured gems",
    "relation": "false_friend",
    "fun_fact": "In Chinese, jinyu signifies supreme elegance, wealth, and moral purity, while in colloquial Japanese, kintama bluntly refers to male anatomy.",
    "clues": [
      "He winced in pain after taking a foul ball to the _____.",
      "Glass cases displayed antique carvings of _____ from the dynasty."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "金",
      "icon": "🪙",
      "name": "Metal / Gold",
      "position": "whole",
      "breakdown": "金 (metal / coin) + 王 (jade / royal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "金",
          "icon": "🪙",
          "name": "Metal / Gold",
          "meaning": "metal / coin",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "王",
          "icon": "👑",
          "name": "Jade / King",
          "meaning": "jade / royal",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 79,
    "kanji": "無法",
    "jp_reading": "muhō",
    "zh_pinyin": "wúfǎ",
    "meaning_en": "JP: outrageous / lawless; ZH: unable to / no way",
    "relation": "false_friend",
    "fun_fact": "In Japanese, muho denotes brazen unlawful conduct, whereas in Chinese, wufa is a mundane grammatical modal verb meaning to have no way of doing something.",
    "clues": [
      "Citizens protested the official’s brazen, _____ conduct.",
      "Because the bridge was closed, trucks were _____ to cross."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "灬/火",
      "icon": "🔥",
      "name": "Fire",
      "position": "whole",
      "breakdown": "灬/火 (fire / heat) + 氵/水 (water / liquid)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "灬/火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "jaMeaning": "fire / smoke",
          "zhMeaning": "fire / heat",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 80,
    "kanji": "油断",
    "jp_reading": "yudan",
    "zh_pinyin": "yóuduàn",
    "meaning_en": "JP: carelessness / letting guard down; ZH: oil cut off / interruption of oil",
    "relation": "false_friend",
    "fun_fact": "Japanese legend traces yudan to Buddhist monks letting the oil lamp dry out during meditation, making it synonymous with fatal negligence, whereas Chinese reads it literally.",
    "clues": [
      "A split second of _____ let the opponent slip past the defense.",
      "A sudden _____ left the lamps flickering across the village."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 斤 (axe / fresh)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "斤",
          "icon": "🪓",
          "name": "Axe / Cut",
          "meaning": "axe / fresh",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 81,
    "kanji": "丈夫",
    "jp_reading": "jōbu",
    "zh_pinyin": "zhàngfu",
    "meaning_en": "JP: sturdy / robust / durable; ZH: husband",
    "relation": "false_friend",
    "fun_fact": "In ancient China, zhangfu was an adult man; in Chinese it evolved into the spouse term husband, while Japanese retained the physical association of male strength to mean durable or healthy.",
    "clues": [
      "This heavy-duty canvas bag is remarkably _____ for daily use.",
      "She waved across the crowded station to meet her _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "丈",
      "icon": "📏",
      "name": "Measure / Elder",
      "position": "whole",
      "breakdown": "丈 (measure / elder) + 大 (big / person)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "丈",
          "icon": "📏",
          "name": "Measure / Elder",
          "meaning": "measure / elder",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 82,
    "kanji": "痴漢",
    "jp_reading": "chikan",
    "zh_pinyin": "chīhàn",
    "meaning_en": "JP: commuter train groper / molester; ZH: foolish man / lovestruck fool",
    "relation": "false_friend",
    "fun_fact": "In Chinese literature, chihan is an affectionate or pitying term for an obsessed romantic, but in modern Japanese law and society, chikan denotes a public sexual harasser.",
    "clues": [
      "Station staff alerted officers after spotting a _____ on the platform.",
      "The novel told of a _____ hopelessly devoted to an unattainable love."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "疒",
      "icon": "🏥",
      "name": "Sickness",
      "position": "wrap-tl",
      "breakdown": "疒 (affliction) + 知 (dulled / foolish) + 氵/水 (water / liquid)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "疒",
          "icon": "🏥",
          "name": "Sickness",
          "meaning": "affliction",
          "position": "wrap-tl"
        },
        {
          "charIndex": 0,
          "glyph": "知",
          "icon": "😵",
          "name": "Know / Mind",
          "meaning": "dulled / foolish",
          "jaMeaning": "groper / pervert",
          "zhMeaning": "infatuated man",
          "position": "inner-br"
        },
        {
          "charIndex": 1,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 83,
    "kanji": "焼餅",
    "jp_reading": "yakimochi",
    "zh_pinyin": "shāobǐng",
    "meaning_en": "JP: romantic jealousy; ZH: baked sesame flatbread",
    "relation": "false_friend",
    "fun_fact": "In Japan, yakimochi is a pun on yaku (to burn / be jealous) and toasted rice cake, leading to idioms like yakimochi o yaku (to be jealous), which sounds like baking bread in Chinese.",
    "clues": [
      "He tried to hide his _____ when his partner praised another artist.",
      "Warm sesame _____ filled the bakery counter every morning."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "火",
      "icon": "🔥",
      "name": "Fire",
      "position": "left",
      "breakdown": "火 (fire / heat) + 尭 (roast / distill) + 飠/食 (food / meal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "尭",
          "icon": "♨️",
          "name": "High Heat",
          "meaning": "roast / distill",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "飠/食",
          "icon": "🍜",
          "name": "Food",
          "meaning": "food / meal",
          "jaMeaning": "food / meal",
          "zhMeaning": "food / flatbread",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 84,
    "kanji": "風船",
    "jp_reading": "fūsen",
    "zh_pinyin": "fēngchuán",
    "meaning_en": "JP: rubber toy balloon; ZH: sailboat / wind boat",
    "relation": "false_friend",
    "fun_fact": "Literally wind boat; in Edo Japan it originally referred to hot air aerostats before shrinking to ordinary rubber balloons, whereas in Chinese it historically meant wind-driven watercraft.",
    "clues": [
      "A bright red _____ drifted slowly up toward the rafters.",
      "Crew members adjusted the rigging on the wooden _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "風",
      "icon": "🌬️",
      "name": "Wind",
      "position": "whole",
      "breakdown": "風 (wind / air) + 舟 (boat / vessel)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "風",
          "icon": "🌬️",
          "name": "Wind",
          "meaning": "wind / air",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "舟",
          "icon": "⛵",
          "name": "Boat",
          "meaning": "boat / vessel",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 85,
    "kanji": "喧嘩",
    "jp_reading": "kenka",
    "zh_pinyin": "xuānhuá",
    "meaning_en": "JP: physical brawl or heated quarrel; ZH: loud hubbub / clamor",
    "relation": "false_friend",
    "fun_fact": "In Chinese, xuanhua describes an auditory disturbance such as an unruly crowd talking loudly, while in Japanese, kenka escalated into actual violent fighting or serious verbal disputes.",
    "clues": [
      "Passersby hurried past as two men broke into a loud _____.",
      "The _____ from the festival crowd could be heard blocks away."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "口",
      "icon": "👄",
      "name": "Mouth",
      "position": "whole",
      "breakdown": "口 (mouth / voice) + 口 (mouth / voice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 86,
    "kanji": "機嫌",
    "jp_reading": "kigen",
    "zh_pinyin": "jīxián",
    "meaning_en": "JP: mood / temper / state of mind; ZH: suspicion / animosity",
    "relation": "false_friend",
    "fun_fact": "Originating from avoiding Buddhist transgressions that arouse public dislike, Japanese shifted the word into asking about another's daily wellness or emotional state.",
    "clues": [
      "Everyone noticed she was in an unusually bright _____ today.",
      "To stay impartial, the board avoided any appearance of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "木",
      "icon": "🌳",
      "name": "Wood / Tree",
      "position": "whole",
      "breakdown": "木 (wood / tree) + 嫌 (dislike / averse)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "嫌",
          "icon": "😒",
          "name": "Dislike / Averse",
          "meaning": "dislike / averse",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 87,
    "kanji": "苦情",
    "jp_reading": "kujō",
    "zh_pinyin": "kǔqíng",
    "meaning_en": "JP: consumer complaint / objection; ZH: hard plight / bitter circumstances",
    "relation": "false_friend",
    "fun_fact": "In Chinese, kuqing evokes deep personal sorrow and tragic life difficulties, whereas Japanese business uses kujo for formal customer grievances and product complaints.",
    "clues": [
      "The hotline logged a formal _____ regarding the damaged package.",
      "Old letters recounted the villagers’ _____ during the famine."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "艹",
      "icon": "🌿",
      "name": "Plant / Grass",
      "position": "whole",
      "breakdown": "艹 (plant / herb) + 忄 (heart / emotion) + 青 (feeling / complaint)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Grass",
          "meaning": "plant / herb",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "忄",
          "icon": "❤️",
          "name": "Heart",
          "meaning": "heart / emotion",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "青",
          "icon": "🌿",
          "name": "Blue / Fresh",
          "meaning": "feeling / complaint",
          "jaMeaning": "complaint / feeling",
          "zhMeaning": "hardship / emotion",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 88,
    "kanji": "清楚",
    "jp_reading": "seiso",
    "zh_pinyin": "qīngchǔ",
    "meaning_en": "JP: modest / neat / graceful; ZH: clear / distinct",
    "relation": "false_friend",
    "fun_fact": "In Chinese, qingchu describes legibility or clarity of perception, while in Japanese, seiso describes a woman's pure, refined, and understated personal aesthetic.",
    "clues": [
      "Her tidy dress and calm demeanor gave a _____ impression.",
      "Please print the label in _____ letters so there’s no confusion."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵",
      "icon": "💧",
      "name": "Water",
      "position": "left",
      "breakdown": "氵 (water / liquid) + 青 (clear / refined) + 楚 (clear / pain)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "青",
          "icon": "✨",
          "name": "Pure / Clear",
          "meaning": "clear / refined",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "楚",
          "icon": "🌿",
          "name": "Clear / Pain",
          "meaning": "clear / pain",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 89,
    "kanji": "出頭",
    "jp_reading": "shuttō",
    "zh_pinyin": "chūtóu",
    "meaning_en": "JP: surrendering to police / appearing in court; ZH: stand out / make good in life",
    "relation": "false_friend",
    "fun_fact": "In Chinese, chutou means rising above the crowd and finding success, whereas in Japanese, shutto almost exclusively means turning oneself into authorities or showing up under legal summons.",
    "clues": [
      "Accompanied by his lawyer, he arrived at the station to _____.",
      "Through sheer grit, she managed to _____ in a competitive field."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "出",
      "icon": "🚪",
      "name": "Exit / Go Out",
      "position": "whole",
      "breakdown": "出 (sprout / exit) + 豆 (bean / vessel)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "出",
          "icon": "🚪",
          "name": "Exit / Go Out",
          "meaning": "sprout / exit",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "豆",
          "icon": "🫘",
          "name": "Bean",
          "meaning": "bean / vessel",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 90,
    "kanji": "仲間",
    "jp_reading": "nakama",
    "zh_pinyin": "zhòngjiān",
    "meaning_en": "JP: comrade / teammate / clique; ZH: in the middle of / among",
    "relation": "false_friend",
    "fun_fact": "In Chinese, zhongjian indicates spatial position in between objects, whereas in Japanese, nakama grew out of Edo trade guilds into close personal companionship.",
    "clues": [
      "He shared the trophy with every loyal _____ on the roster.",
      "A brass lamp sat squarely in the _____ of the long table."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻",
      "icon": "🧍",
      "name": "Person",
      "position": "left",
      "breakdown": "亻 (person) + 中 (between / relation) + 門 (gate / doors) + 日 (interval / space)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "中",
          "icon": "🎯",
          "name": "Middle",
          "meaning": "between / relation",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "門",
          "icon": "🚪",
          "name": "Gate",
          "meaning": "gate / doors",
          "position": "surround"
        },
        {
          "charIndex": 1,
          "glyph": "日",
          "icon": "☀️",
          "name": "Sun / Gap",
          "meaning": "interval / space",
          "jaMeaning": "human / interval",
          "zhMeaning": "mortal world / space",
          "position": "center"
        }
      ]
    }
  },
  {
    "id": 91,
    "kanji": "写真",
    "jp_reading": "shashin",
    "zh_pinyin": "xiězhēn",
    "meaning_en": "JP: photograph; ZH: portrait / realistic depiction / glamour photo shoot",
    "relation": "half_friend",
    "fun_fact": "Literally copying reality; in ancient China it meant painting lifelike human portraits, which Japan adopted to name camera photography in the 19th century.",
    "clues": [
      "She tucked a faded _____ inside the back cover of her diary.",
      "The gallery commissioned a realistic _____ of the founder."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "写",
      "icon": "📷",
      "name": "Copy / Write",
      "position": "whole",
      "breakdown": "写 (copy / write) + 真 (true / real)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "写",
          "icon": "📷",
          "name": "Copy / Write",
          "meaning": "copy / write",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "真",
          "icon": "✨",
          "name": "True / Real",
          "meaning": "true / real",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 92,
    "kanji": "荷物",
    "jp_reading": "nimotsu",
    "zh_pinyin": "hèwù",
    "meaning_en": "JP: baggage / luggage / package; ZH: commercial freight / payload",
    "relation": "half_friend",
    "fun_fact": "In Japanese, nimotsu covers personal everyday suitcases and mail parcels, whereas Chinese hewu leans toward commercial cargo transport.",
    "clues": [
      "Porters loaded the travelers’ _____ onto the overhead rack.",
      "Cranes lifted containers of commercial _____ off the cargo ship."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "荷",
      "icon": "📦",
      "name": "Load / Carry",
      "position": "whole",
      "breakdown": "荷 (load / carry) + 勿 (creature / thing)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "荷",
          "icon": "📦",
          "name": "Load / Carry",
          "meaning": "load / carry",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "勿",
          "icon": "🚫",
          "name": "Do Not / Thing",
          "meaning": "creature / thing",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 93,
    "kanji": "家族",
    "jp_reading": "kazoku",
    "zh_pinyin": "jiāzú",
    "meaning_en": "JP: immediate household family; ZH: extended clan / lineage",
    "relation": "half_friend",
    "fun_fact": "In Japanese, kazoku usually specifies the nuclear family living under one roof, whereas Chinese jiazu evokes multi-generational lineage clans and ancestral heritage.",
    "clues": [
      "Everyone in the immediate _____ gathered around the dinner table.",
      "Historians mapped the influential _____ across five centuries."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "宀",
      "icon": "🏠",
      "name": "Roof / Home",
      "position": "whole",
      "breakdown": "宀 (roof / house) + 方 (direction / method)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "方",
          "icon": "🧭",
          "name": "Direction / Square",
          "meaning": "direction / method",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 94,
    "kanji": "親友",
    "jp_reading": "shinyū",
    "zh_pinyin": "qīnyǒu",
    "meaning_en": "JP: best friend / bosom buddy; ZH: relatives and friends collectively",
    "relation": "half_friend",
    "fun_fact": "In Chinese, qinyou is a collective compound blending qinqi (relatives) and pengyou (friends), while in Japanese, shinyu is reserved for one's closest personal confidant.",
    "clues": [
      "Only a true _____ would drive across town at midnight to help.",
      "Invitations were sent to all _____ ahead of the celebration."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亲",
      "icon": "👨‍👩‍👧",
      "name": "Kin / Close",
      "position": "left",
      "breakdown": "亲 (parent / close) + 見 (look after / kin) + 友 (friend)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亲",
          "icon": "👨‍👩‍👧",
          "name": "Kin / Close",
          "meaning": "parent / close",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "見",
          "icon": "👁️",
          "name": "See / Watch",
          "meaning": "look after / kin",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "友",
          "icon": "🤝",
          "name": "Friend",
          "meaning": "friend",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 95,
    "kanji": "演出",
    "jp_reading": "enshutsu",
    "zh_pinyin": "yǎnchū",
    "meaning_en": "JP: stage or film directing; ZH: theatrical performance / show",
    "relation": "half_friend",
    "fun_fact": "In Chinese, yanchu is the physical act of performing on stage, while Japanese enshutsu specifically highlights the directorial vision behind a production.",
    "clues": [
      "Critics praised the subtle _____ that brought the script to life.",
      "Seats filled quickly before tonight’s opening _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 出 (sprout / exit)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "出",
          "icon": "🚪",
          "name": "Exit / Go Out",
          "meaning": "sprout / exit",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 96,
    "kanji": "発表",
    "jp_reading": "happyō",
    "zh_pinyin": "fābiǎo",
    "meaning_en": "JP: academic or public presentation; ZH: publish / air opinions",
    "relation": "half_friend",
    "fun_fact": "While both mean making something known outward, Japanese students and researchers constantly do happyo in the sense of oral presentations.",
    "clues": [
      "Each researcher had fifteen minutes to give their _____.",
      "The committee will _____ its official findings tomorrow morning."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "発",
      "icon": "📤",
      "name": "Emit / Depart",
      "position": "whole",
      "breakdown": "発 (emit / depart) + 表 (surface / table)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "発",
          "icon": "📤",
          "name": "Emit / Depart",
          "meaning": "emit / depart",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "表",
          "icon": "📋",
          "name": "Surface / Table",
          "meaning": "surface / table",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 97,
    "kanji": "差別",
    "jp_reading": "sabetsu",
    "zh_pinyin": "chābié",
    "meaning_en": "JP: social discrimination / prejudice; ZH: variance / disparity",
    "relation": "half_friend",
    "fun_fact": "In Chinese, chabie neutrally describes factual differences between two quantities, whereas Japanese sabetsu carry a heavy connotation of unfair social bias.",
    "clues": [
      "New policies aim to eliminate unfair _____ in hiring.",
      "A sharp _____ in altitude made the air noticeably cooler."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "工",
      "icon": "🔧",
      "name": "Work / Craft",
      "position": "whole",
      "breakdown": "工 (work / craft) + 刂/刀 (blade / cut)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "工",
          "icon": "🔧",
          "name": "Work / Craft",
          "meaning": "work / craft",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "刂/刀",
          "icon": "⚔️",
          "name": "Blade / Cut",
          "meaning": "blade / cut",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 98,
    "kanji": "道具",
    "jp_reading": "dōgu",
    "zh_pinyin": "dàojù",
    "meaning_en": "JP: household tool / implement; ZH: stage prop / theatrical accessory",
    "relation": "half_friend",
    "fun_fact": "Originally Buddhist utensils assisting enlightenment, Chinese narrowed daoju down to theatrical stage props, while Japanese expanded dogu to all physical hand tools.",
    "clues": [
      "Every _____ in the workshop was hung neatly above the bench.",
      "Backstage crew checked each _____ before the spotlight came on."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "wrap-bl",
      "breakdown": "辶 (road / travel) + 首 (way / art) + 具 (tool / prepare)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "road / travel",
          "position": "wrap-bl"
        },
        {
          "charIndex": 0,
          "glyph": "首",
          "icon": "🧭",
          "name": "Head / Lead",
          "meaning": "way / art",
          "jaMeaning": "tool / martial art",
          "zhMeaning": "prop / way",
          "position": "inner-tr"
        },
        {
          "charIndex": 1,
          "glyph": "具",
          "icon": "🧰",
          "name": "Tool / Prepare",
          "meaning": "tool / prepare",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 99,
    "kanji": "夢中",
    "jp_reading": "muchū",
    "zh_pinyin": "mèngzhōng",
    "meaning_en": "JP: engrossed / head over heels; ZH: inside a dream",
    "relation": "half_friend",
    "fun_fact": "Literally inside a dream; Chinese uses it literally for dreams during sleep, while Japanese developed it into waking obsession with a hobby or passion.",
    "clues": [
      "He was so _____ in his novel that he missed his train stop.",
      "In her _____, she wandered through a city floating in the sky."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "夕",
      "icon": "🌆",
      "name": "Evening / Outside",
      "position": "whole",
      "breakdown": "夕 (evening / outer) + 中 (middle / center)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "夕",
          "icon": "🌆",
          "name": "Evening / Outside",
          "meaning": "evening / outer",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "中",
          "icon": "🎯",
          "name": "Center",
          "meaning": "middle / center",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 100,
    "kanji": "浮気",
    "jp_reading": "uwaki",
    "zh_pinyin": "fúqì",
    "meaning_en": "JP: extramarital affair / cheating; ZH: superficial floating air / frivolity",
    "relation": "half_friend",
    "fun_fact": "Originating as an adjective for an unsteady, drifting mind, Japanese focused uwaki specifically onto romantic infidelity.",
    "clues": [
      "Trust vanished once she uncovered his secret _____.",
      "Reviewers dismissed the show as shallow, passing _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 气 (air / energy)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "气",
          "icon": "💨",
          "name": "Air / Spirit",
          "meaning": "air / energy",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 101,
    "kanji": "覚悟",
    "jp_reading": "kakugo",
    "zh_pinyin": "juéwù",
    "meaning_en": "JP: mental preparedness for the worst; ZH: philosophical awareness / awakening",
    "relation": "half_friend",
    "fun_fact": "In Buddhist terminology, both meant achieving spiritual awakening, but modern Japanese hardened kakugo into bracing oneself for sacrifice or danger.",
    "clues": [
      "Stepping onto the stage required quiet _____ for whatever happened.",
      "Years of reflection brought him a sudden sense of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "覚",
      "icon": "🧠",
      "name": "Awake / Remember",
      "position": "whole",
      "breakdown": "覚 (awake / remember) + 忄/心 (heart / emotion)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "覚",
          "icon": "🧠",
          "name": "Awake / Remember",
          "meaning": "awake / remember",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "忄/心",
          "icon": "❤️",
          "name": "Heart / Mind",
          "meaning": "heart / emotion",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 102,
    "kanji": "交代",
    "jp_reading": "kōtai",
    "zh_pinyin": "jiāodài",
    "meaning_en": "JP: shift relief / substitution; ZH: handover / explain / confess",
    "relation": "half_friend",
    "fun_fact": "While both stem from alternating roles, Chinese jiaodai often carries the imperative of answering to superiors or confessing errors.",
    "clues": [
      "Relief staff clocked in at six to _____ with the afternoon crew.",
      "He stayed an extra hour to _____ his notes to his replacement."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亠",
      "icon": "🎩",
      "name": "Lid / Head",
      "position": "top",
      "breakdown": "亠 (lid / head) + 父 (crossed legs / mix) + 亻 (person) + 弋 (substitute / era)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亠",
          "icon": "🎩",
          "name": "Lid / Head",
          "meaning": "lid / head",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "父",
          "icon": "🦵",
          "name": "Crossed Legs",
          "meaning": "crossed legs / mix",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "亻",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "弋",
          "icon": "🔄",
          "name": "Stake / Replace",
          "meaning": "substitute / era",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 103,
    "kanji": "宿題",
    "jp_reading": "shukudai",
    "zh_pinyin": "xiùtí",
    "meaning_en": "JP: school homework; ZH: long-pending question / historical unresolved issue",
    "relation": "half_friend",
    "fun_fact": "Literally an old topic staying overnight; Chinese diplomats use it for long-standing territorial disputes, while Japanese schoolkids dread it as nightly homework.",
    "clues": [
      "Students turned in their completed _____ at the start of class.",
      "That territorial question remained an unresolved _____ for decades."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "宀",
      "icon": "🏠",
      "name": "Roof / Home",
      "position": "whole",
      "breakdown": "宀 (roof / house) + 頁 (head / page)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "頁",
          "icon": "👤",
          "name": "Head / Page",
          "meaning": "head / page",
          "jaMeaning": "head / mind",
          "zhMeaning": "head / start",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 104,
    "kanji": "講義",
    "jp_reading": "kōgi",
    "zh_pinyin": "jiǎngyì",
    "meaning_en": "JP: university classroom lecture; ZH: printed lecture notes / study brochure",
    "relation": "half_friend",
    "fun_fact": "In Japan, kogi is the verbal lecture delivered by a professor, while Chinese historically designated the printed pamphlet or handout summarizing the course.",
    "clues": [
      "Nearly three hundred freshmen attended the opening _____.",
      "She reviewed the printed _____ before taking the quiz."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "讠/言",
      "icon": "💬",
      "name": "Speech",
      "position": "whole",
      "breakdown": "讠/言 (speech / words) + 羊 (duty / bond) + 我 (righteous / bond)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "讠/言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "羊",
          "icon": "⚖️",
          "name": "Righteous / Duty",
          "meaning": "duty / bond",
          "jaMeaning": "in-law / adoptive",
          "zhMeaning": "adoptive / sworn",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "我",
          "icon": "🤝",
          "name": "Self / Pledge",
          "meaning": "righteous / bond",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 105,
    "kanji": "映画",
    "jp_reading": "eiga",
    "zh_pinyin": "yìnghuà",
    "meaning_en": "JP: motion picture / film; ZH: reflected picture (archaic for cinema)",
    "relation": "half_friend",
    "fun_fact": "Japan popularized eiga as moving pictures projected with light, which was used in early Republican China before being largely superseded by dianying (electric shadow).",
    "clues": [
      "Lights dimmed as previews rolled before the feature _____.",
      "Archives preserved reels of early silent _____ from the 1920s."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "日",
      "icon": "☀️",
      "name": "Sun / Time",
      "position": "whole",
      "breakdown": "日 (sun / time) + 画 (frame / drawing)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "日",
          "icon": "☀️",
          "name": "Sun / Time",
          "meaning": "sun / time",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "画",
          "icon": "🖼️",
          "name": "Picture",
          "meaning": "frame / drawing",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 106,
    "kanji": "外人",
    "jp_reading": "gaijin",
    "zh_pinyin": "wàirén",
    "meaning_en": "JP: foreign national; ZH: stranger / someone outside the inner circle",
    "relation": "half_friend",
    "fun_fact": "In Chinese, wairen is anyone unrelated or outside a private group, while Japanese gaijin became the standard colloquial term for a non-Japanese foreigner.",
    "clues": [
      "Locals immediately recognized the lost hiker as a _____.",
      "Private family matters were rarely shared with an _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "夕",
      "icon": "🌆",
      "name": "Evening / Outside",
      "position": "whole",
      "breakdown": "夕 (evening / outer) + 人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "夕",
          "icon": "🌆",
          "name": "Evening / Outside",
          "meaning": "evening / outer",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 107,
    "kanji": "算数",
    "jp_reading": "sansū",
    "zh_pinyin": "suànshù",
    "meaning_en": "JP: elementary school mathematics; ZH: count / hold valid / elementary arithmetic",
    "relation": "half_friend",
    "fun_fact": "Japanese elementary schools partition mathematics into sansu for young children and sugaku for secondary school, while Chinese also uses suanshu idiomatically for keeping one's word.",
    "clues": [
      "Third-graders practiced fractions during morning _____ class.",
      "In this town, a handshake makes any agreement _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "竹",
      "icon": "🎋",
      "name": "Bamboo",
      "position": "whole",
      "breakdown": "竹 (bamboo / craft) + 数 (number / count)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "竹",
          "icon": "🎋",
          "name": "Bamboo",
          "meaning": "bamboo / craft",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "数",
          "icon": "🔢",
          "name": "Number / Count",
          "meaning": "number / count",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 108,
    "kanji": "郵便",
    "jp_reading": "yūbin",
    "zh_pinyin": "yóubiàn",
    "meaning_en": "JP: postal mail service; ZH: convenient mail delivery",
    "relation": "half_friend",
    "fun_fact": "Coined during the early Meiji postal modernization led by Maejima Hisoka, combining ancient relay courier stations (yu) with convenience (bin).",
    "clues": [
      "She dropped the birthday card into the corner _____ slot.",
      "Priority _____ carried the signed contract overnight."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "郵",
      "icon": "📮",
      "name": "Mail / Post",
      "position": "whole",
      "breakdown": "郵 (mail / post) + 亻/人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "郵",
          "icon": "📮",
          "name": "Mail / Post",
          "meaning": "mail / post",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 109,
    "kanji": "不審",
    "jp_reading": "fushin",
    "zh_pinyin": "bùshěn",
    "meaning_en": "JP: suspicious / fishy; ZH: not prudent / without careful examination",
    "relation": "half_friend",
    "fun_fact": "In Japanese, fushinsha refers to a suspicious person lurking around, while in Chinese, bushen retains its literal root of lacking careful deliberation.",
    "clues": [
      "Neighbors reported a _____ figure pacing near the warehouse.",
      "Approving the expense without checking was rather _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "一",
      "icon": "1️⃣",
      "name": "One / Horizon",
      "position": "whole",
      "breakdown": "一 (one / unity) + 審 (examine / judge)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "一",
          "icon": "1️⃣",
          "name": "One / Horizon",
          "meaning": "one / unity",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "審",
          "icon": "🔍",
          "name": "Examine / Judge",
          "meaning": "examine / judge",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 110,
    "kanji": "乞食",
    "jp_reading": "kojiki",
    "zh_pinyin": "qǐshí",
    "meaning_en": "JP: street beggar; ZH: Buddhist monastic alms begging",
    "relation": "half_friend",
    "fun_fact": "A holy Buddhist practice of wandering monks seeking food offerings that degraded in colloquial Japanese into a derogatory term for an impoverished beggar.",
    "clues": [
      "Passersby dropped coins into the cup of a street _____.",
      "At dawn, robed monks set out quietly for daily _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "乞",
      "icon": "🙏",
      "name": "Beg / Request",
      "position": "whole",
      "breakdown": "乞 (beg / request) + 食 (food / meal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "乞",
          "icon": "🙏",
          "name": "Beg / Request",
          "meaning": "beg / request",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "食",
          "icon": "🍜",
          "name": "Food",
          "meaning": "food / meal",
          "jaMeaning": "food / meal",
          "zhMeaning": "food / flatbread",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 111,
    "kanji": "反省",
    "jp_reading": "hansei",
    "zh_pinyin": "fǎnxǐng",
    "meaning_en": "self-reflection / introspection",
    "relation": "true_friend",
    "fun_fact": "Tracing back to Confucius' disciple Zengzi examining himself three times daily, both cultures value hansei deeply in education and ethics.",
    "clues": [
      "Taking five minutes for honest _____ keeps small errors from repeating.",
      "Taking five minutes for honest _____ keeps small errors from repeating."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "反",
      "icon": "🔄",
      "name": "Reverse / Anti",
      "position": "whole",
      "breakdown": "反 (reverse / anti) + 目 (eye / sight)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "反",
          "icon": "🔄",
          "name": "Reverse / Anti",
          "meaning": "reverse / anti",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "目",
          "icon": "👁️",
          "name": "Eye / Sight",
          "meaning": "eye / sight",
          "jaMeaning": "eye / demeanor",
          "zhMeaning": "eye / face",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 112,
    "kanji": "看板",
    "jp_reading": "kanban",
    "zh_pinyin": "kànbǎn",
    "meaning_en": "signboard / billboard",
    "relation": "true_friend",
    "fun_fact": "Literally look board; it went from traditional shop signs to worldwide fame through the Toyota Just-In-Time manufacturing system named Kanban.",
    "clues": [
      "A weathered wooden _____ swung above the noodle shop entrance.",
      "A weathered wooden _____ swung above the noodle shop entrance."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "目",
      "icon": "👁️",
      "name": "Eye / Sight",
      "position": "whole",
      "breakdown": "目 (eye / sight) + 板 (board / plank)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "目",
          "icon": "👁️",
          "name": "Eye / Sight",
          "meaning": "eye / sight",
          "jaMeaning": "eye / demeanor",
          "zhMeaning": "eye / face",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "板",
          "icon": "🪵",
          "name": "Board / Plank",
          "meaning": "board / plank",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 113,
    "kanji": "雑談",
    "jp_reading": "zatsudan",
    "zh_pinyin": "zádán",
    "meaning_en": "idle chat / small talk",
    "relation": "true_friend",
    "fun_fact": "Combining miscellaneous and conversation, both cultures use it to describe friendly, low-stakes chatting before business meetings.",
    "clues": [
      "They lingered by the doorway for ten minutes of casual _____.",
      "They lingered by the doorway for ten minutes of casual _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "雑",
      "icon": "📚",
      "name": "Mixed / Misc",
      "position": "whole",
      "breakdown": "雑 (gather / bird) + 言 (words / speech) + 炎 (lively chat / talk)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "雑",
          "icon": "📚",
          "name": "Mixed / Misc",
          "meaning": "gather / bird",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "words / speech",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "炎",
          "icon": "🔥",
          "name": "Flame",
          "meaning": "lively chat / talk",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 114,
    "kanji": "昆虫",
    "jp_reading": "konchū",
    "zh_pinyin": "kūnchóng",
    "meaning_en": "insect",
    "relation": "true_friend",
    "fun_fact": "Standard scientific classification shared seamlessly across both writing systems to represent all hexapods.",
    "clues": [
      "Entomologists cataloged dozens of rare forest _____.",
      "Entomologists cataloged dozens of rare forest _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "昆",
      "icon": "🐛",
      "name": "Insect / Swarm",
      "position": "whole",
      "breakdown": "昆 (insect / swarm) + 虫 (insect / creature)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "昆",
          "icon": "🐛",
          "name": "Insect / Swarm",
          "meaning": "insect / swarm",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "虫",
          "icon": "🐛",
          "name": "Insect",
          "meaning": "insect / creature",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 115,
    "kanji": "植物",
    "jp_reading": "shokubutsu",
    "zh_pinyin": "zhíwù",
    "meaning_en": "plant / flora",
    "relation": "true_friend",
    "fun_fact": "Literally planted things; adopted as an East Asian botanical translation for vegetation and flora during 19th-century educational standardization.",
    "clues": [
      "Place the potted _____ near a sunny window and water it weekly.",
      "Place the potted _____ near a sunny window and water it weekly."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "植",
      "icon": "🌱",
      "name": "Plant / Grow",
      "position": "whole",
      "breakdown": "植 (plant / grow) + 勿 (creature / thing)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "植",
          "icon": "🌱",
          "name": "Plant / Grow",
          "meaning": "plant / grow",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "勿",
          "icon": "🚫",
          "name": "Do Not / Thing",
          "meaning": "creature / thing",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 116,
    "kanji": "動物",
    "jp_reading": "dōbutsu",
    "zh_pinyin": "dòngwù",
    "meaning_en": "animal / fauna",
    "relation": "true_friend",
    "fun_fact": "Literally moving things; the universal companion to botanical shokubutsu/zhiwu across all Sino-character educational curricula.",
    "clues": [
      "Rangers tracked the migration of wild _____ across the reserve.",
      "Rangers tracked the migration of wild _____ across the reserve."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "力",
      "icon": "💪",
      "name": "Power / Effort",
      "position": "whole",
      "breakdown": "力 (strength / effort) + 勿 (creature / thing)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "力",
          "icon": "💪",
          "name": "Power / Effort",
          "meaning": "strength / effort",
          "jaMeaning": "effort / study",
          "zhMeaning": "effort / force",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "勿",
          "icon": "🚫",
          "name": "Do Not / Thing",
          "meaning": "creature / thing",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 117,
    "kanji": "宇宙",
    "jp_reading": "uchū",
    "zh_pinyin": "yǔzhòu",
    "meaning_en": "universe / cosmos / outer space",
    "relation": "true_friend",
    "fun_fact": "Dating back to the Huainanzi, where yu defined all spatial dimensions and zhou defined all temporal dimensions from past to present.",
    "clues": [
      "Telescopes capture light from the farthest corners of the _____.",
      "Telescopes capture light from the farthest corners of the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "宀",
      "icon": "🏠",
      "name": "Roof / Home",
      "position": "whole",
      "breakdown": "宀 (roof / house) + 宀 (roof / house)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 118,
    "kanji": "太陽",
    "jp_reading": "taiyō",
    "zh_pinyin": "tàiyáng",
    "meaning_en": "sun",
    "relation": "true_friend",
    "fun_fact": "In Daoist cosmology, taiyang represents the supreme manifestation of Yang energy, becoming the universal word for the central star of our solar system.",
    "clues": [
      "Clouds parted at midday, letting the warm _____ shine through.",
      "Clouds parted at midday, letting the warm _____ shine through."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "大",
      "icon": "📏",
      "name": "Big / Person",
      "position": "whole",
      "breakdown": "大 (big / person) + 阝/邑 (town / place)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "阝/邑",
          "icon": "🏘️",
          "name": "City / Mound",
          "meaning": "town / place",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 119,
    "kanji": "地震",
    "jp_reading": "jishin",
    "zh_pinyin": "dìzhèn",
    "meaning_en": "earthquake",
    "relation": "true_friend",
    "fun_fact": "Literally earth tremor; centuries of shared seismic geography in the Pacific Rim made this term identically vital to both nations.",
    "clues": [
      "Sensors detected a shallow _____ fifty miles off the coast.",
      "Sensors detected a shallow _____ fifty miles off the coast."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "土",
      "icon": "🌍",
      "name": "Earth",
      "position": "left",
      "breakdown": "土 (soil / ground) + 也 (land / earth) + 雨 (rain / weather)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "soil / ground",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "也",
          "icon": "🗺️",
          "name": "Extend",
          "meaning": "land / earth",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "雨",
          "icon": "🌧️",
          "name": "Weather / Sky",
          "meaning": "rain / weather",
          "jaMeaning": "rain / electric",
          "zhMeaning": "rain / weather",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 120,
    "kanji": "台風",
    "jp_reading": "taifū",
    "zh_pinyin": "táifēng",
    "meaning_en": "typhoon / tropical cyclone",
    "relation": "true_friend",
    "fun_fact": "Its etymology represents a fascinating circular borrowing among Cantonese tai-fung, Arabic tufan, and English typhoon, standardized into identical kanji.",
    "clues": [
      "Ferry service was suspended until the _____ passed offshore.",
      "Ferry service was suspended until the _____ passed offshore."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "台",
      "icon": "🏛️",
      "name": "Platform",
      "position": "whole",
      "breakdown": "台 (stand / platform) + 風 (wind / air)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "台",
          "icon": "🏛️",
          "name": "Platform",
          "meaning": "stand / platform",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "風",
          "icon": "🌬️",
          "name": "Wind",
          "meaning": "wind / air",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 121,
    "kanji": "法律",
    "jp_reading": "hōritsu",
    "zh_pinyin": "fǎlǜ",
    "meaning_en": "law / statutes",
    "relation": "true_friend",
    "fun_fact": "Coupling religious and moral standards with penal codes, this legal binomial dates back to the Qin and Tang dynastic legal codes.",
    "clues": [
      "Every citizen is expected to follow the _____ of the land.",
      "Every citizen is expected to follow the _____ of the land."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 彳 (walk / step)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "彳",
          "icon": "🚶",
          "name": "Step",
          "meaning": "walk / step",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 122,
    "kanji": "政治",
    "jp_reading": "seiji",
    "zh_pinyin": "zhèngzhì",
    "meaning_en": "politics / governance",
    "relation": "true_friend",
    "fun_fact": "Combining righteous order (zheng) with river management and administrative governance (zhi), deeply rooted in Confucian political philosophy.",
    "clues": [
      "Local elections often spark lively debates about _____.",
      "Local elections often spark lively debates about _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "政",
      "icon": "🏛️",
      "name": "Govern / Politics",
      "position": "whole",
      "breakdown": "政 (govern / politics) + 氵/水 (water / liquid)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "政",
          "icon": "🏛️",
          "name": "Govern / Politics",
          "meaning": "govern / politics",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 123,
    "kanji": "哲学",
    "jp_reading": "tetsugaku",
    "zh_pinyin": "zhéxué",
    "meaning_en": "philosophy",
    "relation": "true_friend",
    "fun_fact": "Coined in 1874 by Nishi Amane using the character tetsu (wise) to translate Western philosophy, later imported into modern Chinese academies.",
    "clues": [
      "Seminars in _____ examine logic, ethics, and human knowledge.",
      "Seminars in _____ examine logic, ethics, and human knowledge."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "哲",
      "icon": "🧠",
      "name": "Wise / Philosophy",
      "position": "whole",
      "breakdown": "哲 (wise / philosophy) + 子 (child / offspring)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "哲",
          "icon": "🧠",
          "name": "Wise / Philosophy",
          "meaning": "wise / philosophy",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 124,
    "kanji": "心理",
    "jp_reading": "shinri",
    "zh_pinyin": "xīnlǐ",
    "meaning_en": "mental state / psychology",
    "relation": "true_friend",
    "fun_fact": "Combining heart-mind and inner pattern; universally applied to academic psychology (shinrigaku / xinlixue) and everyday mental states.",
    "clues": [
      "Understanding group _____ helps managers resolve conflicts.",
      "Understanding group _____ helps managers resolve conflicts."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "心",
      "icon": "❤️",
      "name": "Heart / Mind",
      "position": "whole",
      "breakdown": "心 (heart / emotion) + 王 (jade / royal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart / Mind",
          "meaning": "heart / emotion",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "王",
          "icon": "👑",
          "name": "Jade / King",
          "meaning": "jade / royal",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 125,
    "kanji": "文学",
    "jp_reading": "bungaku",
    "zh_pinyin": "wénxué",
    "meaning_en": "literature",
    "relation": "true_friend",
    "fun_fact": "Originally referring to learning the Confucian classics in the Analects, it was modernized to translate the European concept of belles-lettres and literature.",
    "clues": [
      "Classic novels and poetry form the heart of national _____.",
      "Classic novels and poetry form the heart of national _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "文",
      "icon": "📜",
      "name": "Writing / Culture",
      "position": "whole",
      "breakdown": "文 (writing / script) + 子 (child / offspring)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "文",
          "icon": "📜",
          "name": "Writing / Culture",
          "meaning": "writing / script",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 126,
    "kanji": "美術",
    "jp_reading": "bijutsu",
    "zh_pinyin": "měishù",
    "meaning_en": "fine arts / visual arts",
    "relation": "true_friend",
    "fun_fact": "Coined by Japanese translators preparing for the 1873 Vienna World's Fair to translate the German word Bildende Kunst, then embraced across China.",
    "clues": [
      "The museum wing houses sculptures and paintings of _____.",
      "The museum wing houses sculptures and paintings of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "美",
      "icon": "🌸",
      "name": "Beauty",
      "position": "whole",
      "breakdown": "美 (beauty) + 術 (way / technique)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "美",
          "icon": "🌸",
          "name": "Beauty",
          "meaning": "beauty",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "術",
          "icon": "🎭",
          "name": "Skill / Art",
          "meaning": "way / technique",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 127,
    "kanji": "漫画",
    "jp_reading": "manga",
    "zh_pinyin": "mànhuà",
    "meaning_en": "manga / comic / caricature",
    "relation": "true_friend",
    "fun_fact": "Used by Hokusai in 1814 for whimsical brush sketches, it was popularized in China by Feng Zikai in 1925, cementing the pan-Asian word for comics.",
    "clues": [
      "Readers eagerly awaited the next chapter of the serialized _____.",
      "Readers eagerly awaited the next chapter of the serialized _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "漫",
      "icon": "🎨",
      "name": "Free / Overflow",
      "position": "whole",
      "breakdown": "漫 (free / overflow) + 画 (frame / drawing)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "漫",
          "icon": "🎨",
          "name": "Free / Overflow",
          "meaning": "free / overflow",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "画",
          "icon": "🖼️",
          "name": "Picture",
          "meaning": "frame / drawing",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 128,
    "kanji": "祖父",
    "jp_reading": "sofu",
    "zh_pinyin": "zǔfù",
    "meaning_en": "paternal grandfather",
    "relation": "true_friend",
    "fun_fact": "Classical kinship term preserved formally in official family registries and polite discourse across both civilizations.",
    "clues": [
      "We looked through old wartime medals belonging to my _____.",
      "We looked through old wartime medals belonging to my _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "礻",
      "icon": "⛩️",
      "name": "Altar (示)",
      "position": "left",
      "breakdown": "礻 (altar / ritual) + 且 (ancestral tablet) + 父 (father / elder)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "礻",
          "icon": "⛩️",
          "name": "Altar (示)",
          "meaning": "altar / ritual",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "且",
          "icon": "🪦",
          "name": "Tablet",
          "meaning": "ancestral tablet",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "父",
          "icon": "👨",
          "name": "Father",
          "meaning": "father / elder",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 129,
    "kanji": "祖母",
    "jp_reading": "sobo",
    "zh_pinyin": "zǔmǔ",
    "meaning_en": "paternal grandmother",
    "relation": "true_friend",
    "fun_fact": "The formal complement to sofu/zufu, standard in legal documents and ancestry books throughout East Asia.",
    "clues": [
      "Holiday dinners always featured recipes handed down from my _____.",
      "Holiday dinners always featured recipes handed down from my _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "礻",
      "icon": "⛩️",
      "name": "Altar (示)",
      "position": "left",
      "breakdown": "礻 (altar / ritual) + 且 (ancestral tablet) + 父 (father / elder)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "礻",
          "icon": "⛩️",
          "name": "Altar (示)",
          "meaning": "altar / ritual",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "且",
          "icon": "🪦",
          "name": "Tablet",
          "meaning": "ancestral tablet",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "父",
          "icon": "👨",
          "name": "Father",
          "meaning": "father / elder",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 130,
    "kanji": "兄弟",
    "jp_reading": "kyōdai",
    "zh_pinyin": "xiōngdì",
    "meaning_en": "brothers / male siblings",
    "relation": "true_friend",
    "fun_fact": "Combining elder brother (xiong) and younger brother (di); Japanese colloquially broadens it to all siblings regardless of gender.",
    "clues": [
      "Though they argued as kids, the two _____ are inseparable now.",
      "Though they argued as kids, the two _____ are inseparable now."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "口",
      "icon": "👄",
      "name": "Mouth",
      "position": "top",
      "breakdown": "口 (mouth / speaking) + 儿 (person / legs) + 弓 (bow / lineage)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / speaking",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "儿",
          "icon": "🧒",
          "name": "Person / Legs",
          "meaning": "person / legs",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "弓",
          "icon": "🏹",
          "name": "Bow",
          "meaning": "bow / lineage",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 131,
    "kanji": "姉妹",
    "jp_reading": "shimai",
    "zh_pinyin": "jiěmèi",
    "meaning_en": "sisters / female siblings",
    "relation": "true_friend",
    "fun_fact": "Combining elder sister (jie) and younger sister (mei), used identically for biological sisters, sister cities, and affiliated institutions.",
    "clues": [
      "The two _____ still call each other every evening.",
      "The two _____ still call each other every evening."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "女",
      "icon": "👩",
      "name": "Woman",
      "position": "left",
      "breakdown": "女 (woman / sister) + 市 (phonetic / elder) + 女 (woman / sister) + 未 (younger / not yet)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "女",
          "icon": "👩",
          "name": "Woman",
          "meaning": "woman / sister",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "市",
          "icon": "🏙️",
          "name": "Market",
          "meaning": "phonetic / elder",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "女",
          "icon": "👩",
          "name": "Woman",
          "meaning": "woman / sister",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "未",
          "icon": "🌱",
          "name": "Not Yet",
          "meaning": "younger / not yet",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 132,
    "kanji": "夫婦",
    "jp_reading": "fūfu",
    "zh_pinyin": "fūfù",
    "meaning_en": "married couple / husband and wife",
    "relation": "true_friend",
    "fun_fact": "An ancient binomial pairing man/husband with woman/wife, recognized identically across thousand-year-old literary traditions.",
    "clues": [
      "The _____ celebrated their tenth anniversary with a quiet dinner.",
      "The _____ celebrated their tenth anniversary with a quiet dinner."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "大",
      "icon": "📏",
      "name": "Big / Person",
      "position": "whole",
      "breakdown": "大 (big / person) + 女 (woman / wife) + 帚 (household / broom)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "女",
          "icon": "👩",
          "name": "Woman",
          "meaning": "woman / wife",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "帚",
          "icon": "🧹",
          "name": "Broom",
          "meaning": "household / broom",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 133,
    "kanji": "朋友",
    "jp_reading": "hōyū",
    "zh_pinyin": "péngyou",
    "meaning_en": "friend / companion",
    "relation": "true_friend",
    "fun_fact": "The primary Chinese word for friend, read as hoyu in formal literary Japanese to convey close mutual alliance.",
    "clues": [
      "Even after moving cities, true _____ stay close for life.",
      "Even after moving cities, true _____ stay close for life."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "朋",
      "icon": "👥",
      "name": "Companion",
      "position": "whole",
      "breakdown": "朋 (companion) + 友 (friend)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "朋",
          "icon": "👥",
          "name": "Companion",
          "meaning": "companion",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "友",
          "icon": "🤝",
          "name": "Friend",
          "meaning": "friend",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 134,
    "kanji": "同僚",
    "jp_reading": "dōryō",
    "zh_pinyin": "tóngliáo",
    "meaning_en": "colleague / coworker",
    "relation": "true_friend",
    "fun_fact": "Originally meaning peers holding identical bureaucratic rank in ancient imperial courts, it smoothly transitioned to modern corporate coworkers.",
    "clues": [
      "He asked a _____ to cover his afternoon shift.",
      "He asked a _____ to cover his afternoon shift."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "同",
      "icon": "🧑‍🤝‍🧑",
      "name": "Same / Together",
      "position": "whole",
      "breakdown": "同 (same / together) + 僚 (person / official)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "同",
          "icon": "🧑‍🤝‍🧑",
          "name": "Same / Together",
          "meaning": "same / together",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "僚",
          "icon": "🏢",
          "name": "Colleague",
          "meaning": "person / official",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 135,
    "kanji": "作文",
    "jp_reading": "sakubun",
    "zh_pinyin": "zuòwén",
    "meaning_en": "written essay / composition",
    "relation": "true_friend",
    "fun_fact": "Every primary school student in both Japan and China writes sakubun / zuowen as their foundational creative writing exercises.",
    "clues": [
      "The teacher graded every student’s _____ over the weekend.",
      "The teacher graded every student’s _____ over the weekend."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻",
      "icon": "🧍",
      "name": "Person",
      "position": "left",
      "breakdown": "亻 (person) + 乍 (make / work) + 文 (writing / script)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "乍",
          "icon": "🛠️",
          "name": "Begin / Craft",
          "meaning": "make / work",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "文",
          "icon": "📜",
          "name": "Writing / Culture",
          "meaning": "writing / script",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 136,
    "kanji": "交通",
    "jp_reading": "kōtsū",
    "zh_pinyin": "jiāotōng",
    "meaning_en": "traffic / transportation",
    "relation": "true_friend",
    "fun_fact": "Originally describing mutual intercourse and travel between regions, it became the standard administrative term for vehicular transit networks.",
    "clues": [
      "Subway lines help ease heavy downtown _____ during rush hour.",
      "Subway lines help ease heavy downtown _____ during rush hour."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亠",
      "icon": "🎩",
      "name": "Lid / Head",
      "position": "top",
      "breakdown": "亠 (lid / head) + 父 (crossed legs / mix) + 辶 (movement / path) + 甬 (pass through)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亠",
          "icon": "🎩",
          "name": "Lid / Head",
          "meaning": "lid / head",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "父",
          "icon": "🦵",
          "name": "Crossed Legs",
          "meaning": "crossed legs / mix",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "movement / path",
          "position": "wrap-bl"
        },
        {
          "charIndex": 1,
          "glyph": "甬",
          "icon": "🚇",
          "name": "Passage",
          "meaning": "pass through",
          "position": "inner-tr"
        }
      ]
    }
  },
  {
    "id": 137,
    "kanji": "事故",
    "jp_reading": "jiko",
    "zh_pinyin": "shìgù",
    "meaning_en": "incident / accident",
    "relation": "true_friend",
    "fun_fact": "Combining incident (shi) and unforeseen cause (gu), standard in journalism for unexpected road crashes and mechanical failures.",
    "clues": [
      "Tow trucks arrived quickly to clear the minor _____.",
      "Tow trucks arrived quickly to clear the minor _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "事",
      "icon": "📋",
      "name": "Matter / Affair",
      "position": "whole",
      "breakdown": "事 (affair / task) + 故 (old / reason)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "事",
          "icon": "📋",
          "name": "Matter / Affair",
          "meaning": "affair / task",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "故",
          "icon": "📜",
          "name": "Cause / Old",
          "meaning": "old / reason",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 138,
    "kanji": "記念",
    "jp_reading": "kinen",
    "zh_pinyin": "jìniàn",
    "meaning_en": "commemoration / souvenir / memorial",
    "relation": "true_friend",
    "fun_fact": "Used identically for commemorative anniversaries (kinenbi / jinianri) and physical souvenir stamps across both languages.",
    "clues": [
      "They bought a framed photo as a _____ of the ceremony.",
      "They bought a framed photo as a _____ of the ceremony."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "讠/言",
      "icon": "💬",
      "name": "Speech",
      "position": "whole",
      "breakdown": "讠/言 (speech / words) + 今 (keep in mind) + 心 (heart / thought)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "讠/言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "今",
          "icon": "⏳",
          "name": "Now / Hold",
          "meaning": "keep in mind",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart",
          "meaning": "heart / thought",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 139,
    "kanji": "失敗",
    "jp_reading": "shippai",
    "zh_pinyin": "shībài",
    "meaning_en": "failure / mistake / setback",
    "relation": "true_friend",
    "fun_fact": "Direct opposite of seiko/chenggong (success), shared in identical form and philosophical meaning across both cultures.",
    "clues": [
      "Every inventor treats an early _____ as data for the next try.",
      "Every inventor treats an early _____ as data for the next try."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "大",
      "icon": "📏",
      "name": "Big / Person",
      "position": "whole",
      "breakdown": "大 (big / person) + 貝 (value / trade)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "貝",
          "icon": "💰",
          "name": "Wealth / Value",
          "meaning": "value / trade",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 140,
    "kanji": "経験",
    "jp_reading": "keiken",
    "zh_pinyin": "jīngyàn",
    "meaning_en": "personal experience / empirical background",
    "relation": "true_friend",
    "fun_fact": "Coined in East Asian educational philosophy to translate empirical observation, universally required on modern resumes in both nations.",
    "clues": [
      "Fieldwork gives graduates practical _____ that textbooks cannot.",
      "Fieldwork gives graduates practical _____ that textbooks cannot."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "whole",
      "breakdown": "糸 (thread / tie) + 験 (horse / verify)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / tie",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "験",
          "icon": "🔍",
          "name": "Test / Verify",
          "meaning": "horse / verify",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 141,
    "kanji": "工夫",
    "jp_reading": "kufū",
    "zh_pinyin": "gōngfu",
    "meaning_en": "JP: clever design / scheme / brainstorming; ZH: kung fu / effort / spare time",
    "relation": "false_friend",
    "fun_fact": "In Chinese, gongfu famously became synonymous with martial arts discipline and dedicated time, whereas in Japanese, kufu shifted toward creative problem solving and inventive design.",
    "clues": [
      "With a little _____, they turned a small closet into a tidy desk.",
      "Years of daily practice are needed to master _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "工",
      "icon": "🔧",
      "name": "Work / Craft",
      "position": "whole",
      "breakdown": "工 (work / craft) + 大 (big / person)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "工",
          "icon": "🔧",
          "name": "Work / Craft",
          "meaning": "work / craft",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 142,
    "kanji": "勝手",
    "jp_reading": "katte",
    "zh_pinyin": "shèngshǒu",
    "meaning_en": "JP: selfish / arbitrary / household kitchen; ZH: skilled player / victorious hand",
    "relation": "false_friend",
    "fun_fact": "Originally designating the archer's bow-string hand or the domestic kitchen wing, Japanese katte came to express self-serving convenience, unlike Chinese victorious hand.",
    "clues": [
      "Changing the team’s schedule without asking was pretty _____.",
      "The seasoned player made a clever _____ to clinch the round."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "力",
      "icon": "💪",
      "name": "Power / Effort",
      "position": "whole",
      "breakdown": "力 (strength / effort) + 手 (hand / action)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "力",
          "icon": "💪",
          "name": "Power / Effort",
          "meaning": "strength / effort",
          "jaMeaning": "effort / study",
          "zhMeaning": "effort / force",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 143,
    "kanji": "方便",
    "jp_reading": "hōben",
    "zh_pinyin": "fāngbiàn",
    "meaning_en": "JP: expedient means / white lie; ZH: convenient / handy",
    "relation": "false_friend",
    "fun_fact": "A Buddhist doctrine of adapting teachings to listeners' capacities; modern Chinese made it the everyday word for convenience, while Japanese famously gave us uso mo hoben (a lie can be an expedient means).",
    "clues": [
      "Saying the dish tasted great was a harmless white _____.",
      "Having a grocery store downstairs is super _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "方",
      "icon": "🧭",
      "name": "Direction / Square",
      "position": "whole",
      "breakdown": "方 (direction / method) + 亻/人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "方",
          "icon": "🧭",
          "name": "Direction / Square",
          "meaning": "direction / method",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 144,
    "kanji": "我慢",
    "jp_reading": "gaman",
    "zh_pinyin": "wǒmàn",
    "meaning_en": "JP: endurance / patience / restraint; ZH: egoistic pride / Buddhist arrogance",
    "relation": "false_friend",
    "fun_fact": "In classical Buddhist theology, woman represented the sin of clinging stubbornly to one's ego; in Japan, that obstinate pride transformed into the cardinal virtue of silent perseverance.",
    "clues": [
      "Waiting three hours in the rain tested everyone’s _____.",
      "Clinging stubbornly to _____ only clouds judgment."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "戈",
      "icon": "⚔️",
      "name": "Halberd / Self",
      "position": "whole",
      "breakdown": "戈 (weapon / self) + 慢 (slow / arrogant)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "戈",
          "icon": "⚔️",
          "name": "Halberd / Self",
          "meaning": "weapon / self",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "慢",
          "icon": "🐌",
          "name": "Slow / Arrogant",
          "meaning": "slow / arrogant",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 145,
    "kanji": "達者",
    "jp_reading": "tassha",
    "zh_pinyin": "dázhě",
    "meaning_en": "JP: healthy / robust / proficient; ZH: enlightened wise person / open-minded scholar",
    "relation": "false_friend",
    "fun_fact": "In classical Chinese literature, dazhe denoted an insightful philosopher who understood heaven's fate, but in Japan, it grounded into being physically spry or dexterous at a craft.",
    "clues": [
      "Despite his age, he remains remarkably spry and _____.",
      "Ancient texts revered the _____ for seeing beyond worldly cares."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "whole",
      "breakdown": "辶 (path / movement) + 者 (old / person)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "path / movement",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "者",
          "icon": "🧍",
          "name": "Person / One Who",
          "meaning": "old / person",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 146,
    "kanji": "素人",
    "jp_reading": "shirōto",
    "zh_pinyin": "sùrén",
    "meaning_en": "JP: amateur / novice; ZH: ordinary person / vegetarian",
    "relation": "false_friend",
    "fun_fact": "Contrasted with kuroto (expert), shiroto literally means white person, representing an unpainted clean canvas in Japanese arts, while in Chinese suren means an unranked civilian or herbivore.",
    "clues": [
      "Even a total _____ can follow this simple recipe.",
      "A light, meatless dish was prepared for the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "whole",
      "breakdown": "糸 (thread / tie) + 人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / tie",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 147,
    "kanji": "玄人",
    "jp_reading": "kurōto",
    "zh_pinyin": "xuánrén",
    "meaning_en": "JP: expert / professional / veteran; ZH: mysterious recluse / Daoist practitioner",
    "relation": "false_friend",
    "fun_fact": "Derived from xuan (profound dark mystery); Chinese applied it to Daoist spiritual hermits, while Japanese theater applied it to master guild professionals wearing seasoned black garments.",
    "clues": [
      "A trained _____ can spot a forgery at a single glance.",
      "Stories told of a solitary _____ living high in the mountains."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "玄",
      "icon": "🌑",
      "name": "Dark / Deep",
      "position": "whole",
      "breakdown": "玄 (mysterious / deep) + 人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "玄",
          "icon": "🌑",
          "name": "Dark / Deep",
          "meaning": "mysterious / deep",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 148,
    "kanji": "玄関",
    "jp_reading": "genkan",
    "zh_pinyin": "xuánguān",
    "meaning_en": "JP: front entrance foyer / vestibule; ZH: critical pass / Daoist gateway to the mystical",
    "relation": "false_friend",
    "fun_fact": "Originally the gate of entry into Zen Buddhist enlightenment, in Japanese domestic architecture it became the indispensable sunken entryway for removing shoes.",
    "clues": [
      "Guests lined their shoes neatly in the _____ upon entering.",
      "Sentry guards the narrow mountain _____ day and night."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "玄",
      "icon": "🌑",
      "name": "Dark / Deep",
      "position": "whole",
      "breakdown": "玄 (mysterious / deep) + 門 (gate / barrier) + 关 (connect / barrier)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "玄",
          "icon": "🌑",
          "name": "Dark / Deep",
          "meaning": "mysterious / deep",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "門",
          "icon": "🚪",
          "name": "Gate",
          "meaning": "gate / barrier",
          "position": "surround"
        },
        {
          "charIndex": 1,
          "glyph": "关",
          "icon": "🔗",
          "name": "Bolt / Link",
          "meaning": "connect / barrier",
          "position": "center"
        }
      ]
    }
  },
  {
    "id": 149,
    "kanji": "部屋",
    "jp_reading": "heya",
    "zh_pinyin": "bùwū",
    "meaning_en": "JP: living room / chamber; ZH: ministerial departmental bureau",
    "relation": "false_friend",
    "fun_fact": "Combining part/section (he) and roof/house (ya); in ancient Japan it was a partitioned subordinate quarters, evolving into the standard word for any private room or sumo stable.",
    "clues": [
      "She hung framed prints on the wall of her _____.",
      "Officials met inside the ministerial _____ to review the bill."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "阝/邑",
      "icon": "🏘️",
      "name": "City / Mound",
      "position": "whole",
      "breakdown": "阝/邑 (town / place) + 屋 (house / shop)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "阝/邑",
          "icon": "🏘️",
          "name": "City / Mound",
          "meaning": "town / place",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "屋",
          "icon": "🏠",
          "name": "Roof / Shop",
          "meaning": "house / shop",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 150,
    "kanji": "台所",
    "jp_reading": "daidokoro",
    "zh_pinyin": "táisuǒ",
    "meaning_en": "JP: food kitchen / household finances; ZH: outdoor elevated platform site",
    "relation": "false_friend",
    "fun_fact": "Originating from the imperial pedestal platform where court banquets were prepared, Japanese kept daidokoro for the cooking kitchen, while Chinese reads it as a generic platform place.",
    "clues": [
      "Pots clattered as dinner simmered inside the _____.",
      "Crowds gathered around the raised stone _____ in the square."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "台",
      "icon": "🏛️",
      "name": "Platform",
      "position": "whole",
      "breakdown": "台 (stand / platform) + 斤 (axe / fresh)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "台",
          "icon": "🏛️",
          "name": "Platform",
          "meaning": "stand / platform",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "斤",
          "icon": "🪓",
          "name": "Axe / Cut",
          "meaning": "axe / fresh",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 151,
    "kanji": "時計",
    "jp_reading": "tokei",
    "zh_pinyin": "shíjì",
    "meaning_en": "JP: clock / wristwatch; ZH: chronograph instrument / time plan",
    "relation": "false_friend",
    "fun_fact": "An irregular phonetic ateji reading in Japanese evolving from ancient water clepsydras (toki-hakari), now meaning any physical watch, whereas modern Chinese uses zhongbiao.",
    "clues": [
      "He tapped the crystal of his _____ before boarding the train.",
      "Engineers checked the precision _____ during the lab test."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "日",
      "icon": "☀️",
      "name": "Sun",
      "position": "left",
      "breakdown": "日 (sun / time) + 寺 (hour / watch) + 讠/言 (speech / words)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "日",
          "icon": "☀️",
          "name": "Sun",
          "meaning": "sun / time",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "寺",
          "icon": "🛕",
          "name": "Temple",
          "meaning": "hour / watch",
          "jaMeaning": "clock / hour",
          "zhMeaning": "timepiece / hour",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "讠/言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 152,
    "kanji": "踏切",
    "jp_reading": "fumikiri",
    "zh_pinyin": "tàqiē",
    "meaning_en": "JP: railroad grade crossing; ZH: step firmly and cut",
    "relation": "false_friend",
    "fun_fact": "Formed by compounding fumikiri (stepping across a line), this compound is an everyday transit sight across Japan that looks completely nonsensical to Chinese commuters.",
    "clues": [
      "Bells chimed and red lights flashed at the _____.",
      "The instructor showed how to _____ cleanly in one motion."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "足",
      "icon": "🦶",
      "name": "Foot / Step",
      "position": "whole",
      "breakdown": "足 (foot / step) + 刂/刀 (blade / cut)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "足",
          "icon": "🦶",
          "name": "Foot / Step",
          "meaning": "foot / step",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "刂/刀",
          "icon": "⚔️",
          "name": "Blade / Cut",
          "meaning": "blade / cut",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 153,
    "kanji": "注文",
    "jp_reading": "chūmon",
    "zh_pinyin": "zhùwén",
    "meaning_en": "JP: commercial order / restaurant order; ZH: explanatory text commentary / annotation",
    "relation": "false_friend",
    "fun_fact": "Literally pouring words into text; in China it means written glosses and scholia, whereas Japanese merchants used it for itemized request orders.",
    "clues": [
      "The server repeated our _____ to make sure nothing was missed.",
      "Footnotes at the bottom of the page provided helpful _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 文 (writing / script)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "文",
          "icon": "📜",
          "name": "Writing / Culture",
          "meaning": "writing / script",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 154,
    "kanji": "返事",
    "jp_reading": "henji",
    "zh_pinyin": "fǎnshì",
    "meaning_en": "JP: answer / spoken or written reply; ZH: handling an affair back / recurring event",
    "relation": "false_friend",
    "fun_fact": "Literally returning a matter; in Japanese it became the standard universal response when one's name is called, while Chinese uses huida or fankui.",
    "clues": [
      "She waited anxiously by the phone for a _____.",
      "The board spent days _____ the urgent appeal."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "whole",
      "breakdown": "辶 (path / movement) + 事 (affair / task)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "path / movement",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "事",
          "icon": "📋",
          "name": "Matter / Affair",
          "meaning": "affair / task",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 155,
    "kanji": "試合",
    "jp_reading": "shiai",
    "zh_pinyin": "shìhé",
    "meaning_en": "JP: sporting athletic tournament / bout; ZH: trial fitting / test combination",
    "relation": "false_friend",
    "fun_fact": "Evolving from martial arts duels where warriors tested each other's blades (shiahi), it became the primary Japanese word for sports matches, whereas Chinese uses bisai.",
    "clues": [
      "Rain delayed the start of the championship _____.",
      "The tailor marked the hem during a quick _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "讠/言",
      "icon": "💬",
      "name": "Speech",
      "position": "whole",
      "breakdown": "讠/言 (speech / words) + 人 (bring together) + 口 (fit / match)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "讠/言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Cover / Join",
          "meaning": "bring together",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth / Vessel",
          "meaning": "fit / match",
          "jaMeaning": "schedule / fit",
          "zhMeaning": "contract / match",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 156,
    "kanji": "勘定",
    "jp_reading": "kanjō",
    "zh_pinyin": "kāndìng",
    "meaning_en": "JP: restaurant check / dining bill; ZH: investigate and verify",
    "relation": "false_friend",
    "fun_fact": "In Chinese, kanding meant auditing geographical boundaries or documents, while in Edo Japan, kanjo became synonymous with calculating debts and asking for the bill.",
    "clues": [
      "Before leaving the table, we asked the server for the _____.",
      "Surveyors spent the afternoon trying to _____ the boundary lines."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "勘",
      "icon": "🧮",
      "name": "Intuition / Check",
      "position": "whole",
      "breakdown": "勘 (check / effort) + 宀 (roof / house)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "勘",
          "icon": "🧮",
          "name": "Intuition / Check",
          "meaning": "check / effort",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 157,
    "kanji": "御免",
    "jp_reading": "gomen",
    "zh_pinyin": "yùmiǎn",
    "meaning_en": "JP: excuse me / pardon; ZH: imperial pardon / imperial exemption",
    "relation": "false_friend",
    "fun_fact": "Historically an official release or exemption granted by the Shogun or Emperor; Japanese everyday speech colloquialized it into gomen nasai (I'm sorry).",
    "clues": [
      "He squeezed past in the narrow aisle with a quick _____.",
      "An official decree granted _____ to the petitioners."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "彳",
      "icon": "🚶",
      "name": "Step",
      "position": "whole",
      "breakdown": "彳 (walk / step) + 儿 (person / legs)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "彳",
          "icon": "🚶",
          "name": "Step",
          "meaning": "walk / step",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "儿",
          "icon": "🧒",
          "name": "Person / Legs",
          "meaning": "person / legs",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 158,
    "kanji": "粗品",
    "jp_reading": "soshina",
    "zh_pinyin": "cūpǐn",
    "meaning_en": "JP: humble complimentary gift; ZH: shoddy / low-grade goods",
    "relation": "false_friend",
    "fun_fact": "Japanese etiquette demands referring to one's own gift with extreme humility as coarse goods (soshina), which would sound insultingly literal to a Chinese recipient.",
    "clues": [
      "The shop handed out a small wrapped towel as a _____.",
      "Quality control flagged the batch as _____ and pulled it from shelves."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "米",
      "icon": "🌾",
      "name": "Grain / Rice",
      "position": "whole",
      "breakdown": "米 (grain / rice) + 口 (mouth / voice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "米",
          "icon": "🌾",
          "name": "Grain / Rice",
          "meaning": "grain / rice",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 159,
    "kanji": "謹慎",
    "jp_reading": "kinshin",
    "zh_pinyin": "jǐnshèn",
    "meaning_en": "JP: disciplinary home confinement / suspension; ZH: prudent / circumspect / cautious",
    "relation": "false_friend",
    "fun_fact": "Confucian texts taught jinshen as keeping internal ethical vigilance, but Japanese feudal law and modern schools converted it into punitive disciplinary grounding.",
    "clues": [
      "After the incident, the club placed him under temporary _____.",
      "A _____ approach kept the team out of unnecessary trouble."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "讠/言",
      "icon": "💬",
      "name": "Speech",
      "position": "whole",
      "breakdown": "讠/言 (speech / words) + 忄/心 (heart / emotion)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "讠/言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "忄/心",
          "icon": "❤️",
          "name": "Heart / Mind",
          "meaning": "heart / emotion",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 160,
    "kanji": "手当",
    "jp_reading": "teate",
    "zh_pinyin": "shǒudāng",
    "meaning_en": "JP: medical care / financial salary allowance; ZH: prepare in advance / pawn pledge",
    "relation": "false_friend",
    "fun_fact": "Derived from placing healing hands upon a wound, Japanese expanded teate to both first aid and employee monetary allowances, unfamiliar in modern Chinese.",
    "clues": [
      "The trainer brought a kit to apply quick _____ on the sidelines.",
      "Monthly paychecks include a separate housing _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "手",
      "icon": "✋",
      "name": "Hand",
      "position": "whole",
      "breakdown": "手 (hand / action) + 当 (right / match)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "当",
          "icon": "🎯",
          "name": "Right / Match",
          "meaning": "right / match",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 161,
    "kanji": "意地",
    "jp_reading": "iji",
    "zh_pinyin": "yìdì",
    "meaning_en": "JP: stubborn pride / spiteful disposition; ZH: mental inclination / mental ground",
    "relation": "false_friend",
    "fun_fact": "Originally the Buddhist foundation of consciousness; Japanese shifted iji into obstinate willpower and stubbornness, as seen in ijippari.",
    "clues": [
      "Out of sheer _____, neither side agreed to compromise.",
      "Quiet reflection helps settle a restless _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "音",
      "icon": "🔊",
      "name": "Sound",
      "position": "top",
      "breakdown": "音 (sound / voice) + 心 (heart / intent) + 土 (soil / ground) + 也 (land / earth)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "音",
          "icon": "🔊",
          "name": "Sound",
          "meaning": "sound / voice",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart",
          "meaning": "heart / intent",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "soil / ground",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "也",
          "icon": "🗺️",
          "name": "Extend",
          "meaning": "land / earth",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 162,
    "kanji": "風俗",
    "jp_reading": "fūzoku",
    "zh_pinyin": "fēngsú",
    "meaning_en": "JP: adult sex-industry / social customs; ZH: folkloric customs / social mores",
    "relation": "false_friend",
    "fun_fact": "In Chinese, fengsu is a strictly sociological academic term for local ethnic traditions, whereas in contemporary Japan, fuzoku commonly designates commercial adult entertainment businesses.",
    "clues": [
      "Bright neon signs lined the side streets known for _____.",
      "Researchers documented the region’s traditional _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "風",
      "icon": "🌬️",
      "name": "Wind",
      "position": "whole",
      "breakdown": "風 (wind / air) + 俗 (person / custom)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "風",
          "icon": "🌬️",
          "name": "Wind",
          "meaning": "wind / air",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "俗",
          "icon": "🎭",
          "name": "Custom",
          "meaning": "person / custom",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 163,
    "kanji": "急須",
    "jp_reading": "kyūsu",
    "zh_pinyin": "jíxū",
    "meaning_en": "JP: traditional small ceramic teapot; ZH: urgent requirement / pressing need",
    "relation": "false_friend",
    "fun_fact": "Borrowed phonetically into Japan from a Southern Chinese dialect term for quick-boiling wine pots, kyusu became the standard side-handled Japanese green tea pot.",
    "clues": [
      "She poured steaming amber liquid from a small side-handled _____.",
      "Fresh blankets became an urgent _____ after the cold snap."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "忄/心",
      "icon": "❤️",
      "name": "Heart / Mind",
      "position": "whole",
      "breakdown": "忄/心 (heart / emotion) + 頁 (head / page)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "忄/心",
          "icon": "❤️",
          "name": "Heart / Mind",
          "meaning": "heart / emotion",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "頁",
          "icon": "👤",
          "name": "Head / Page",
          "meaning": "head / page",
          "jaMeaning": "head / mind",
          "zhMeaning": "head / start",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 164,
    "kanji": "電車",
    "jp_reading": "densha",
    "zh_pinyin": "diànchē",
    "meaning_en": "JP: commuter train / electric railway; ZH: electric street tram / trolleybus",
    "relation": "false_friend",
    "fun_fact": "In Japan, densha is the universal word for all electric passenger trains, whereas in China, dianche refers specifically to road-bound streetcars or electric trolleybuses.",
    "clues": [
      "Commuters stood shoulder-to-shoulder on the morning _____.",
      "Overhead wires powered the _____ gliding down the avenue."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "雨",
      "icon": "🌧️",
      "name": "Weather / Sky",
      "position": "whole",
      "breakdown": "雨 (rain / weather) + 車 (vehicle / wheel)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "雨",
          "icon": "🌧️",
          "name": "Weather / Sky",
          "meaning": "rain / weather",
          "jaMeaning": "rain / electric",
          "zhMeaning": "rain / weather",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "車",
          "icon": "🚗",
          "name": "Vehicle",
          "meaning": "vehicle / wheel",
          "jaMeaning": "train / vehicle",
          "zhMeaning": "car / vehicle",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 165,
    "kanji": "麻薬",
    "jp_reading": "mayaku",
    "zh_pinyin": "máyào",
    "meaning_en": "JP: illicit narcotics; ZH: surgical anesthetic / numbing agent",
    "relation": "false_friend",
    "fun_fact": "In Chinese medical practice, mayao numbs nerves for surgery, but in Japanese legal enforcement, mayaku designates strictly banned recreational narcotics.",
    "clues": [
      "Border agents intercepted a concealed package of _____.",
      "The dentist applied a local _____ before starting the procedure."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "麻",
      "icon": "🌿",
      "name": "Hemp",
      "position": "whole",
      "breakdown": "麻 (hemp / numb) + 艹 (medicinal herb) + 楽 (medicine / substance)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "麻",
          "icon": "🌿",
          "name": "Hemp",
          "meaning": "hemp / numb",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Herb",
          "meaning": "medicinal herb",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "楽",
          "icon": "💊",
          "name": "Ease / Cure",
          "meaning": "medicine / substance",
          "jaMeaning": "medicine / drug",
          "zhMeaning": "medicine / anesthetic",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 166,
    "kanji": "料理",
    "jp_reading": "ryōri",
    "zh_pinyin": "liàolǐ",
    "meaning_en": "JP: prepared cuisine / dishes; ZH: manage / take care of",
    "relation": "half_friend",
    "fun_fact": "In ancient Chinese it meant arranging and managing affairs, a meaning preserved in Taiwan/China, while Japanese specialized it almost entirely into culinary food preparation.",
    "clues": [
      "Friends complimented the homemade _____ served at the gathering.",
      "While her parents traveled, she stayed behind to _____ the household."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "米",
      "icon": "🌾",
      "name": "Grain / Rice",
      "position": "whole",
      "breakdown": "米 (grain / rice) + 王 (jade / royal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "米",
          "icon": "🌾",
          "name": "Grain / Rice",
          "meaning": "grain / rice",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "王",
          "icon": "👑",
          "name": "Jade / King",
          "meaning": "jade / royal",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 167,
    "kanji": "喫茶",
    "jp_reading": "kissa",
    "zh_pinyin": "qīchá",
    "meaning_en": "JP: coffee shop / cafe; ZH: drinking tea",
    "relation": "half_friend",
    "fun_fact": "Literally consuming tea; Chinese retains it as a literary verb for tea-drinking, while Japanese standardized kissaten into the vintage retro coffee shop institution.",
    "clues": [
      "Velvet booths and jazz records filled the retro _____.",
      "Old friends lingered on the porch for unhurried _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "口",
      "icon": "👄",
      "name": "Mouth",
      "position": "whole",
      "breakdown": "口 (mouth / voice) + 艹 (leaf / herb) + 余 (tea / reckless)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Leaf",
          "meaning": "leaf / herb",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "余",
          "icon": "🍵",
          "name": "Tea Plant",
          "meaning": "tea / reckless",
          "jaMeaning": "tea / absurd",
          "zhMeaning": "tea / brew",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 168,
    "kanji": "煙草",
    "jp_reading": "tabako",
    "zh_pinyin": "yāncǎo",
    "meaning_en": "JP: commercial cigarettes / tobacco; ZH: raw agricultural tobacco leaf",
    "relation": "half_friend",
    "fun_fact": "The kanji smoke herb was coined to phonetically transcribe Portuguese tabaco into Japanese, while Chinese uses yancao primarily for the unprocessed botanical leaf.",
    "clues": [
      "He stepped outside near the ashtray to light a _____.",
      "Cured leaves of _____ hung drying inside the wooden barn."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "灬/火",
      "icon": "🔥",
      "name": "Fire",
      "position": "whole",
      "breakdown": "灬/火 (fire / heat) + 艹 (grass / herb) + 早 (sprout / grass)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "灬/火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "jaMeaning": "fire / smoke",
          "zhMeaning": "fire / heat",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Grass",
          "meaning": "grass / herb",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "早",
          "icon": "🌱",
          "name": "Early",
          "meaning": "sprout / grass",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 169,
    "kanji": "俳優",
    "jp_reading": "haiyū",
    "zh_pinyin": "páiyōu",
    "meaning_en": "JP: professional dramatic actor; ZH: ancient court entertainer / musical jester",
    "relation": "half_friend",
    "fun_fact": "In dynastic China, paiyou were imperial entertainers providing comical musical theater; Meiji Japan resurrected the term to dignifiedly translate modern dramatic stage actors.",
    "clues": [
      "The lead _____ earned a standing ovation at curtain call.",
      "Palace chronicles described a court _____ performing for guests."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻/人",
      "icon": "🧍",
      "name": "Person",
      "position": "whole",
      "breakdown": "亻/人 (person / human) + 亻/人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 170,
    "kanji": "監督",
    "jp_reading": "kantoku",
    "zh_pinyin": "jiāndū",
    "meaning_en": "JP: sports head coach / film director; ZH: administrative supervisor / overseer",
    "relation": "half_friend",
    "fun_fact": "In Chinese, jiandu is an oversight official inspecting compliance, while Japanese athletes and movie crews look up to the kantoku as their creative director or manager.",
    "clues": [
      "The _____ called for another take before sunset.",
      "An external _____ reviewed the site’s safety logs."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "皿",
      "icon": "🥣",
      "name": "Dish / Vessel",
      "position": "whole",
      "breakdown": "皿 (bowl / dish) + 督 (uncle / eye)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "皿",
          "icon": "🥣",
          "name": "Dish / Vessel",
          "meaning": "bowl / dish",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "督",
          "icon": "👁️",
          "name": "Supervise",
          "meaning": "uncle / eye",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 171,
    "kanji": "試験",
    "jp_reading": "shiken",
    "zh_pinyin": "shìyàn",
    "meaning_en": "JP: school examination / test; ZH: laboratory experiment / test run",
    "relation": "half_friend",
    "fun_fact": "In Chinese, shiyan predominantly refers to scientific experimentation (for which Japanese uses jikken), whereas Japanese uses shiken for high-stakes school tests.",
    "clues": [
      "Students double-checked their answers before turning in the _____.",
      "The lab scheduled a second _____ to confirm the data."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "讠/言",
      "icon": "💬",
      "name": "Speech",
      "position": "whole",
      "breakdown": "讠/言 (speech / words) + 験 (horse / verify)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "讠/言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "験",
          "icon": "🔍",
          "name": "Test / Verify",
          "meaning": "horse / verify",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 172,
    "kanji": "質問",
    "jp_reading": "shitsumon",
    "zh_pinyin": "zhìwèn",
    "meaning_en": "JP: classroom inquiry / question; ZH: aggressive interrogation / grilling",
    "relation": "half_friend",
    "fun_fact": "Asking a shitsumon in a Japanese classroom is routine and polite, but in Chinese, zhiwen implies confronting an accused person with accusatory questioning.",
    "clues": [
      "Several hands went up when the speaker invited a _____.",
      "The panel subjected the witness to pointed _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "貝",
      "icon": "💰",
      "name": "Wealth / Value",
      "position": "whole",
      "breakdown": "貝 (value / trade) + 口 (mouth / voice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "貝",
          "icon": "💰",
          "name": "Wealth / Value",
          "meaning": "value / trade",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 173,
    "kanji": "相談",
    "jp_reading": "sōdan",
    "zh_pinyin": "xiāngtán",
    "meaning_en": "JP: seeking advice / consultation; ZH: mutually conversing / talking",
    "relation": "half_friend",
    "fun_fact": "While Chinese xiangtan means two people simply talking amicably, Japanese sodan is an institutional cultural pillar of Japanese corporate consensus building (Ho-Ren-So).",
    "clues": [
      "She arranged a brief _____ with her advisor before registering.",
      "They sat on the bench _____ quietly until dusk."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "目",
      "icon": "👁️",
      "name": "Eye / Sight",
      "position": "whole",
      "breakdown": "目 (eye / sight) + 言 (words / speech) + 炎 (lively chat / talk)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "目",
          "icon": "👁️",
          "name": "Eye / Sight",
          "meaning": "eye / sight",
          "jaMeaning": "eye / demeanor",
          "zhMeaning": "eye / face",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "words / speech",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "炎",
          "icon": "🔥",
          "name": "Flame",
          "meaning": "lively chat / talk",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 174,
    "kanji": "辞書",
    "jp_reading": "jisho",
    "zh_pinyin": "císhū",
    "meaning_en": "JP: language dictionary; ZH: comprehensive lexicographical reference books",
    "relation": "half_friend",
    "fun_fact": "In Japanese, jisho is the primary everyday word for any pocket or desk language dictionary, whereas Chinese more commonly uses cidian or zidian.",
    "clues": [
      "He kept a worn pocket _____ beside his notebook while reading.",
      "The reference desk housed multi-volume _____ behind glass."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "舌",
      "icon": "👅",
      "name": "Tongue",
      "position": "whole",
      "breakdown": "舌 (tongue / speech) + 聿 (writing brush) + 日 (book / document)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "舌",
          "icon": "👅",
          "name": "Tongue",
          "meaning": "tongue / speech",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "聿",
          "icon": "🖌️",
          "name": "Brush",
          "meaning": "writing brush",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "日",
          "icon": "📜",
          "name": "Tablet / Say",
          "meaning": "book / document",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 175,
    "kanji": "万年筆",
    "jp_reading": "mannenhitsu",
    "zh_pinyin": "wànniánbǐ",
    "meaning_en": "JP: fountain pen; ZH: ten-thousand-year writing brush (fountain pen)",
    "relation": "half_friend",
    "fun_fact": "A picturesque Meiji Japanese coinage describing a pen whose continuous ink supply makes it write for ten thousand years, subsequently recognized in China.",
    "clues": [
      "Ink flowed smoothly across the page from her gold-nibbed _____.",
      "Collectors admired the vintage _____ displayed in the case."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "一",
      "icon": "1️⃣",
      "name": "One / Horizon",
      "position": "whole",
      "breakdown": "一 (one / unity) + 干 (even / shield) + 竹 (bamboo / craft)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "一",
          "icon": "1️⃣",
          "name": "One / Horizon",
          "meaning": "one / unity",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "干",
          "icon": "⚖️",
          "name": "Dry / Even",
          "meaning": "even / shield",
          "position": "whole"
        },
        {
          "charIndex": 2,
          "glyph": "竹",
          "icon": "🎋",
          "name": "Bamboo",
          "meaning": "bamboo / craft",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 176,
    "kanji": "駅",
    "jp_reading": "eki",
    "zh_pinyin": "yì",
    "meaning_en": "JP: railway station; ZH: historical imperial courier relay post",
    "relation": "half_friend",
    "fun_fact": "In ancient China and Japan, eki/yi were horse stations for government dispatches; modern Japan preserved eki for train stops, while Chinese transitioned to chezhan.",
    "clues": [
      "Passengers hurried down the escalator to reach the _____.",
      "Couriers swapped fresh horses at every post _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "馬",
      "icon": "🐎",
      "name": "Horse",
      "position": "left",
      "breakdown": "馬 (relay horse) + 尺 (station / post)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "馬",
          "icon": "🐎",
          "name": "Horse",
          "meaning": "relay horse",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "尺",
          "icon": "🚉",
          "name": "Measure / Post",
          "meaning": "station / post",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 177,
    "kanji": "無事",
    "jp_reading": "buji",
    "zh_pinyin": "wúshì",
    "meaning_en": "JP: safe and sound / peaceable outcome; ZH: free of business / idle / without trouble",
    "relation": "half_friend",
    "fun_fact": "Both mean without incident; Japanese frequently uses buji as a relieved sigh that someone arrived safely without harm, while Chinese often means having nothing to do.",
    "clues": [
      "Everyone breathed a sigh of relief once the crew returned _____.",
      "With all errands finished early, his afternoon was _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "灬/火",
      "icon": "🔥",
      "name": "Fire",
      "position": "whole",
      "breakdown": "灬/火 (fire / heat) + 事 (affair / task)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "灬/火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "jaMeaning": "fire / smoke",
          "zhMeaning": "fire / heat",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "事",
          "icon": "📋",
          "name": "Matter / Affair",
          "meaning": "affair / task",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 178,
    "kanji": "左右",
    "jp_reading": "sayū",
    "zh_pinyin": "zuǒyòu",
    "meaning_en": "JP: control / influence / left and right; ZH: approximately / left and right",
    "relation": "half_friend",
    "fun_fact": "Both express the spatial directions left and right, but Chinese uses zuoyou as a ubiquitous numerical approximation adverb (about/around), while Japanese uses sayu suru as to dominate or sway.",
    "clues": [
      "Small shifts in humidity can heavily _____ the final result.",
      "The box weighs five kilograms, give or take a little _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "工",
      "icon": "🔧",
      "name": "Work / Craft",
      "position": "whole",
      "breakdown": "工 (work / craft) + 右 (mouth / hand)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "工",
          "icon": "🔧",
          "name": "Work / Craft",
          "meaning": "work / craft",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "右",
          "icon": "👉",
          "name": "Right Side",
          "meaning": "mouth / hand",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 179,
    "kanji": "必死",
    "jp_reading": "hisshi",
    "zh_pinyin": "bìsǐ",
    "meaning_en": "JP: frantic / desperate exertion; ZH: certain death / mortal doom",
    "relation": "half_friend",
    "fun_fact": "Literally certain death; Chinese retains the fatal literal consequence, whereas Japanese idiomatically shifted it to trying with all one's might as if facing death.",
    "clues": [
      "She made a _____ sprint to catch the last ferry of the night.",
      "Cut off from reinforcements, the unit faced _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "必",
      "icon": "❗",
      "name": "Must / Certain",
      "position": "whole",
      "breakdown": "必 (heart / certain) + 死 (bones / end)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "必",
          "icon": "❗",
          "name": "Must / Certain",
          "meaning": "heart / certain",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "死",
          "icon": "💀",
          "name": "Death",
          "meaning": "bones / end",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 180,
    "kanji": "念頭",
    "jp_reading": "nentō",
    "zh_pinyin": "niàntóu",
    "meaning_en": "JP: conscious awareness / mind; ZH: fleeting impulse / stray thought",
    "relation": "half_friend",
    "fun_fact": "In Chinese, niantou describes a spontaneous notion or whim, whereas Japanese nento ni oku means solemnly keeping a strategic concept firmly fixed in mind.",
    "clues": [
      "Keep that warning in _____ before signing anything.",
      "A sudden _____ crossed her mind while waiting at the light."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "今",
      "icon": "⏳",
      "name": "Now / Hold",
      "position": "top",
      "breakdown": "今 (keep in mind) + 心 (heart / thought) + 豆 (bean / vessel)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "今",
          "icon": "⏳",
          "name": "Now / Hold",
          "meaning": "keep in mind",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "心",
          "icon": "❤️",
          "name": "Heart",
          "meaning": "heart / thought",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "豆",
          "icon": "🫘",
          "name": "Bean",
          "meaning": "bean / vessel",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 181,
    "kanji": "鉛筆",
    "jp_reading": "enpitsu",
    "zh_pinyin": "qiānbǐ",
    "meaning_en": "graphite pencil",
    "relation": "true_friend",
    "fun_fact": "Literally lead brush; adopted during the early modern era across East Asia based on the misconception that graphite was a form of lead.",
    "clues": [
      "A sharp point on a soft _____ makes shading effortless.",
      "A sharp point on a soft _____ makes shading effortless."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "钅/金",
      "icon": "🪙",
      "name": "Metal / Gold",
      "position": "whole",
      "breakdown": "钅/金 (metal / coin) + 竹 (bamboo / craft)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "钅/金",
          "icon": "🪙",
          "name": "Metal / Gold",
          "meaning": "metal / coin",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "竹",
          "icon": "🎋",
          "name": "Bamboo",
          "meaning": "bamboo / craft",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 182,
    "kanji": "雑誌",
    "jp_reading": "zasshi",
    "zh_pinyin": "zázhì",
    "meaning_en": "periodical magazine",
    "relation": "true_friend",
    "fun_fact": "Originally meaning miscellaneous anecdotal records in imperial dynastic libraries, it was adapted in the 19th century to denote periodical print magazines.",
    "clues": [
      "She flipped through a glossy _____ while waiting in the lobby.",
      "She flipped through a glossy _____ while waiting in the lobby."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "雑",
      "icon": "📚",
      "name": "Mixed / Misc",
      "position": "whole",
      "breakdown": "雑 (gather / bird) + 讠/言 (speech / words)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "雑",
          "icon": "📚",
          "name": "Mixed / Misc",
          "meaning": "gather / bird",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "讠/言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 183,
    "kanji": "小説",
    "jp_reading": "shōsetsu",
    "zh_pinyin": "xiǎoshuō",
    "meaning_en": "prose novel / literary fiction",
    "relation": "true_friend",
    "fun_fact": "Found in the ancient Zhuangzi meaning petty trivial talk; revived in modern East Asia to translate the substantial Western literary genre of the novel.",
    "clues": [
      "He stayed up past midnight to finish the final chapter of the _____.",
      "He stayed up past midnight to finish the final chapter of the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "小",
      "icon": "🔹",
      "name": "Small",
      "position": "whole",
      "breakdown": "小 (small / fine) + 言 (words / speech) + 兌 (explain / fiction)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "小",
          "icon": "🔹",
          "name": "Small",
          "meaning": "small / fine",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "words / speech",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "兌",
          "icon": "😊",
          "name": "Exchange / Joy",
          "meaning": "explain / fiction",
          "jaMeaning": "novel / theory",
          "zhMeaning": "novel / speak",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 184,
    "kanji": "詩人",
    "jp_reading": "shijin",
    "zh_pinyin": "shīrén",
    "meaning_en": "poet",
    "relation": "true_friend",
    "fun_fact": "An esteemed shared literary title dating back over two millennia, applied with equal reverence to classical bards like Li Bai and modern poets.",
    "clues": [
      "The _____ scribbled lines of verse onto the back of a napkin.",
      "The _____ scribbled lines of verse onto the back of a napkin."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "讠/言",
      "icon": "💬",
      "name": "Speech",
      "position": "whole",
      "breakdown": "讠/言 (speech / words) + 人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "讠/言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 185,
    "kanji": "画家",
    "jp_reading": "gaka",
    "zh_pinyin": "huàjiā",
    "meaning_en": "painter / visual artist",
    "relation": "true_friend",
    "fun_fact": "Combining painting (hua/ga) with expert master (jia/ka), shared identically across both civilizations to celebrate fine artists.",
    "clues": [
      "Turpentine and linseed oil scented the _____’s studio.",
      "Turpentine and linseed oil scented the _____’s studio."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "画",
      "icon": "🖼️",
      "name": "Picture",
      "position": "whole",
      "breakdown": "画 (frame / drawing) + 宀 (roof / house)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "画",
          "icon": "🖼️",
          "name": "Picture",
          "meaning": "frame / drawing",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 186,
    "kanji": "歌手",
    "jp_reading": "kashu",
    "zh_pinyin": "gēshǒu",
    "meaning_en": "vocal singer",
    "relation": "true_friend",
    "fun_fact": "Utilizing the professional agent suffix hand (shu/te), this term serves as the standard word for modern vocalists and pop stars across East Asia.",
    "clues": [
      "The _____ adjusted the microphone stand before the encore.",
      "The _____ adjusted the microphone stand before the encore."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "哥",
      "icon": "🗣️",
      "name": "Chant",
      "position": "left",
      "breakdown": "哥 (chant / melody) + 欠 (breath / sing) + 手 (hand / action)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "哥",
          "icon": "🗣️",
          "name": "Chant",
          "meaning": "chant / melody",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "欠",
          "icon": "🌬️",
          "name": "Breath",
          "meaning": "breath / sing",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 187,
    "kanji": "選手",
    "jp_reading": "senshu",
    "zh_pinyin": "xuǎnshǒu",
    "meaning_en": "competitive athlete / sporting player",
    "relation": "true_friend",
    "fun_fact": "Literally selected hand; designated across both languages for team members selected to represent a school, club, or Olympic nation.",
    "clues": [
      "Every _____ stretched along the sideline before the whistle blew.",
      "Every _____ stretched along the sideline before the whistle blew."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "wrap-bl",
      "breakdown": "辶 (move / advance) + 巽 (select / pick) + 手 (hand / action)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "move / advance",
          "position": "wrap-bl"
        },
        {
          "charIndex": 0,
          "glyph": "巽",
          "icon": "✅",
          "name": "Choose",
          "meaning": "select / pick",
          "position": "inner-tr"
        },
        {
          "charIndex": 1,
          "glyph": "手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 188,
    "kanji": "練習",
    "jp_reading": "renshū",
    "zh_pinyin": "liànxí",
    "meaning_en": "practice / drill / rehearsal",
    "relation": "true_friend",
    "fun_fact": "Combining drilling silk (lian) with repetitive practicing (xi), shared without difference in sports, musical arts, and academic exercises.",
    "clues": [
      "An hour of daily _____ smoothed out the trickiest passages.",
      "An hour of daily _____ smoothed out the trickiest passages."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "whole",
      "breakdown": "糸 (thread / tie) + 習 (feathers / practice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / tie",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "習",
          "icon": "🪶",
          "name": "Learn / Practice",
          "meaning": "feathers / practice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 189,
    "kanji": "予習",
    "jp_reading": "yoshū",
    "zh_pinyin": "yùxí",
    "meaning_en": "previewing upcoming lessons / lesson pre-study",
    "relation": "true_friend",
    "fun_fact": "The pedagogical pairing of pre-studying before a lecture, practiced with rigorous discipline in schools throughout both countries.",
    "clues": [
      "Skimming the next unit tonight as _____ makes tomorrow easier.",
      "Skimming the next unit tonight as _____ makes tomorrow easier."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "予",
      "icon": "📅",
      "name": "Beforehand",
      "position": "whole",
      "breakdown": "予 (advance / give) + 習 (feathers / practice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "予",
          "icon": "📅",
          "name": "Beforehand",
          "meaning": "advance / give",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "習",
          "icon": "🪶",
          "name": "Learn / Practice",
          "meaning": "feathers / practice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 190,
    "kanji": "復習",
    "jp_reading": "fukushū",
    "zh_pinyin": "fùxí",
    "meaning_en": "reviewing past lessons / revision",
    "relation": "true_friend",
    "fun_fact": "The complementary counterpart to yoshu/yuxi, encouraging students across East Asia to review classroom notes to consolidate memory.",
    "clues": [
      "Setting aside twenty minutes for _____ keeps formulas fresh.",
      "Setting aside twenty minutes for _____ keeps formulas fresh."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "彳",
      "icon": "🚶",
      "name": "Step",
      "position": "whole",
      "breakdown": "彳 (walk / step) + 習 (feathers / practice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "彳",
          "icon": "🚶",
          "name": "Step",
          "meaning": "walk / step",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "習",
          "icon": "🪶",
          "name": "Learn / Practice",
          "meaning": "feathers / practice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 191,
    "kanji": "連絡",
    "jp_reading": "renraku",
    "zh_pinyin": "liánluò",
    "meaning_en": "contact / communication liaison",
    "relation": "true_friend",
    "fun_fact": "Combining connecting and twine; ubiquitous in East Asian business culture for keeping colleagues continuously informed of developments.",
    "clues": [
      "Drop us a quick note to stay in _____ while you’re away.",
      "Drop us a quick note to stay in _____ while you’re away."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "whole",
      "breakdown": "辶 (path / movement) + 糸 (thread / tie)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "path / movement",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / tie",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 192,
    "kanji": "集合",
    "jp_reading": "shūgō",
    "zh_pinyin": "jíhé",
    "meaning_en": "assembly gathering / mathematical set",
    "relation": "true_friend",
    "fun_fact": "Used identically for groups of people gathering at a rendezvous point as well as mathematical set theory in classrooms.",
    "clues": [
      "Everyone agreed to _____ by the fountain ten minutes early.",
      "Everyone agreed to _____ by the fountain ten minutes early."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "集",
      "icon": "🎯",
      "name": "Gather",
      "position": "whole",
      "breakdown": "集 (birds / tree) + 人 (bring together) + 口 (fit / match)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "集",
          "icon": "🎯",
          "name": "Gather",
          "meaning": "birds / tree",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Cover / Join",
          "meaning": "bring together",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth / Vessel",
          "meaning": "fit / match",
          "jaMeaning": "schedule / fit",
          "zhMeaning": "contract / match",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 193,
    "kanji": "解散",
    "jp_reading": "kaisan",
    "zh_pinyin": "jiǎisàn",
    "meaning_en": "dismissal / disbanding / dissolution",
    "relation": "true_friend",
    "fun_fact": "Used universally for adjourning a crowd after an event, ending a military formation, or formally dissolving a legislative parliament.",
    "clues": [
      "Once the announcement ended, the crowd began to _____.",
      "Once the announcement ended, the crowd began to _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "角",
      "icon": "📐",
      "name": "Angle / Horn",
      "position": "whole",
      "breakdown": "角 (corner / horn) + 散 (strike / scatter)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "角",
          "icon": "📐",
          "name": "Angle / Horn",
          "meaning": "corner / horn",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "散",
          "icon": "🍃",
          "name": "Scatter",
          "meaning": "strike / scatter",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 194,
    "kanji": "予約",
    "jp_reading": "yoyaku",
    "zh_pinyin": "yùyuē",
    "meaning_en": "advance booking / reservation",
    "relation": "true_friend",
    "fun_fact": "Combining beforehand (yo/yu) and covenant agreement (yaku/yue), essential for reserving hotel rooms and restaurant tables in both nations.",
    "clues": [
      "Tables fill up on weekends unless you call ahead for a _____.",
      "Tables fill up on weekends unless you call ahead for a _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "予",
      "icon": "📅",
      "name": "Beforehand",
      "position": "whole",
      "breakdown": "予 (advance / give) + 糸 (cord / bind) + 勺 (promise / brief)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "予",
          "icon": "📅",
          "name": "Beforehand",
          "meaning": "advance / give",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "cord / bind",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "勺",
          "icon": "🤝",
          "name": "Ladle / Compact",
          "meaning": "promise / brief",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 195,
    "kanji": "食事",
    "jp_reading": "shokuji",
    "zh_pinyin": "shíshì",
    "meaning_en": "taking a meal / dining",
    "relation": "true_friend",
    "fun_fact": "Literally food matter; used politely across both languages to elevate the act of eating into formal dining.",
    "clues": [
      "They paused their errands to sit down for a proper _____.",
      "They paused their errands to sit down for a proper _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "食",
      "icon": "🍜",
      "name": "Food",
      "position": "whole",
      "breakdown": "食 (food / meal) + 事 (affair / task)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "食",
          "icon": "🍜",
          "name": "Food",
          "meaning": "food / meal",
          "jaMeaning": "food / meal",
          "zhMeaning": "food / flatbread",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "事",
          "icon": "📋",
          "name": "Matter / Affair",
          "meaning": "affair / task",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 196,
    "kanji": "乾杯",
    "jp_reading": "kanpai",
    "zh_pinyin": "gānbēi",
    "meaning_en": "cheers / toast / bottoms up",
    "relation": "true_friend",
    "fun_fact": "Literally dry the cup; while Japanese kanpai is a general friendly cheers without requiring emptying the glass, Chinese ganbei literally challenges you to drain the entire cup.",
    "clues": [
      "Glasses clinked around the table as everyone called out “_____!”",
      "Glasses clinked around the table as everyone called out “_____!”"
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "乾",
      "icon": "🏜️",
      "name": "Dry / Toast",
      "position": "whole",
      "breakdown": "乾 (mist / dry) + 木 (wood / tree)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "乾",
          "icon": "🏜️",
          "name": "Dry / Toast",
          "meaning": "mist / dry",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 197,
    "kanji": "砂糖",
    "jp_reading": "satō",
    "zh_pinyin": "shātáng",
    "meaning_en": "granulated sugar",
    "relation": "true_friend",
    "fun_fact": "Literally sand sugar, reflecting the granular crystallization process that revolutionized sweet confectionery across early modern East Asia.",
    "clues": [
      "A pinch of _____ balanced the tartness of the sauce.",
      "A pinch of _____ balanced the tartness of the sauce."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "石",
      "icon": "🪨",
      "name": "Stone",
      "position": "whole",
      "breakdown": "石 (stone / mineral) + 米 (grain / rice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "石",
          "icon": "🪨",
          "name": "Stone",
          "meaning": "stone / mineral",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "米",
          "icon": "🌾",
          "name": "Grain / Rice",
          "meaning": "grain / rice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 198,
    "kanji": "醤油",
    "jp_reading": "shōyu",
    "zh_pinyin": "jiàngyóu",
    "meaning_en": "soy sauce",
    "relation": "true_friend",
    "fun_fact": "Literally ferment oil; the quintessential culinary liquid seasoning of East Asia, shared identically in character composition and kitchen pride.",
    "clues": [
      "A splash of _____ darkened the broth and added savory depth.",
      "A splash of _____ darkened the broth and added savory depth."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "酉",
      "icon": "🍶",
      "name": "Ferment / Wine",
      "position": "whole",
      "breakdown": "酉 (ferment / alcohol) + 氵/水 (water / liquid)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "酉",
          "icon": "🍶",
          "name": "Ferment / Wine",
          "meaning": "ferment / alcohol",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 199,
    "kanji": "地図",
    "jp_reading": "chizu",
    "zh_pinyin": "dìtú",
    "meaning_en": "geographic map / atlas",
    "relation": "true_friend",
    "fun_fact": "Literally diagram of the earth; standard cartographic term uniting Chinese and Japanese navigation for centuries.",
    "clues": [
      "They spread the creased _____ across the hood of the car.",
      "They spread the creased _____ across the hood of the car."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "土",
      "icon": "🌍",
      "name": "Earth",
      "position": "left",
      "breakdown": "土 (soil / ground) + 也 (land / earth) + 囗 (frame / border) + 冬 (diagram / map)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "soil / ground",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "也",
          "icon": "🗺️",
          "name": "Extend",
          "meaning": "land / earth",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "囗",
          "icon": "⬜",
          "name": "Enclosure",
          "meaning": "frame / border",
          "position": "box"
        },
        {
          "charIndex": 1,
          "glyph": "冬",
          "icon": "🗺️",
          "name": "Plan / Sketch",
          "meaning": "diagram / map",
          "position": "center"
        }
      ]
    }
  },
  {
    "id": 200,
    "kanji": "空港",
    "jp_reading": "kūkō",
    "zh_pinyin": "kōnggǎng",
    "meaning_en": "aviation airport",
    "relation": "true_friend",
    "fun_fact": "Literally air harbor, poeticizing aviation runways as maritime ports for aircraft, shared harmoniously across both modern languages.",
    "clues": [
      "Shuttles run every ten minutes between downtown and the _____.",
      "Shuttles run every ten minutes between downtown and the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "穴",
      "icon": "🕳️",
      "name": "Cave / Space",
      "position": "top",
      "breakdown": "穴 (hollow / sky) + 工 (work / craft) + 氵 (water / sea) + 巷 (channel / harbor)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "穴",
          "icon": "🕳️",
          "name": "Cave / Space",
          "meaning": "hollow / sky",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "工",
          "icon": "🔧",
          "name": "Work",
          "meaning": "work / craft",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "氵",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / sea",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "巷",
          "icon": "🛤️",
          "name": "Lane",
          "meaning": "channel / harbor",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 201,
    "kanji": "水着",
    "jp_reading": "mizugi",
    "zh_pinyin": "shuǐzhe",
    "meaning_en": "JP: swimming suit; ZH: touching water / water adhering",
    "relation": "false_friend",
    "fun_fact": "Formed in Japanese as water wear, it serves as the everyday word for swimwear, whereas in Chinese it reads as a verb-particle combination for contact with water.",
    "clues": [
      "Hang the damp _____ on the balcony rail to dry in the sun.",
      "Beads of moisture lingered where _____ the cold glass."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "水 (water / liquid) + 目 (eye / sight)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "目",
          "icon": "👁️",
          "name": "Eye / Sight",
          "meaning": "eye / sight",
          "jaMeaning": "eye / demeanor",
          "zhMeaning": "eye / face",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 202,
    "kanji": "湯気",
    "jp_reading": "yuge",
    "zh_pinyin": "tāngqì",
    "meaning_en": "JP: water steam / vapor; ZH: aroma or steam of hot soup",
    "relation": "false_friend",
    "fun_fact": "Since yu retained its archaic meaning of hot bath water in Japan, yuge means rising steam, whereas Chinese tangqi refers specifically to boiling soup vapor.",
    "clues": [
      "Swirls of _____ rose off the outdoor pool in the crisp air.",
      "Fragrant _____ curled upward from the covered ceramic tureen."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵",
      "icon": "💧",
      "name": "Water (水)",
      "position": "left",
      "breakdown": "氵 (water) + 昜 (hot water) + 气 (air / energy)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵",
          "icon": "💧",
          "name": "Water (水)",
          "meaning": "water",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "昜",
          "icon": "☀️",
          "name": "Sun / Heat",
          "meaning": "hot water",
          "jaMeaning": "hot bathwater",
          "zhMeaning": "hot soup / broth",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "气",
          "icon": "💨",
          "name": "Air / Spirit",
          "meaning": "air / energy",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 203,
    "kanji": "鳥居",
    "jp_reading": "torii",
    "zh_pinyin": "niǎojū",
    "meaning_en": "JP: Shinto shrine gateway; ZH: bird dwelling / avian perch",
    "relation": "false_friend",
    "fun_fact": "Literally bird dwelling, these iconic vermilion Shinto gates mark the boundary to sacred grounds, while Chinese reads them purely as bird perches.",
    "clues": [
      "Sunlight slanted through the tall wooden _____ along the hillside path.",
      "Doves settled onto the branches of their evening _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "鳥",
      "icon": "🐦",
      "name": "Bird",
      "position": "whole",
      "breakdown": "鳥 (bird / avian) + 尸 (gate / shelter) + 古 (reside / stand)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "鳥",
          "icon": "🐦",
          "name": "Bird",
          "meaning": "bird / avian",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "尸",
          "icon": "⛩️",
          "name": "Shelter / Frame",
          "meaning": "gate / shelter",
          "jaMeaning": "shrine gate / dwell",
          "zhMeaning": "perch / reside",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "古",
          "icon": "🏛️",
          "name": "Old / Dwell",
          "meaning": "reside / stand",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 204,
    "kanji": "為替",
    "jp_reading": "kawase",
    "zh_pinyin": "wèitì",
    "meaning_en": "JP: money exchange / postal money order; ZH: for the sake of replacing",
    "relation": "false_friend",
    "fun_fact": "Derived from the classical Japanese verb kawasu (to exchange), it is the backbone of Japanese foreign exchange banking, looking completely cryptic in Chinese.",
    "clues": [
      "Banks post daily _____ rates on an electronic board by the counter.",
      "She offered to step in _____ her colleague during the trip."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "為",
      "icon": "🤝",
      "name": "Do / For",
      "position": "whole",
      "breakdown": "為 (claw / act) + 替 (husbands / sun)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "為",
          "icon": "🤝",
          "name": "Do / For",
          "meaning": "claw / act",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "替",
          "icon": "🔄",
          "name": "Replace / Exchange",
          "meaning": "husbands / sun",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 205,
    "kanji": "着物",
    "jp_reading": "kimono",
    "zh_pinyin": "zhewù",
    "meaning_en": "JP: traditional kimono robe; ZH: touching objects / adhering matter",
    "relation": "false_friend",
    "fun_fact": "Originally meaning simply things to wear in Japanese, it became the globally recognized robe, whereas in Chinese it means articles adhering to surfaces.",
    "clues": [
      "She folded the silk _____ carefully along its seams after the festival.",
      "Lint tends to _____ dark wool coats in dry weather."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "目",
      "icon": "👁️",
      "name": "Eye / Sight",
      "position": "whole",
      "breakdown": "目 (eye / sight) + 勿 (creature / thing)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "目",
          "icon": "👁️",
          "name": "Eye / Sight",
          "meaning": "eye / sight",
          "jaMeaning": "eye / demeanor",
          "zhMeaning": "eye / face",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "勿",
          "icon": "🚫",
          "name": "Do Not / Thing",
          "meaning": "creature / thing",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 206,
    "kanji": "襖",
    "jp_reading": "fusuma",
    "zh_pinyin": "ǎo",
    "meaning_en": "JP: opaque sliding room partition; ZH: lined winter jacket / padded coat",
    "relation": "false_friend",
    "fun_fact": "In Chinese, ao is a warm padded winter coat, but Japanese interior architecture appropriated the character for paper-covered sliding partition doors.",
    "clues": [
      "Slide the painted _____ aside to open up the adjoining room.",
      "He layered a warm quilted _____ over his sweater before going out."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "衤",
      "icon": "👘",
      "name": "Clothing (衣)",
      "position": "left",
      "breakdown": "衤 (fabric / garment) + 奥 (inner room / lining)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "衤",
          "icon": "👘",
          "name": "Clothing (衣)",
          "meaning": "fabric / garment",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "奥",
          "icon": "🏠",
          "name": "Inner",
          "meaning": "inner room / lining",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 207,
    "kanji": "羊羹",
    "jp_reading": "yōkan",
    "zh_pinyin": "yánggēng",
    "meaning_en": "JP: sweet jellied red bean paste confection; ZH: hot lamb soup / mutton broth",
    "relation": "false_friend",
    "fun_fact": "Originally a savory Chinese lamb broth that solidified into gelatin when cooled, Zen Buddhist monks in vegetarian Japan adapted it into sweet bean jelly.",
    "clues": [
      "Small squares of chilled _____ accompanied the bitter matcha.",
      "A bowl of spiced _____ took the chill off after the snowstorm."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "羊",
      "icon": "🐑",
      "name": "Sheep",
      "position": "whole",
      "breakdown": "羊 (sheep / ram) + 羔 (sweet / jelly) + 灬 (simmered / broth)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "羊",
          "icon": "🐑",
          "name": "Sheep",
          "meaning": "sheep / ram",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "羔",
          "icon": "🍮",
          "name": "Steamed Paste",
          "meaning": "sweet / jelly",
          "jaMeaning": "sweet bean jelly",
          "zhMeaning": "thick broth",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "灬",
          "icon": "🍲",
          "name": "Simmer / Broth",
          "meaning": "simmered / broth",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 208,
    "kanji": "銭湯",
    "jp_reading": "sentō",
    "zh_pinyin": "qiántāng",
    "meaning_en": "JP: communal public bathhouse; ZH: coin soup",
    "relation": "false_friend",
    "fun_fact": "Combining fee/coin (sen) and hot bath (to), it is Japan's traditional paid public bath, sounding humorously like broth boiled with money to Chinese speakers.",
    "clues": [
      "Neighbors walked down the street carrying towels to the _____.",
      "The joke sounded as nonsensical as simmering a pot of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "金",
      "icon": "🪙",
      "name": "Metal",
      "position": "left",
      "breakdown": "金 (metal) + 戋 (coin / money) + 氵 (water) + 昜 (hot water)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "金",
          "icon": "🪙",
          "name": "Metal",
          "meaning": "metal",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "戋",
          "icon": "💰",
          "name": "Coin",
          "meaning": "coin / money",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "氵",
          "icon": "💧",
          "name": "Water (水)",
          "meaning": "water",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "昜",
          "icon": "☀️",
          "name": "Sun / Heat",
          "meaning": "hot water",
          "jaMeaning": "hot bathwater",
          "zhMeaning": "hot soup / broth",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 209,
    "kanji": "漬物",
    "jp_reading": "tsukemono",
    "zh_pinyin": "zèwù",
    "meaning_en": "JP: pickled preserved vegetables; ZH: soaked things / steepings",
    "relation": "false_friend",
    "fun_fact": "Combining soaking/pickling (tsuke) with things (mono), this ubiquitous Japanese side dish is read literally by Chinese readers as soaked objects.",
    "clues": [
      "A small dish of crisp _____ sat beside the miso soup.",
      "Herbs left _____ in oil slowly infused the bottle with aroma."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 勿 (creature / thing)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "勿",
          "icon": "🚫",
          "name": "Do Not / Thing",
          "meaning": "creature / thing",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 210,
    "kanji": "佃煮",
    "jp_reading": "tsukudani",
    "zh_pinyin": "tiànzhǔ",
    "meaning_en": "JP: seafood or seaweed simmered in soy sauce; ZH: tenant farmer boiling",
    "relation": "false_friend",
    "fun_fact": "Originated on Tsukuda Island in Edo by preserving small fish in sweet soy sauce; to Chinese readers, the characters suggest tenant farmers cooking.",
    "clues": [
      "A spoonful of savory _____ went right on top of the steamed rice.",
      "Old records mentioned _____ over open fires in the countryside."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻/人",
      "icon": "🧍",
      "name": "Person",
      "position": "whole",
      "breakdown": "亻/人 (person / human) + 煮 (person / fire)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "煮",
          "icon": "🍲",
          "name": "Boil / Simmer",
          "meaning": "person / fire",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 211,
    "kanji": "質屋",
    "jp_reading": "shichiya",
    "zh_pinyin": "zhìwū",
    "meaning_en": "JP: pawnbroker shop; ZH: pawn room / hostage quarters",
    "relation": "false_friend",
    "fun_fact": "Using the kanji for pledge/hostage (shichi/zhi), Japanese combines it with shop (ya) for pawnshops, whereas modern Chinese uses dangpu.",
    "clues": [
      "Vintage guitars and watches lined the window of the _____.",
      "Envoys were lodged inside the guarded _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "貝",
      "icon": "💰",
      "name": "Wealth / Value",
      "position": "whole",
      "breakdown": "貝 (value / trade) + 屋 (house / shop)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "貝",
          "icon": "💰",
          "name": "Wealth / Value",
          "meaning": "value / trade",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "屋",
          "icon": "🏠",
          "name": "Roof / Shop",
          "meaning": "house / shop",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 212,
    "kanji": "寄付",
    "jp_reading": "kifu",
    "zh_pinyin": "jìfù",
    "meaning_en": "JP: charitable monetary donation; ZH: send on deposit / mail to care of",
    "relation": "false_friend",
    "fun_fact": "In Japanese, kifu is the standard term for contributing funds to charity, while in Chinese postal context, jifu historically meant sending items on deposit.",
    "clues": [
      "Alumni organized a drive to collect a generous _____.",
      "Please _____ the package to the front office for safekeeping."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "宀",
      "icon": "🏠",
      "name": "Roof / Home",
      "position": "whole",
      "breakdown": "宀 (roof / house) + 亻/人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 213,
    "kanji": "悪寒",
    "jp_reading": "okan",
    "zh_pinyin": "èhán",
    "meaning_en": "JP: fever chills / ague; ZH: aversion to cold temperatures",
    "relation": "false_friend",
    "fun_fact": "In Japanese medicine, okan refers to the uncontrollable shivering that precedes a high fever, whereas Chinese ehan describes disliking cold climates.",
    "clues": [
      "Sudden _____ made him reach for an extra blanket before the fever hit.",
      "Tropical plants suffer from _____ when temperatures drop."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "悪",
      "icon": "⬇️",
      "name": "Sub / Cross",
      "position": "whole",
      "breakdown": "悪 (inferior / bad) + 宀 (roof / house)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "悪",
          "icon": "⬇️",
          "name": "Sub / Cross",
          "meaning": "inferior / bad",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "宀",
          "icon": "🏠",
          "name": "Roof / Home",
          "meaning": "roof / house",
          "jaMeaning": "house / landlord",
          "zhMeaning": "house / everyone",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 214,
    "kanji": "泥水",
    "jp_reading": "doromizu",
    "zh_pinyin": "níshuǐ",
    "meaning_en": "JP: demimonde / red-light district life; ZH: muddy water / plastering mortar",
    "relation": "false_friend",
    "fun_fact": "Beyond literal muddy water, Japanese literature idiomatically calls working in the pleasure quarters living in the mud-water world (doromizu-kagyō).",
    "clues": [
      "Stories portrayed the bittersweet lives of entertainers in the _____.",
      "Heavy wagons churned the unpaved lane into _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 水 (water / liquid)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 215,
    "kanji": "有為",
    "jp_reading": "yūi",
    "zh_pinyin": "yǒuwéi",
    "meaning_en": "JP: promising talent / capable; ZH: action-oriented / having great promise",
    "relation": "half_friend",
    "fun_fact": "Both derive from Buddhist active worldly karma, developing into secular descriptions of promising youth with bright futures.",
    "clues": [
      "Advisors recognized her early on as a _____ researcher.",
      "Advisors recognized her early on as a _____ researcher."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "有",
      "icon": "🤝",
      "name": "Have / Exist",
      "position": "whole",
      "breakdown": "有 (hand / meat) + 為 (claw / act)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "有",
          "icon": "🤝",
          "name": "Have / Exist",
          "meaning": "hand / meat",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "為",
          "icon": "🤝",
          "name": "Do / For",
          "meaning": "claw / act",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 216,
    "kanji": "算盤",
    "jp_reading": "soroban",
    "zh_pinyin": "suànpán",
    "meaning_en": "JP: Japanese abacus; ZH: Chinese abacus / calculating scheme",
    "relation": "half_friend",
    "fun_fact": "Imported from Ming China, Japan modified the beads from a 2:5 configuration to a 1:4 design, keeping the classical name intact.",
    "clues": [
      "Wooden beads clicked rapidly as the clerk tallied totals on an _____.",
      "Wooden beads clicked rapidly as the clerk tallied totals on an _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "竹",
      "icon": "🎋",
      "name": "Bamboo",
      "position": "whole",
      "breakdown": "竹 (bamboo / craft) + 皿 (bowl / dish)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "竹",
          "icon": "🎋",
          "name": "Bamboo",
          "meaning": "bamboo / craft",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "皿",
          "icon": "🥣",
          "name": "Dish / Vessel",
          "meaning": "bowl / dish",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 217,
    "kanji": "空手",
    "jp_reading": "karate",
    "zh_pinyin": "kōngshǒu",
    "meaning_en": "JP: martial art of karate; ZH: empty-handed",
    "relation": "half_friend",
    "fun_fact": "Originally written as Chinese hand in Okinawa, the first character was changed in 1930s Japan to empty hand, aligning with Chinese kongshou.",
    "clues": [
      "White belts lined up in rows at the start of _____ class.",
      "He arrived at the doorstep completely _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "穴",
      "icon": "🕳️",
      "name": "Cave / Space",
      "position": "top",
      "breakdown": "穴 (hollow / sky) + 工 (work / craft) + 手 (hand / action)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "穴",
          "icon": "🕳️",
          "name": "Cave / Space",
          "meaning": "hollow / sky",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "工",
          "icon": "🔧",
          "name": "Work",
          "meaning": "work / craft",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 218,
    "kanji": "芸者",
    "jp_reading": "geisha",
    "zh_pinyin": "yìzhě",
    "meaning_en": "JP: traditional geisha entertainer; ZH: professional artist / artisan",
    "relation": "half_friend",
    "fun_fact": "Literally practitioner of arts; Chinese applies it widely to theatrical performers and artisans, while Japanese made it a globally recognized icon.",
    "clues": [
      "Guests watched a graceful shamisen performance by the _____.",
      "The gallery honored the veteran _____ for decades of craft."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "艹",
      "icon": "🌿",
      "name": "Plant / Grass",
      "position": "whole",
      "breakdown": "艹 (plant / herb) + 者 (old / person)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Grass",
          "meaning": "plant / herb",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "者",
          "icon": "🧍",
          "name": "Person / One Who",
          "meaning": "old / person",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 219,
    "kanji": "忍者",
    "jp_reading": "ninja",
    "zh_pinyin": "rěnzhě",
    "meaning_en": "JP: covert shinobi assassin / scout; ZH: person who exercises patient endurance",
    "relation": "half_friend",
    "fun_fact": "In Chinese, renzhe is an ethically self-controlled person who endures hardship, while Japanese shinobi/ninja emphasized covert stealth.",
    "clues": [
      "Tales described a shadowy _____ slipping unseen across the rooftops.",
      "A true _____ stays composed no matter how loud the provocation."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "忍",
      "icon": "🗡️",
      "name": "Endure / Conceal",
      "position": "whole",
      "breakdown": "忍 (blade / heart) + 者 (old / person)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "忍",
          "icon": "🗡️",
          "name": "Endure / Conceal",
          "meaning": "blade / heart",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "者",
          "icon": "🧍",
          "name": "Person / One Who",
          "meaning": "old / person",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 220,
    "kanji": "侍",
    "jp_reading": "samurai",
    "zh_pinyin": "shì",
    "meaning_en": "JP: samurai warrior; ZH: wait upon / attendant servant",
    "relation": "half_friend",
    "fun_fact": "Derived from the classical Japanese verb saburau (to serve closely), turning royal bodyguards into warrior nobles, while Chinese kept the serving verb.",
    "clues": [
      "Stories of feudal _____ still inspire period dramas today.",
      "Attendants stood quietly ready to _____ the guests."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻/人",
      "icon": "🧍",
      "name": "Person",
      "position": "whole",
      "breakdown": "亻/人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 221,
    "kanji": "将軍",
    "jp_reading": "shōgun",
    "zh_pinyin": "jiāngjūn",
    "meaning_en": "JP: hereditary military dictator; ZH: military general / chess check",
    "relation": "half_friend",
    "fun_fact": "In Chinese, jiangjun is any general rank officer or chess check, whereas in Japanese history, Shogun specifically designated the supreme military ruler.",
    "clues": [
      "For generations, the _____ held supreme authority from Edo.",
      "One clever move put the opponent’s piece in _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "寸",
      "icon": "📐",
      "name": "Inch / Hand",
      "position": "whole",
      "breakdown": "寸 (measure / hand) + 車 (vehicle / wheel)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "寸",
          "icon": "📐",
          "name": "Inch / Hand",
          "meaning": "measure / hand",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "車",
          "icon": "🚗",
          "name": "Vehicle",
          "meaning": "vehicle / wheel",
          "jaMeaning": "train / vehicle",
          "zhMeaning": "car / vehicle",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 222,
    "kanji": "浪人",
    "jp_reading": "rōnin",
    "zh_pinyin": "làngrén",
    "meaning_en": "JP: masterless samurai / university exam repeater; ZH: drifter / vagabond",
    "relation": "half_friend",
    "fun_fact": "Literally wave man; originally displaced wandering peasants in China, later masterless samurai, and now students studying another year for college entry.",
    "clues": [
      "After the clan disbanded, the _____ traveled without a master.",
      "He spent his twenties as a carefree _____, drifting from city to city."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 223,
    "kanji": "鳥肌",
    "jp_reading": "torihada",
    "zh_pinyin": "niǎojī",
    "meaning_en": "JP: goosebumps; ZH: chicken/bird skin flesh",
    "relation": "half_friend",
    "fun_fact": "Both languages associate goosebumps with plucked fowl, though Chinese more commonly says chicken skin (jipi) while Japanese prefers bird skin (torihada).",
    "clues": [
      "A sudden draft raised _____ along her arms.",
      "A sudden draft raised _____ along her arms."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "鳥",
      "icon": "🐦",
      "name": "Bird",
      "position": "whole",
      "breakdown": "鳥 (bird / avian) + 月 (moon / body)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "鳥",
          "icon": "🐦",
          "name": "Bird",
          "meaning": "bird / avian",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "月",
          "icon": "🌙",
          "name": "Moon / Body",
          "meaning": "moon / body",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 224,
    "kanji": "紅葉",
    "jp_reading": "kōyō",
    "zh_pinyin": "hóngyè",
    "meaning_en": "JP: autumn colored leaves; ZH: red maple leaves",
    "relation": "half_friend",
    "fun_fact": "Read as kōyō or momiji in Japanese to encompass all deciduous autumn color changes, whereas Chinese hongye focuses explicitly on red maple foliage.",
    "clues": [
      "Hillsides turned brilliant crimson and gold at the peak of _____.",
      "A single pressed _____ lay between the pages of the book."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "whole",
      "breakdown": "糸 (thread / tie) + 艹 (plant / herb)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / tie",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Grass",
          "meaning": "plant / herb",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 225,
    "kanji": "浴衣",
    "jp_reading": "yukata",
    "zh_pinyin": "yùyī",
    "meaning_en": "JP: light cotton summer kimono; ZH: terrycloth bathrobe",
    "relation": "half_friend",
    "fun_fact": "Originating as an aristocrat's steam-bath undergarment, yukata evolved into festival wear in Japan, while Chinese uses yuyi for modern bathrobes.",
    "clues": [
      "Cotton _____ and wooden clogs filled the summer festival streets.",
      "She wrapped herself in a thick terry _____ after the shower."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 衣 (clothing / fabric)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "衣",
          "icon": "👘",
          "name": "Clothing",
          "meaning": "clothing / fabric",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 226,
    "kanji": "下駄",
    "jp_reading": "geta",
    "zh_pinyin": "xiàtuó",
    "meaning_en": "JP: elevated wooden thong clogs; ZH: lower wooden footwear teeth",
    "relation": "half_friend",
    "fun_fact": "The wooden clogs invented in ancient southern China to traverse muddy roads survived continuously in Japanese geta footwear.",
    "clues": [
      "Two wooden teeth beneath the sole give _____ their distinct clack.",
      "Two wooden teeth beneath the sole give _____ their distinct clack."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "一",
      "icon": "1️⃣",
      "name": "One / Horizon",
      "position": "whole",
      "breakdown": "一 (one / unity) + 馬 (horse / transit)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "一",
          "icon": "1️⃣",
          "name": "One / Horizon",
          "meaning": "one / unity",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "馬",
          "icon": "🐎",
          "name": "Horse",
          "meaning": "horse / transit",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 227,
    "kanji": "畳",
    "jp_reading": "tatami",
    "zh_pinyin": "dié",
    "meaning_en": "JP: rush-covered woven straw flooring mat; ZH: fold up / stack in layers",
    "relation": "half_friend",
    "fun_fact": "Derived from the Japanese verb tatamu (to fold up portable mats), while Chinese preserves the original verbal meaning of folding and stacking.",
    "clues": [
      "The faint scent of woven rush grass filled the _____ room.",
      "She neatly _____ the dry sheets before putting them away."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "田",
      "icon": "🌾",
      "name": "Field",
      "position": "whole",
      "breakdown": "田 (field / land)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "田",
          "icon": "🌾",
          "name": "Field",
          "meaning": "field / land",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 228,
    "kanji": "障子",
    "jp_reading": "shōji",
    "zh_pinyin": "zhàngzi",
    "meaning_en": "JP: translucent paper-paned sliding screen lattice; ZH: obstacle screen / protective partition",
    "relation": "half_friend",
    "fun_fact": "In ancient China, zhangzi shielded people from cold drafts, which Japan refined into delicate wooden latticework pasted with translucent washi paper.",
    "clues": [
      "Soft diffused daylight glowed through the lattice of the _____.",
      "They set up a folding _____ to shield the corner from drafts."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "阝/邑",
      "icon": "🏘️",
      "name": "City / Mound",
      "position": "whole",
      "breakdown": "阝/邑 (town / place) + 子 (child / offspring)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "阝/邑",
          "icon": "🏘️",
          "name": "City / Mound",
          "meaning": "town / place",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 229,
    "kanji": "暖簾",
    "jp_reading": "noren",
    "zh_pinyin": "nuǎnjiān",
    "meaning_en": "JP: commercial split-doorway fabric curtain; ZH: thermal hanging curtain",
    "relation": "half_friend",
    "fun_fact": "Originally thermal doorway drapes in Zen temples, noren became shopkeeper branding banners in Japan, symbolizing corporate reputation.",
    "clues": [
      "Duck beneath the split cloth _____ to step inside the shop.",
      "Hang a heavy _____ across the doorway to keep the warmth in."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "日",
      "icon": "☀️",
      "name": "Sun / Time",
      "position": "whole",
      "breakdown": "日 (sun / time) + 竹 (bamboo / craft)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "日",
          "icon": "☀️",
          "name": "Sun / Time",
          "meaning": "sun / time",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "竹",
          "icon": "🎋",
          "name": "Bamboo",
          "meaning": "bamboo / craft",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 230,
    "kanji": "提灯",
    "jp_reading": "chōchin",
    "zh_pinyin": "tíbiǎo",
    "meaning_en": "JP: collapsible paper-ribbed lantern; ZH: carrying a lantern",
    "relation": "half_friend",
    "fun_fact": "Literally carrying a lamp; in Japanese it represents the distinct bamboo-ribbed collapsible cylindrical paper lantern hung outside taverns.",
    "clues": [
      "Warm light glowed through the ribbed paper _____ outside the stall.",
      "Guards patrolled the dark courtyard _____ in hand."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "扌/手",
      "icon": "✋",
      "name": "Hand",
      "position": "whole",
      "breakdown": "扌/手 (hand / action) + 灬/火 (fire / heat)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "扌/手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "灬/火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "jaMeaning": "fire / smoke",
          "zhMeaning": "fire / heat",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 231,
    "kanji": "煎餅",
    "jp_reading": "senbei",
    "zh_pinyin": "jiānbing",
    "meaning_en": "JP: hard toasted rice cracker; ZH: pan-fried thin savory wheat crepe",
    "relation": "half_friend",
    "fun_fact": "While Northern Chinese jianbing is a soft rolled breakfast crepe, Japanese senbei evolved into hard, savory baked or grilled rice crackers.",
    "clues": [
      "A crisp snap echoed as she broke the soy-glazed _____ in half.",
      "Street vendors folded eggs and herbs into a warm _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "灬/火",
      "icon": "🔥",
      "name": "Fire",
      "position": "whole",
      "breakdown": "灬/火 (fire / heat) + 飠/食 (food / meal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "灬/火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "jaMeaning": "fire / smoke",
          "zhMeaning": "fire / heat",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "飠/食",
          "icon": "🍜",
          "name": "Food",
          "meaning": "food / meal",
          "jaMeaning": "food / meal",
          "zhMeaning": "food / flatbread",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 232,
    "kanji": "刺身",
    "jp_reading": "sashimi",
    "zh_pinyin": "cìshēn",
    "meaning_en": "JP: sliced fresh raw fish; ZH: tattooing or piercing the human flesh",
    "relation": "half_friend",
    "fun_fact": "Literally pierced flesh; Edo culinary masters coined sashimi to avoid cutting the fish's body (kirimi), while in Chinese it evokes skin tattooing.",
    "clues": [
      "Chilled slices of _____ were arranged neatly over shredded daikon.",
      "Ancient customs involved ritual _____ among warriors."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "刂/刀",
      "icon": "⚔️",
      "name": "Blade / Cut",
      "position": "whole",
      "breakdown": "刂/刀 (blade / cut) + 身 (body / person)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "刂/刀",
          "icon": "⚔️",
          "name": "Blade / Cut",
          "meaning": "blade / cut",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "身",
          "icon": "🧍",
          "name": "Body / Self",
          "meaning": "body / person",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 233,
    "kanji": "味噌",
    "jp_reading": "miso",
    "zh_pinyin": "wèicēng",
    "meaning_en": "JP: fermented soybean seasoning paste; ZH: flavored miso paste",
    "relation": "half_friend",
    "fun_fact": "Derived from early Chinese fermented seasonings (jiang), Japan standardized miso into an indispensable soup paste and savory cooking foundation.",
    "clues": [
      "A spoonful of aged _____ dissolved smoothly into the hot broth.",
      "A spoonful of aged _____ dissolved smoothly into the hot broth."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "口",
      "icon": "👄",
      "name": "Mouth",
      "position": "whole",
      "breakdown": "口 (mouth / voice) + 噌 (simmer / sigh)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "噌",
          "icon": "🍲",
          "name": "Simmer / Sigh",
          "meaning": "simmer / sigh",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 234,
    "kanji": "居酒屋",
    "jp_reading": "izakaya",
    "zh_pinyin": "jūjiǔwū",
    "meaning_en": "JP: casual dining tavern; ZH: stay-and-drink house",
    "relation": "half_friend",
    "fun_fact": "In Edo Japan, customers would stay at the sake shop (i-zake) to drink directly on premise, creating the modern izakaya culture.",
    "clues": [
      "Lanterns lit up the alley outside the bustling neighborhood _____.",
      "Lanterns lit up the alley outside the bustling neighborhood _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "尸",
      "icon": "⛩️",
      "name": "Shelter / Frame",
      "position": "top",
      "breakdown": "尸 (gate / shelter) + 古 (reside / stand) + 氵/水 (water / liquid) + 屋 (house / shop)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "尸",
          "icon": "⛩️",
          "name": "Shelter / Frame",
          "meaning": "gate / shelter",
          "jaMeaning": "shrine gate / dwell",
          "zhMeaning": "perch / reside",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "古",
          "icon": "🏛️",
          "name": "Old / Dwell",
          "meaning": "reside / stand",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 2,
          "glyph": "屋",
          "icon": "🏠",
          "name": "Roof / Shop",
          "meaning": "house / shop",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 235,
    "kanji": "屋台",
    "jp_reading": "yatai",
    "zh_pinyin": "wūtái",
    "meaning_en": "JP: mobile street food pushcart / festival float; ZH: roof terrace platform",
    "relation": "half_friend",
    "fun_fact": "In Japan, yatai famous in Fukuoka are open-air wheeled street stalls serving ramen and skewers, while Chinese reads it as a roof pavilion.",
    "clues": [
      "Stools lined the counter of the late-night street _____.",
      "Chairs were arranged on the open-air _____ overlooking the harbor."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "屋",
      "icon": "🏠",
      "name": "Roof / Shop",
      "position": "whole",
      "breakdown": "屋 (house / shop) + 台 (stand / platform)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "屋",
          "icon": "🏠",
          "name": "Roof / Shop",
          "meaning": "house / shop",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "台",
          "icon": "🏛️",
          "name": "Platform",
          "meaning": "stand / platform",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 236,
    "kanji": "旅館",
    "jp_reading": "ryokan",
    "zh_pinyin": "lǚguǎn",
    "meaning_en": "JP: traditional tatami-matted inn; ZH: standard hotel or guesthouse",
    "relation": "half_friend",
    "fun_fact": "While Chinese lvguan is an umbrella word for modern hotels, Japanese ryokan strictly implies traditional hot springs, futons, and kaiseki dining.",
    "clues": [
      "Futons were laid out while guests soaked at the _____.",
      "Travelers checked into a quiet downtown _____ for the night."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "方",
      "icon": "🧭",
      "name": "Direction / Square",
      "position": "whole",
      "breakdown": "方 (direction / method) + 飠 (provisions) + 官 (inn / hall)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "方",
          "icon": "🧭",
          "name": "Direction / Square",
          "meaning": "direction / method",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "飠",
          "icon": "🍜",
          "name": "Food / Hospitality",
          "meaning": "provisions",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "官",
          "icon": "🏛️",
          "name": "Official Hall",
          "meaning": "inn / hall",
          "jaMeaning": "traditional inn",
          "zhMeaning": "hotel / hall",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 237,
    "kanji": "料亭",
    "jp_reading": "ryōtei",
    "zh_pinyin": "liàotíng",
    "meaning_en": "JP: exclusive high-end traditional restaurant; ZH: dining pavilion",
    "relation": "half_friend",
    "fun_fact": "In Japan, ryotei are discreet, high-class establishments hosting top politicians and corporate executives, far more formal than Chinese dining pavilions.",
    "clues": [
      "Private rooms and seasonal courses define a traditional _____.",
      "A shaded _____ overlooked the lotus pond in the garden."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "米",
      "icon": "🌾",
      "name": "Grain / Rice",
      "position": "whole",
      "breakdown": "米 (grain / rice) + 亭 (tall / pavilion)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "米",
          "icon": "🌾",
          "name": "Grain / Rice",
          "meaning": "grain / rice",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "亭",
          "icon": "🏛️",
          "name": "Pavilion",
          "meaning": "tall / pavilion",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 238,
    "kanji": "供養",
    "jp_reading": "kuyō",
    "zh_pinyin": "gōngyǎng",
    "meaning_en": "JP: memorial ritual for dead spirits or objects; ZH: provide food support to parents or monks",
    "relation": "half_friend",
    "fun_fact": "In Chinese, gongyang means dutifully feeding elders or monks, whereas Japanese kuyō includes memorializing expired household needles and broken dolls.",
    "clues": [
      "Families gathered at the temple for an annual _____ service.",
      "They worked hard to _____ their aging parents comfortably."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻/人",
      "icon": "🧍",
      "name": "Person",
      "position": "whole",
      "breakdown": "亻/人 (person / human) + 飠/食 (food / meal)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "飠/食",
          "icon": "🍜",
          "name": "Food",
          "meaning": "food / meal",
          "jaMeaning": "food / meal",
          "zhMeaning": "food / flatbread",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 239,
    "kanji": "市役所",
    "jp_reading": "shiyakusho",
    "zh_pinyin": "shìyìsuǒ",
    "meaning_en": "JP: municipal city hall; ZH: city administrative station",
    "relation": "half_friend",
    "fun_fact": "Using yaku (public service duties), Japan standardized shiyakusho for municipal civic offices, while modern China uses shizhengfu.",
    "clues": [
      "Residents queued at _____ to update their registration cards.",
      "Residents queued at _____ to update their registration cards."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "巾",
      "icon": "🧣",
      "name": "Cloth",
      "position": "whole",
      "breakdown": "巾 (cloth / curtain) + 彳 (walk / step) + 斤 (axe / fresh)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "巾",
          "icon": "🧣",
          "name": "Cloth",
          "meaning": "cloth / curtain",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "彳",
          "icon": "🚶",
          "name": "Step",
          "meaning": "walk / step",
          "position": "whole"
        },
        {
          "charIndex": 2,
          "glyph": "斤",
          "icon": "🪓",
          "name": "Axe / Cut",
          "meaning": "axe / fresh",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 240,
    "kanji": "裁判所",
    "jp_reading": "saibansho",
    "zh_pinyin": "cáipànsuǒ",
    "meaning_en": "JP: court of law; ZH: tribunal / sports adjudication desk",
    "relation": "half_friend",
    "fun_fact": "In Japan, saibansho is the constitutional court of justice, whereas Chinese reserves fayuan for legal courts and caipansuo for arbitration or sports judging.",
    "clues": [
      "Both sides presented documents before the _____.",
      "Players checked the bracket posted at the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "戈",
      "icon": "⚔️",
      "name": "Halberd / Self",
      "position": "whole",
      "breakdown": "戈 (weapon / self) + 刂/刀 (blade / cut) + 斤 (axe / fresh)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "戈",
          "icon": "⚔️",
          "name": "Halberd / Self",
          "meaning": "weapon / self",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "刂/刀",
          "icon": "⚔️",
          "name": "Blade / Cut",
          "meaning": "blade / cut",
          "position": "whole"
        },
        {
          "charIndex": 2,
          "glyph": "斤",
          "icon": "🪓",
          "name": "Axe / Cut",
          "meaning": "axe / fresh",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 241,
    "kanji": "裁判",
    "jp_reading": "saiban",
    "zh_pinyin": "cáipàn",
    "meaning_en": "JP: judicial trial / legal litigation; ZH: athletic sports referee / umpire",
    "relation": "half_friend",
    "fun_fact": "In Japan, saiban is an official trial before a judge, while in China, caipan is the sports referee blowing a whistle on the pitch.",
    "clues": [
      "Public interest followed every day of the high-profile _____.",
      "The _____ raised a flag to signal an infraction on the field."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "戈",
      "icon": "⚔️",
      "name": "Halberd / Self",
      "position": "whole",
      "breakdown": "戈 (weapon / self) + 刂/刀 (blade / cut)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "戈",
          "icon": "⚔️",
          "name": "Halberd / Self",
          "meaning": "weapon / self",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "刂/刀",
          "icon": "⚔️",
          "name": "Blade / Cut",
          "meaning": "blade / cut",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 242,
    "kanji": "大統領",
    "jp_reading": "daitōryō",
    "zh_pinyin": "dàtǒnglǐng",
    "meaning_en": "JP: head of state president; ZH: historical supreme military commander",
    "relation": "half_friend",
    "fun_fact": "Early Japanese diplomats coined daitōryō for American presidents; modern Chinese adapted zongtong for heads of state, leaving datongling historical.",
    "clues": [
      "Inauguration ceremonies welcomed the newly elected _____.",
      "Records chronicled the _____ leading the frontier garrison."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "大",
      "icon": "📏",
      "name": "Big / Person",
      "position": "whole",
      "breakdown": "大 (big / person) + 糸 (thread / tie) + 頁 (head / page)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / tie",
          "position": "whole"
        },
        {
          "charIndex": 2,
          "glyph": "頁",
          "icon": "👤",
          "name": "Head / Page",
          "meaning": "head / page",
          "jaMeaning": "head / mind",
          "zhMeaning": "head / start",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 243,
    "kanji": "株",
    "jp_reading": "kabu",
    "zh_pinyin": "zhū",
    "meaning_en": "JP: corporate financial stock share / tree stump; ZH: plant stalk / tree stump",
    "relation": "half_friend",
    "fun_fact": "Originated from merchant guilds sharing stump equity in Edo markets, kabu became the Japanese word for corporate equities and stocks.",
    "clues": [
      "Analysts tracked fluctuations in tech _____ all morning.",
      "Moss grew thickly around the base of the old _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "木",
      "icon": "🌳",
      "name": "Wood / Tree",
      "position": "whole",
      "breakdown": "木 (wood / tree)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 244,
    "kanji": "株式",
    "jp_reading": "kabushiki",
    "zh_pinyin": "zhūshì",
    "meaning_en": "JP: joint-stock company equity shares; ZH: stump-type system",
    "relation": "half_friend",
    "fun_fact": "Coined in Meiji Japan to establish modern corporate shareholder law (kabushiki kaisha), while Chinese adopted the translation gupiao.",
    "clues": [
      "Early investors held _____ stakes in the growing enterprise.",
      "Early investors held _____ stakes in the growing enterprise."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "木",
      "icon": "🌳",
      "name": "Wood / Tree",
      "position": "whole",
      "breakdown": "木 (wood / tree) + 式 (dart / form)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "式",
          "icon": "📐",
          "name": "Style / Right",
          "meaning": "dart / form",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 245,
    "kanji": "借金",
    "jp_reading": "shakkin",
    "zh_pinyin": "jièjīn",
    "meaning_en": "JP: monetary debt / borrowed loan; ZH: borrowed cash funds",
    "relation": "half_friend",
    "fun_fact": "Both mean borrowing money, but Japanese shakkin serves as a heavy everyday noun for being in debt or owing financial obligations.",
    "clues": [
      "Setting aside savings each month helped clear his _____.",
      "Setting aside savings each month helped clear his _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻",
      "icon": "🧍",
      "name": "Person",
      "position": "left",
      "breakdown": "亻 (person) + 昔 (borrow / time) + 金 (metal / coin)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "昔",
          "icon": "📅",
          "name": "Past",
          "meaning": "borrow / time",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "金",
          "icon": "🪙",
          "name": "Metal / Gold",
          "meaning": "metal / coin",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 246,
    "kanji": "給与",
    "jp_reading": "kyūyo",
    "zh_pinyin": "jǐyǔ",
    "meaning_en": "JP: employee monthly salary / paycheck; ZH: bestow / grant to someone",
    "relation": "half_friend",
    "fun_fact": "In Chinese, jiyu is a formal verb for giving or granting, while Japanese labor law uses kyūyo as the legal term for employee wages.",
    "clues": [
      "Direct deposits for monthly _____ arrive on the twenty-fifth.",
      "The council voted to _____ additional aid to the clinic."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "left",
      "breakdown": "糸 (tie / supply) + 合 (provide / pay) + 一 (one / unity)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "tie / supply",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "合",
          "icon": "🤝",
          "name": "Join / Fit",
          "meaning": "provide / pay",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "一",
          "icon": "1️⃣",
          "name": "One / Horizon",
          "meaning": "one / unity",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 247,
    "kanji": "残業",
    "jp_reading": "zangyō",
    "zh_pinyin": "cányè",
    "meaning_en": "JP: working overtime at work; ZH: leftover business / residual work",
    "relation": "half_friend",
    "fun_fact": "In Japan, zangyo is the institutionalized culture of staying late at the office, while Chinese uses jiaban for overtime shifts.",
    "clues": [
      "Year-end deadlines meant several evenings of _____.",
      "Year-end deadlines meant several evenings of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "残",
      "icon": "⏳",
      "name": "Remain",
      "position": "whole",
      "breakdown": "残 (bones / remain) + 木 (wood / tree)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "残",
          "icon": "⏳",
          "name": "Remain",
          "meaning": "bones / remain",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 248,
    "kanji": "出張",
    "jp_reading": "shucchō",
    "zh_pinyin": "chūzhāng",
    "meaning_en": "JP: corporate business trip; ZH: open outward / spread out display",
    "relation": "half_friend",
    "fun_fact": "Derived from pitching military field tents forward, Japanese shucho is an everyday business trip, whereas Chinese uses chuchai.",
    "clues": [
      "He packed a carry-on bag for a two-day _____ to Osaka.",
      "He packed a carry-on bag for a two-day _____ to Osaka."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "出",
      "icon": "🚪",
      "name": "Exit / Go Out",
      "position": "whole",
      "breakdown": "出 (sprout / exit) + 弓 (bow / lineage)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "出",
          "icon": "🚪",
          "name": "Exit / Go Out",
          "meaning": "sprout / exit",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "弓",
          "icon": "🏹",
          "name": "Bow",
          "meaning": "bow / lineage",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 249,
    "kanji": "組合",
    "jp_reading": "kumiai",
    "zh_pinyin": "zǔhé",
    "meaning_en": "JP: trade union / cooperative society; ZH: combine / permutation combination",
    "relation": "half_friend",
    "fun_fact": "In Chinese, zuhe is a mathematical combination or musical group, whereas Japanese kumiai specifically denotes labor unions and agricultural co-ops.",
    "clues": [
      "Representatives from the local _____ met with management.",
      "Math students listed every possible _____ of the three digits."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "whole",
      "breakdown": "糸 (thread / tie) + 人 (bring together) + 口 (fit / match)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "thread / tie",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "人",
          "icon": "🧍",
          "name": "Cover / Join",
          "meaning": "bring together",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth / Vessel",
          "meaning": "fit / match",
          "jaMeaning": "schedule / fit",
          "zhMeaning": "contract / match",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 250,
    "kanji": "会社",
    "jp_reading": "kaisha",
    "zh_pinyin": "huìshè",
    "meaning_en": "JP: business corporation / company; ZH: historical civic association / club",
    "relation": "half_friend",
    "fun_fact": "Inverting Chinese shehui (society), Japanese scholars created kaisha to denote commercial joint-stock business corporations.",
    "clues": [
      "She joined a mid-sized engineering _____ right after graduation.",
      "Merchants organized a neighborhood _____ to fund the festival."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "人",
      "icon": "🧍",
      "name": "Person / Roof",
      "position": "top",
      "breakdown": "人 (gather / people) + 云 (meet / speak) + 礻 (sacred / community) + 土 (land / community)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "人",
          "icon": "🧍",
          "name": "Person / Roof",
          "meaning": "gather / people",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "云",
          "icon": "☁️",
          "name": "Speak / Cloud",
          "meaning": "meet / speak",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "礻",
          "icon": "⛩️",
          "name": "Altar (示)",
          "meaning": "sacred / community",
          "jaMeaning": "company / shrine",
          "zhMeaning": "society / association",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "land / community",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 251,
    "kanji": "社長",
    "jp_reading": "shachō",
    "zh_pinyin": "shèzhǎng",
    "meaning_en": "JP: company president / corporate CEO; ZH: director of an agency / society head",
    "relation": "half_friend",
    "fun_fact": "In China, shezhang directs newspaper publishing agencies or communal organizations, while in Japan, shacho is the ultimate executive boss of any firm.",
    "clues": [
      "The _____ opened the annual meeting with remarks on growth.",
      "The _____ reviewed tomorrow’s front-page layout."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "礻",
      "icon": "⛩️",
      "name": "Altar (示)",
      "position": "left",
      "breakdown": "礻 (sacred / community) + 土 (land / community) + 長 (long / leader)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "礻",
          "icon": "⛩️",
          "name": "Altar (示)",
          "meaning": "sacred / community",
          "jaMeaning": "company / shrine",
          "zhMeaning": "society / association",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "land / community",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "長",
          "icon": "📏",
          "name": "Chief / Long",
          "meaning": "long / leader",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 252,
    "kanji": "部長",
    "jp_reading": "buchō",
    "zh_pinyin": "bùzhǎng",
    "meaning_en": "JP: department division head; ZH: national government cabinet minister",
    "relation": "half_friend",
    "fun_fact": "Calling someone bucho in a Tokyo office addresses a middle department manager, while in Beijing, buzhang addresses a top government minister.",
    "clues": [
      "Our _____ approved the new hiring plan for the division.",
      "The _____ addressed reporters outside the ministry building."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "阝/邑",
      "icon": "🏘️",
      "name": "City / Mound",
      "position": "whole",
      "breakdown": "阝/邑 (town / place) + 長 (long / leader)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "阝/邑",
          "icon": "🏘️",
          "name": "City / Mound",
          "meaning": "town / place",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "長",
          "icon": "📏",
          "name": "Chief / Long",
          "meaning": "long / leader",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 253,
    "kanji": "面接",
    "jp_reading": "mensetsu",
    "zh_pinyin": "miànjiē",
    "meaning_en": "JP: job or school admissions interview; ZH: meet face-to-face / receive in person",
    "relation": "half_friend",
    "fun_fact": "While Chinese mianjie simply means meeting someone directly in person, Japanese mensetsu is the formal gauntlet of school and job interviews.",
    "clues": [
      "He reviewed common questions ahead of tomorrow’s _____.",
      "The envoy requested a private _____ with the minister."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "面",
      "icon": "👤",
      "name": "Face / Surface",
      "position": "whole",
      "breakdown": "面 (face / surface) + 扌/手 (hand / action)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "面",
          "icon": "👤",
          "name": "Face / Surface",
          "meaning": "face / surface",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "扌/手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 254,
    "kanji": "茶道",
    "jp_reading": "sadō",
    "zh_pinyin": "chádào",
    "meaning_en": "tea ceremony / way of tea",
    "relation": "true_friend",
    "fun_fact": "The philosophical pursuit of spiritual harmony through tea preparation, celebrated across centuries of East Asian cultural aesthetics.",
    "clues": [
      "A bamboo whisk and ceramic bowl sat ready for _____.",
      "A bamboo whisk and ceramic bowl sat ready for _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "艹",
      "icon": "🌿",
      "name": "Plant / Leaf",
      "position": "top",
      "breakdown": "艹 (leaf / herb) + 余 (tea / reckless) + 辶 (road / travel) + 首 (way / art)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Leaf",
          "meaning": "leaf / herb",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "余",
          "icon": "🍵",
          "name": "Tea Plant",
          "meaning": "tea / reckless",
          "jaMeaning": "tea / absurd",
          "zhMeaning": "tea / brew",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "road / travel",
          "position": "wrap-bl"
        },
        {
          "charIndex": 1,
          "glyph": "首",
          "icon": "🧭",
          "name": "Head / Lead",
          "meaning": "way / art",
          "jaMeaning": "tool / martial art",
          "zhMeaning": "prop / way",
          "position": "inner-tr"
        }
      ]
    }
  },
  {
    "id": 255,
    "kanji": "華道",
    "jp_reading": "kadō",
    "zh_pinyin": "huádào",
    "meaning_en": "traditional flower arrangement / ikebana",
    "relation": "true_friend",
    "fun_fact": "Literally the way of flowers, both languages recognize it as an elevated discipline of balance, form, and natural appreciation.",
    "clues": [
      "Minimalist branches and blossoms were balanced carefully in _____.",
      "Minimalist branches and blossoms were balanced carefully in _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "艹",
      "icon": "🌿",
      "name": "Plant / Grass",
      "position": "whole",
      "breakdown": "艹 (plant / herb) + 辶 (road / travel) + 首 (way / art)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Grass",
          "meaning": "plant / herb",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "road / travel",
          "position": "wrap-bl"
        },
        {
          "charIndex": 1,
          "glyph": "首",
          "icon": "🧭",
          "name": "Head / Lead",
          "meaning": "way / art",
          "jaMeaning": "tool / martial art",
          "zhMeaning": "prop / way",
          "position": "inner-tr"
        }
      ]
    }
  },
  {
    "id": 256,
    "kanji": "柔道",
    "jp_reading": "jūdō",
    "zh_pinyin": "róudào",
    "meaning_en": "judo martial art",
    "relation": "true_friend",
    "fun_fact": "Founded by Kano Jigoro based on the principle of softness overcoming hard force (ju yoku go o seisu), shared worldwide.",
    "clues": [
      "A clean hip throw earned the winning point in _____.",
      "A clean hip throw earned the winning point in _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "柔",
      "icon": "🤸",
      "name": "Soft / Gentle",
      "position": "whole",
      "breakdown": "柔 (spear / tree) + 辶 (road / travel) + 首 (way / art)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "柔",
          "icon": "🤸",
          "name": "Soft / Gentle",
          "meaning": "spear / tree",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "road / travel",
          "position": "wrap-bl"
        },
        {
          "charIndex": 1,
          "glyph": "首",
          "icon": "🧭",
          "name": "Head / Lead",
          "meaning": "way / art",
          "jaMeaning": "tool / martial art",
          "zhMeaning": "prop / way",
          "position": "inner-tr"
        }
      ]
    }
  },
  {
    "id": 257,
    "kanji": "剣道",
    "jp_reading": "kendō",
    "zh_pinyin": "jiàndào",
    "meaning_en": "kendo / way of the sword",
    "relation": "true_friend",
    "fun_fact": "The classical martial path of swordsmanship, codified with bamboo shinai swords and protective bōgu armor.",
    "clues": [
      "The sharp clack of bamboo echoed across the _____ hall.",
      "The sharp clack of bamboo echoed across the _____ hall."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "僉",
      "icon": "⚔️",
      "name": "Blade / Assemble",
      "position": "left",
      "breakdown": "僉 (sword blade) + 刂 (blade / cut) + 辶 (road / travel) + 首 (way / art)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "僉",
          "icon": "⚔️",
          "name": "Blade / Assemble",
          "meaning": "sword blade",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "刂",
          "icon": "🗡️",
          "name": "Knife / Cut",
          "meaning": "blade / cut",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "road / travel",
          "position": "wrap-bl"
        },
        {
          "charIndex": 1,
          "glyph": "首",
          "icon": "🧭",
          "name": "Head / Lead",
          "meaning": "way / art",
          "jaMeaning": "tool / martial art",
          "zhMeaning": "prop / way",
          "position": "inner-tr"
        }
      ]
    }
  },
  {
    "id": 258,
    "kanji": "歌舞伎",
    "jp_reading": "kabuki",
    "zh_pinyin": "gēwǔjì",
    "meaning_en": "kabuki theatrical drama",
    "relation": "true_friend",
    "fun_fact": "Originally meaning out-of-the-ordinary (kabuku), it was assigned elegant kanji for singing (ka), dancing (bu), and acting skill (ki).",
    "clues": [
      "Elaborate wigs and stylized poses are hallmarks of _____.",
      "Elaborate wigs and stylized poses are hallmarks of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "哥",
      "icon": "🗣️",
      "name": "Chant",
      "position": "left",
      "breakdown": "哥 (chant / melody) + 欠 (breath / sing) + 舞 (dance / feet) + 亻/人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "哥",
          "icon": "🗣️",
          "name": "Chant",
          "meaning": "chant / melody",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "欠",
          "icon": "🌬️",
          "name": "Breath",
          "meaning": "breath / sing",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "舞",
          "icon": "💃",
          "name": "Dance",
          "meaning": "dance / feet",
          "position": "whole"
        },
        {
          "charIndex": 2,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 259,
    "kanji": "幕府",
    "jp_reading": "bakufu",
    "zh_pinyin": "mùfǔ",
    "meaning_en": "shogunate / tent government",
    "relation": "true_friend",
    "fun_fact": "Originally the field headquarters of Chinese commanding generals in battle, it became the established title of Japan's warrior governments.",
    "clues": [
      "Edo served as the administrative capital under the _____.",
      "Edo served as the administrative capital under the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "巾",
      "icon": "🧣",
      "name": "Cloth",
      "position": "whole",
      "breakdown": "巾 (cloth / curtain) + 广 (shelter / hall)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "巾",
          "icon": "🧣",
          "name": "Cloth",
          "meaning": "cloth / curtain",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "广",
          "icon": "🏛️",
          "name": "Building",
          "meaning": "shelter / hall",
          "jaMeaning": "floor / hall",
          "zhMeaning": "bed / hall",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 260,
    "kanji": "金魚",
    "jp_reading": "kingyo",
    "zh_pinyin": "jīnyú",
    "meaning_en": "goldfish",
    "relation": "true_friend",
    "fun_fact": "Bred from wild carp in Song Dynasty China and transported to Japan in 1502, sparking centuries of summer festival scooping games.",
    "clues": [
      "Orange fins darted beneath the water in the _____ tank.",
      "Orange fins darted beneath the water in the _____ tank."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "金",
      "icon": "🪙",
      "name": "Metal / Gold",
      "position": "whole",
      "breakdown": "金 (metal / coin) + 魚 (fish / aquatic)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "金",
          "icon": "🪙",
          "name": "Metal / Gold",
          "meaning": "metal / coin",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "魚",
          "icon": "🐟",
          "name": "Fish",
          "meaning": "fish / aquatic",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 261,
    "kanji": "鯉",
    "jp_reading": "koi",
    "zh_pinyin": "lǐ",
    "meaning_en": "carp fish",
    "relation": "true_friend",
    "fun_fact": "A symbol of perseverance across East Asia, celebrated for swimming up waterfalls to transform into mighty dragons.",
    "clues": [
      "Ripples spread as large _____ surfaced near the bridge.",
      "Ripples spread as large _____ surfaced near the bridge."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "魚",
      "icon": "🐟",
      "name": "Fish",
      "position": "whole",
      "breakdown": "魚 (fish / aquatic)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "魚",
          "icon": "🐟",
          "name": "Fish",
          "meaning": "fish / aquatic",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 262,
    "kanji": "桜",
    "jp_reading": "sakura",
    "zh_pinyin": "yīng",
    "meaning_en": "cherry blossom / cherry tree",
    "relation": "true_friend",
    "fun_fact": "The national floral emblem of spring in Japan, appreciated throughout East Asian classical literature for transient beauty.",
    "clues": [
      "Pale pink petals drifted across the path beneath the _____.",
      "Pale pink petals drifted across the path beneath the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "木",
      "icon": "🌳",
      "name": "Wood / Tree",
      "position": "whole",
      "breakdown": "木 (wood / tree)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 263,
    "kanji": "盆栽",
    "jp_reading": "bonsai",
    "zh_pinyin": "pénzāi",
    "meaning_en": "bonsai / potted dwarf tree",
    "relation": "true_friend",
    "fun_fact": "Originating from Chinese penjing tray plantings over a thousand years ago, it was perfected in Japan into the global art of miniature trees.",
    "clues": [
      "Tiny shears are used to trim the needles of a _____ tree.",
      "Tiny shears are used to trim the needles of a _____ tree."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "皿",
      "icon": "🥣",
      "name": "Dish / Vessel",
      "position": "whole",
      "breakdown": "皿 (bowl / dish) + 戈 (weapon / self)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "皿",
          "icon": "🥣",
          "name": "Dish / Vessel",
          "meaning": "bowl / dish",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "戈",
          "icon": "⚔️",
          "name": "Halberd / Self",
          "meaning": "weapon / self",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 264,
    "kanji": "庭園",
    "jp_reading": "teien",
    "zh_pinyin": "tíngyuán",
    "meaning_en": "landscaped garden / park",
    "relation": "true_friend",
    "fun_fact": "Shared universally across both cultures to describe sophisticated landscaped courtyards integrating rocks, water, and flora.",
    "clues": [
      "Stone lanterns and raked gravel framed the quiet _____.",
      "Stone lanterns and raked gravel framed the quiet _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "广",
      "icon": "🏛️",
      "name": "Shelter / Roof",
      "position": "wrap-tl",
      "breakdown": "广 (courtyard wall) + 廷 (yard / garden) + 囗 (walled garden) + 袁 (trees / park)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "广",
          "icon": "🏛️",
          "name": "Shelter / Roof",
          "meaning": "courtyard wall",
          "position": "wrap-tl"
        },
        {
          "charIndex": 0,
          "glyph": "廷",
          "icon": "🏡",
          "name": "Court / Grounds",
          "meaning": "yard / garden",
          "position": "inner-br"
        },
        {
          "charIndex": 1,
          "glyph": "囗",
          "icon": "⬜",
          "name": "Enclosure",
          "meaning": "walled garden",
          "position": "box"
        },
        {
          "charIndex": 1,
          "glyph": "袁",
          "icon": "🌳",
          "name": "Orchard / Park",
          "meaning": "trees / park",
          "position": "center"
        }
      ]
    }
  },
  {
    "id": 265,
    "kanji": "温泉",
    "jp_reading": "onsen",
    "zh_pinyin": "wēnquán",
    "meaning_en": "natural geothermal hot spring",
    "relation": "true_friend",
    "fun_fact": "Literally warm spring; celebrated across East Asia's volcanic geology as therapeutic destinations for health and relaxation.",
    "clues": [
      "Mineral-rich waters draw winter visitors to mountain _____.",
      "Mineral-rich waters draw winter visitors to mountain _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 氵/水 (water / liquid)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 266,
    "kanji": "団扇",
    "jp_reading": "uchiwa",
    "zh_pinyin": "tuánshàn",
    "meaning_en": "non-folding round paper fan",
    "relation": "true_friend",
    "fun_fact": "Ancient round hand-fans symbolizing completeness and unity, carried during summer evening festivals in both nations.",
    "clues": [
      "A flat round _____ kept the breeze moving on a humid evening.",
      "A flat round _____ kept the breeze moving on a humid evening."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "囗",
      "icon": "⬜",
      "name": "Enclosure",
      "position": "box",
      "breakdown": "囗 (circle / group) + 寸 (cluster / team) + 扇 (door / feathers)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "囗",
          "icon": "⬜",
          "name": "Enclosure",
          "meaning": "circle / group",
          "position": "box"
        },
        {
          "charIndex": 0,
          "glyph": "寸",
          "icon": "🎯",
          "name": "Unit / Hand",
          "meaning": "cluster / team",
          "position": "center"
        },
        {
          "charIndex": 1,
          "glyph": "扇",
          "icon": "🪭",
          "name": "Fan",
          "meaning": "door / feathers",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 267,
    "kanji": "扇子",
    "jp_reading": "sensu",
    "zh_pinyin": "shànzi",
    "meaning_en": "folding paper fan",
    "relation": "true_friend",
    "fun_fact": "Invented in Japan during the Heian period as folding slats, it was subsequently gifted to the Chinese imperial court and adopted broadly.",
    "clues": [
      "He tucked a slim folding _____ into his sleeve.",
      "He tucked a slim folding _____ into his sleeve."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "扇",
      "icon": "🪭",
      "name": "Fan",
      "position": "whole",
      "breakdown": "扇 (door / feathers) + 子 (child / offspring)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "扇",
          "icon": "🪭",
          "name": "Fan",
          "meaning": "door / feathers",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 268,
    "kanji": "折紙",
    "jp_reading": "origami",
    "zh_pinyin": "zhézhǐ",
    "meaning_en": "origami / paper folding craft",
    "relation": "true_friend",
    "fun_fact": "Combining folding (ori/zhe) and paper (kami/zhi), this delicate art form bridges childhood games and high-tech aerospace folding design.",
    "clues": [
      "Crisp creases turned a single square sheet into an _____ crane.",
      "Crisp creases turned a single square sheet into an _____ crane."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "扌/手",
      "icon": "✋",
      "name": "Hand",
      "position": "whole",
      "breakdown": "扌/手 (hand / action) + 糸 (fiber / silk) + 氏 (paper)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "扌/手",
          "icon": "✋",
          "name": "Hand",
          "meaning": "hand / action",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread / Fiber",
          "meaning": "fiber / silk",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "氏",
          "icon": "📜",
          "name": "Flat / Sheet",
          "meaning": "paper",
          "jaMeaning": "paper / letter",
          "zhMeaning": "paper / sheet",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 269,
    "kanji": "漆器",
    "jp_reading": "shikki",
    "zh_pinyin": "qīqì",
    "meaning_en": "lacquerware vessel",
    "relation": "true_friend",
    "fun_fact": "The revered East Asian craft of coating wooden bowls with purified Toxicodendron vernicifluum tree resin for water-resistant sheen.",
    "clues": [
      "Polished red-and-black _____ bowls gleamed on the tray.",
      "Polished red-and-black _____ bowls gleamed on the tray."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 口 (mouth / voice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 270,
    "kanji": "陶器",
    "jp_reading": "tōki",
    "zh_pinyin": "táoqì",
    "meaning_en": "earthenware pottery / ceramics",
    "relation": "true_friend",
    "fun_fact": "Low to medium-fire clay ware fired in kilns, representing millennia of continuous shared ceramic culture.",
    "clues": [
      "Glazed _____ mugs cooled beside the brick kiln.",
      "Glazed _____ mugs cooled beside the brick kiln."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "阝/邑",
      "icon": "🏘️",
      "name": "City / Mound",
      "position": "whole",
      "breakdown": "阝/邑 (town / place) + 口 (mouth / voice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "阝/邑",
          "icon": "🏘️",
          "name": "City / Mound",
          "meaning": "town / place",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 271,
    "kanji": "磁器",
    "jp_reading": "jiki",
    "zh_pinyin": "cíqì",
    "meaning_en": "fine porcelain",
    "relation": "true_friend",
    "fun_fact": "High-fired vitrified translucent ceramic ware made with kaolin clay, prized along global trade routes as china.",
    "clues": [
      "Light shone faintly through the thin walls of the _____ cup.",
      "Light shone faintly through the thin walls of the _____ cup."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "石",
      "icon": "🪨",
      "name": "Stone",
      "position": "whole",
      "breakdown": "石 (stone / mineral) + 口 (mouth / voice)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "石",
          "icon": "🪨",
          "name": "Stone",
          "meaning": "stone / mineral",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / voice",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 272,
    "kanji": "蚊帳",
    "jp_reading": "kaya",
    "zh_pinyin": "wénzhàng",
    "meaning_en": "mosquito bed net",
    "relation": "true_friend",
    "fun_fact": "Literally mosquito curtain; hung over family sleeping beds in hot summer nights throughout ancient East Asian villages.",
    "clues": [
      "A sheer _____ hung suspended from the four corners above the bed.",
      "A sheer _____ hung suspended from the four corners above the bed."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "虫",
      "icon": "🐛",
      "name": "Insect",
      "position": "whole",
      "breakdown": "虫 (insect / creature) + 巾 (cloth / curtain)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "虫",
          "icon": "🐛",
          "name": "Insect",
          "meaning": "insect / creature",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "巾",
          "icon": "🧣",
          "name": "Cloth",
          "meaning": "cloth / curtain",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 273,
    "kanji": "団子",
    "jp_reading": "dango",
    "zh_pinyin": "tuánzǐ",
    "meaning_en": "round dough dumpling / sweet rice ball",
    "relation": "true_friend",
    "fun_fact": "A shared character compound describing small round spherical dumplings, immortalized in the Japanese proverb hana yori dango.",
    "clues": [
      "Three chewy _____ on a bamboo skewer were brushed with sweet glaze.",
      "Three chewy _____ on a bamboo skewer were brushed with sweet glaze."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "囗",
      "icon": "⬜",
      "name": "Enclosure",
      "position": "box",
      "breakdown": "囗 (circle / group) + 寸 (cluster / team) + 子 (child / offspring)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "囗",
          "icon": "⬜",
          "name": "Enclosure",
          "meaning": "circle / group",
          "position": "box"
        },
        {
          "charIndex": 0,
          "glyph": "寸",
          "icon": "🎯",
          "name": "Unit / Hand",
          "meaning": "cluster / team",
          "position": "center"
        },
        {
          "charIndex": 1,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 274,
    "kanji": "寿司",
    "jp_reading": "sushi",
    "zh_pinyin": "shòusī",
    "meaning_en": "sushi vinegar-seasoned rice dish",
    "relation": "true_friend",
    "fun_fact": "Written with auspicious characters wishing long life (su-shi), this world-famous dish traces back to Southeast Asian fermented fish narezushi.",
    "clues": [
      "Vinegared rice and fresh seafood were pressed neatly into _____.",
      "Vinegared rice and fresh seafood were pressed neatly into _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "士",
      "icon": "🎍",
      "name": "Elder / Long",
      "position": "top",
      "breakdown": "士 (longevity) + 寸 (long life) + 𠃌 (direct) + 口 (administer)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "士",
          "icon": "🎍",
          "name": "Elder / Long",
          "meaning": "longevity",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "寸",
          "icon": "⏳",
          "name": "Measure / Age",
          "meaning": "long life",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "𠃌",
          "icon": "📜",
          "name": "Enclose / Rule",
          "meaning": "direct",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "🗣️",
          "name": "Command",
          "meaning": "administer",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 275,
    "kanji": "納豆",
    "jp_reading": "nattō",
    "zh_pinyin": "nàdòu",
    "meaning_en": "fermented sticky soybeans",
    "relation": "true_friend",
    "fun_fact": "Literally temple kitchen beans, recognized across both cultures for its pungent probiotic stringiness and exceptional nutrient density.",
    "clues": [
      "Thin threads stretched as she stirred the _____ with chopsticks.",
      "Thin threads stretched as she stirred the _____ with chopsticks."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "糸",
      "icon": "🧵",
      "name": "Thread",
      "position": "left",
      "breakdown": "糸 (bind / store) + 内 (offer / keep inside) + 豆 (bean / vessel)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "糸",
          "icon": "🧵",
          "name": "Thread",
          "meaning": "bind / store",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "内",
          "icon": "📥",
          "name": "Inside",
          "meaning": "offer / keep inside",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "豆",
          "icon": "🫘",
          "name": "Bean",
          "meaning": "bean / vessel",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 276,
    "kanji": "豆腐",
    "jp_reading": "tōfu",
    "zh_pinyin": "dòufu",
    "meaning_en": "tofu / soybean curd",
    "relation": "true_friend",
    "fun_fact": "Invented during the Han Dynasty in China and introduced to Japan during the Nara period, it remains an indispensable East Asian staple.",
    "clues": [
      "Cubed _____ simmered gently alongside greens in the clay pot.",
      "Cubed _____ simmered gently alongside greens in the clay pot."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "豆",
      "icon": "🫘",
      "name": "Bean",
      "position": "whole",
      "breakdown": "豆 (bean / vessel) + 广 (house / ferment) + 府 (fermented / curd)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "豆",
          "icon": "🫘",
          "name": "Bean",
          "meaning": "bean / vessel",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "广",
          "icon": "🏛️",
          "name": "Shelter",
          "meaning": "house / ferment",
          "position": "wrap-tl"
        },
        {
          "charIndex": 1,
          "glyph": "府",
          "icon": "🫘",
          "name": "Store / Curd",
          "meaning": "fermented / curd",
          "position": "inner-br"
        }
      ]
    }
  },
  {
    "id": 277,
    "kanji": "蕎麦",
    "jp_reading": "soba",
    "zh_pinyin": "qiáomài",
    "meaning_en": "buckwheat / soba noodles",
    "relation": "true_friend",
    "fun_fact": "Both writing systems use these characters for Fagopyrum esculentum, famous in Tokyo as slender noodles slurped for longevity.",
    "clues": [
      "A bamboo mat held chilled _____ served with dipping sauce.",
      "A bamboo mat held chilled _____ served with dipping sauce."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "艹",
      "icon": "🌿",
      "name": "Plant / Grass",
      "position": "top",
      "breakdown": "艹 (plant / grain) + 喬 (buckwheat) + 麦 (grain / wheat)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Grass",
          "meaning": "plant / grain",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "喬",
          "icon": "🌾",
          "name": "Tall / Buckwheat",
          "meaning": "buckwheat",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "麦",
          "icon": "🌾",
          "name": "Wheat / Barley",
          "meaning": "grain / wheat",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 278,
    "kanji": "烏冬",
    "jp_reading": "udon",
    "zh_pinyin": "wūdōng",
    "meaning_en": "udon wheat noodles",
    "relation": "true_friend",
    "fun_fact": "Thick wheat flour noodles eaten in hot savory broth, whose kanji spelling is shared across Chinese and Japanese menus.",
    "clues": [
      "Thick chewy _____ rested in a steaming bowl of dashi broth.",
      "Thick chewy _____ rested in a steaming bowl of dashi broth."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "鳥",
      "icon": "🐦",
      "name": "Bird",
      "position": "whole",
      "breakdown": "鳥 (bird / avian) + 冬 (winter / chill)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "鳥",
          "icon": "🐦",
          "name": "Bird",
          "meaning": "bird / avian",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "冬",
          "icon": "❄️",
          "name": "Winter",
          "meaning": "winter / chill",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 279,
    "kanji": "抹茶",
    "jp_reading": "matcha",
    "zh_pinyin": "mòchá",
    "meaning_en": "finely ground green tea powder",
    "relation": "true_friend",
    "fun_fact": "The Song Dynasty method of grinding steamed green tea leaves on stone mills, famously preserved through the Japanese tea ceremony.",
    "clues": [
      "A frothy green layer formed as she whisked the _____.",
      "A frothy green layer formed as she whisked the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "扌",
      "icon": "✋",
      "name": "Hand",
      "position": "left",
      "breakdown": "扌 (rub / whisk) + 末 (powder / matcha) + 艹 (leaf / herb) + 余 (tea / reckless)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "扌",
          "icon": "✋",
          "name": "Hand",
          "meaning": "rub / whisk",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "末",
          "icon": "🍵",
          "name": "Fine Powder",
          "meaning": "powder / matcha",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Leaf",
          "meaning": "leaf / herb",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "余",
          "icon": "🍵",
          "name": "Tea Plant",
          "meaning": "tea / reckless",
          "jaMeaning": "tea / absurd",
          "zhMeaning": "tea / brew",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 280,
    "kanji": "玉露",
    "jp_reading": "gyokuro",
    "zh_pinyin": "yùlù",
    "meaning_en": "gyokuro shaded green tea / jade dew",
    "relation": "true_friend",
    "fun_fact": "Literally jade dew; celebrated as the highest grade of shaded green tea in Japan, echoing classical poetic Chinese terminology.",
    "clues": [
      "Low-temperature water brought out the sweet umami of _____.",
      "Low-temperature water brought out the sweet umami of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "王",
      "icon": "👑",
      "name": "Jade / King",
      "position": "whole",
      "breakdown": "王 (jade / royal) + 雨 (moisture / mist) + 路 (dew / open air)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "王",
          "icon": "👑",
          "name": "Jade / King",
          "meaning": "jade / royal",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "雨",
          "icon": "🌧️",
          "name": "Rain / Weather",
          "meaning": "moisture / mist",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "路",
          "icon": "💧",
          "name": "Path / Drops",
          "meaning": "dew / open air",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 281,
    "kanji": "清酒",
    "jp_reading": "seishu",
    "zh_pinyin": "qīngjiǔ",
    "meaning_en": "clear refined sake wine",
    "relation": "true_friend",
    "fun_fact": "Contrasted with cloudy nigorizake, this classical compound designates clarified, filtered rice wine brewed to perfection.",
    "clues": [
      "Chilled _____ was poured from a porcelain flask into small cups.",
      "Chilled _____ was poured from a porcelain flask into small cups."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵",
      "icon": "💧",
      "name": "Water",
      "position": "left",
      "breakdown": "氵 (water / liquid) + 青 (clear / refined) + 氵/水 (water / liquid)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "青",
          "icon": "✨",
          "name": "Pure / Clear",
          "meaning": "clear / refined",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 282,
    "kanji": "焼酎",
    "jp_reading": "shōchū",
    "zh_pinyin": "shāozhǒu",
    "meaning_en": "distilled spirit liquor",
    "relation": "true_friend",
    "fun_fact": "Combining burning distillation (shō/shāo) with liquor (chū/zhǒu), representing clear, potent distilled spirits.",
    "clues": [
      "A single ice sphere clinked inside the glass of _____.",
      "A single ice sphere clinked inside the glass of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "火",
      "icon": "🔥",
      "name": "Fire",
      "position": "left",
      "breakdown": "火 (fire / heat) + 尭 (roast / distill) + 酉 (alcohol / brew) + 寸 (distilled liquor)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "火",
          "icon": "🔥",
          "name": "Fire",
          "meaning": "fire / heat",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "尭",
          "icon": "♨️",
          "name": "High Heat",
          "meaning": "roast / distill",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "酉",
          "icon": "🍶",
          "name": "Ferment / Wine",
          "meaning": "alcohol / brew",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "寸",
          "icon": "🥃",
          "name": "Measure",
          "meaning": "distilled liquor",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 283,
    "kanji": "露天",
    "jp_reading": "roten",
    "zh_pinyin": "lùtiān",
    "meaning_en": "open-air / outdoor",
    "relation": "true_friend",
    "fun_fact": "Literally dew heaven; used identically for outdoor markets (roten) and open-air hot spring baths (rotenburo).",
    "clues": [
      "Snowflakes melted before touching the warm _____ water.",
      "Snowflakes melted before touching the warm _____ water."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "雨",
      "icon": "🌧️",
      "name": "Rain / Weather",
      "position": "top",
      "breakdown": "雨 (moisture / mist) + 路 (dew / open air) + 大 (big / person)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "雨",
          "icon": "🌧️",
          "name": "Rain / Weather",
          "meaning": "moisture / mist",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "路",
          "icon": "💧",
          "name": "Path / Drops",
          "meaning": "dew / open air",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "大",
          "icon": "📏",
          "name": "Big / Person",
          "meaning": "big / person",
          "jaMeaning": "big / safe",
          "zhMeaning": "big / man",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 284,
    "kanji": "神社",
    "jp_reading": "jinja",
    "zh_pinyin": "shénshè",
    "meaning_en": "sacred shrine",
    "relation": "true_friend",
    "fun_fact": "Combining kami/spirit (shin/shén) with communal gathering place (sha/shè), designating sacred grounds in both languages.",
    "clues": [
      "Lanterns lined the stone steps leading up to the _____.",
      "Lanterns lined the stone steps leading up to the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "礻",
      "icon": "⛩️",
      "name": "Altar (示)",
      "position": "left",
      "breakdown": "礻 (sacred / spirit) + 申 (deity / divine) + 礻 (sacred / community) + 土 (land / community)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "礻",
          "icon": "⛩️",
          "name": "Altar (示)",
          "meaning": "sacred / spirit",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "申",
          "icon": "⚡",
          "name": "Extend / Spirit",
          "meaning": "deity / divine",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "礻",
          "icon": "⛩️",
          "name": "Altar (示)",
          "meaning": "sacred / community",
          "jaMeaning": "company / shrine",
          "zhMeaning": "society / association",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "land / community",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 285,
    "kanji": "寺院",
    "jp_reading": "jiin",
    "zh_pinyin": "sìyuàn",
    "meaning_en": "Buddhist temple monastery",
    "relation": "true_friend",
    "fun_fact": "A formal ecclesiastical compound combining temple (ji/sì) and institutional precinct (in/yuàn), identical across both realms.",
    "clues": [
      "Incense drifted across the courtyard of the ancient _____.",
      "Incense drifted across the courtyard of the ancient _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "土",
      "icon": "🌍",
      "name": "Earth / Ground",
      "position": "top",
      "breakdown": "土 (courtyard) + 寸 (temple / hall) + 阝 (walled compound) + 完 (hall / temple)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth / Ground",
          "meaning": "courtyard",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "寸",
          "icon": "🛕",
          "name": "Hand / Order",
          "meaning": "temple / hall",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "阝",
          "icon": "🏘️",
          "name": "Mound / Wall",
          "meaning": "walled compound",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "完",
          "icon": "🏛️",
          "name": "Complete / Hall",
          "meaning": "hall / temple",
          "jaMeaning": "Buddhist temple / hospital",
          "zhMeaning": "courtyard / institution",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 286,
    "kanji": "僧侶",
    "jp_reading": "sōryo",
    "zh_pinyin": "sēnglǚ",
    "meaning_en": "Buddhist clergy / monk",
    "relation": "true_friend",
    "fun_fact": "Combining sangha monk (sō) with collective companions (ryo), used with identical religious solemnity in both societies.",
    "clues": [
      "A line of robed _____ walked quietly through the morning mist.",
      "A line of robed _____ walked quietly through the morning mist."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻/人",
      "icon": "🧍",
      "name": "Person",
      "position": "whole",
      "breakdown": "亻/人 (person / human) + 亻/人 (person / human)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "亻/人",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person / human",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 287,
    "kanji": "菩薩",
    "jp_reading": "bosatsu",
    "zh_pinyin": "púsà",
    "meaning_en": "Bodhisattva",
    "relation": "true_friend",
    "fun_fact": "Sanskrit Bodhisattva transliterated into shared characters, representing compassionate beings striving for universal salvation.",
    "clues": [
      "Carved stone figures of a compassionate _____ lined the trail.",
      "Carved stone figures of a compassionate _____ lined the trail."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "艹",
      "icon": "🌿",
      "name": "Plant / Grass",
      "position": "whole",
      "breakdown": "艹 (plant / herb) + 艹 (plant / herb)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Grass",
          "meaning": "plant / herb",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "艹",
          "icon": "🌿",
          "name": "Plant / Grass",
          "meaning": "plant / herb",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 288,
    "kanji": "観音",
    "jp_reading": "kannon",
    "zh_pinyin": "guānyīn",
    "meaning_en": "Guanyin / Goddess of Mercy",
    "relation": "true_friend",
    "fun_fact": "Abbreviated from Guanshiyin (Perceiver of the World's Cries), worshipped universally as the embodiment of infinite mercy.",
    "clues": [
      "Devotees lit incense before the altar of _____.",
      "Devotees lit incense before the altar of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "雚",
      "icon": "🦉",
      "name": "Heron / Gaze",
      "position": "left",
      "breakdown": "雚 (watch / look) + 見 (observe / view) + 立 (rise / utter) + 日 (sound / tone)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "雚",
          "icon": "🦉",
          "name": "Heron / Gaze",
          "meaning": "watch / look",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "見",
          "icon": "👁️",
          "name": "See",
          "meaning": "observe / view",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "立",
          "icon": "🗣️",
          "name": "Stand / Voice",
          "meaning": "rise / utter",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "日",
          "icon": "🎵",
          "name": "Mouth / Tone",
          "meaning": "sound / tone",
          "position": "bottom"
        }
      ]
    }
  },
  {
    "id": 289,
    "kanji": "閻魔",
    "jp_reading": "enma",
    "zh_pinyin": "yánmó",
    "meaning_en": "King Yama / ruler of the underworld",
    "relation": "true_friend",
    "fun_fact": "Sanskrit Yama phonetically rendered into characters, ruling the Buddhist afterlife courts with an unforgiving mirror.",
    "clues": [
      "Old murals depicted _____ weighing deeds on a bronze scale.",
      "Old murals depicted _____ weighing deeds on a bronze scale."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "門",
      "icon": "🚪",
      "name": "Gate / Door",
      "position": "whole",
      "breakdown": "門 (gate / door) + 鬼 (spirit / demon)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "門",
          "icon": "🚪",
          "name": "Gate / Door",
          "meaning": "gate / door",
          "jaMeaning": "gate / entrance",
          "zhMeaning": "gate / pass",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "鬼",
          "icon": "👹",
          "name": "Spirit / Demon",
          "meaning": "spirit / demon",
          "jaMeaning": "demon / hindrance",
          "zhMeaning": "demon / spirit",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 290,
    "kanji": "極楽",
    "jp_reading": "gokuraku",
    "zh_pinyin": "jílè",
    "meaning_en": "Western Pure Land / paradise / supreme joy",
    "relation": "true_friend",
    "fun_fact": "Translating Sanskrit Sukhavati as utmost bliss, this realm of Amitabha Buddha provides salvation in East Asian Pure Land Buddhism.",
    "clues": [
      "Scrolls illustrated _____ with lotus ponds and golden pavilions.",
      "Scrolls illustrated _____ with lotus ponds and golden pavilions."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "木",
      "icon": "🌳",
      "name": "Wood / Tree",
      "position": "whole",
      "breakdown": "木 (wood / tree) + 木 (wood / tree)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "木",
          "icon": "🌳",
          "name": "Wood / Tree",
          "meaning": "wood / tree",
          "jaMeaning": "tree / stock share",
          "zhMeaning": "tree / stump",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 291,
    "kanji": "地獄",
    "jp_reading": "jigoku",
    "zh_pinyin": "dìyù",
    "meaning_en": "hell / subterranean underworld",
    "relation": "true_friend",
    "fun_fact": "Literally earth prison; translating Sanskrit Naraka as the fiery punitive underworld realm of karmic retribution.",
    "clues": [
      "Cautionary tales warned wrongdoers of the trials of _____.",
      "Cautionary tales warned wrongdoers of the trials of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "土",
      "icon": "🌍",
      "name": "Earth",
      "position": "left",
      "breakdown": "土 (soil / ground) + 也 (land / earth) + 獄 (dog / speech)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "soil / ground",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "也",
          "icon": "🗺️",
          "name": "Extend",
          "meaning": "land / earth",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "獄",
          "icon": "⛓️",
          "name": "Prison / Hell",
          "meaning": "dog / speech",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 292,
    "kanji": "輪廻",
    "jp_reading": "rinne",
    "zh_pinyin": "lúnhuí",
    "meaning_en": "samsara / cycle of reincarnation",
    "relation": "true_friend",
    "fun_fact": "Literally turning wheel; depicting the eternal cyclic transmigration of souls across the six realms of existence.",
    "clues": [
      "The wheel motif symbolizes the continuous turning of _____.",
      "The wheel motif symbolizes the continuous turning of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "車",
      "icon": "🚗",
      "name": "Vehicle",
      "position": "whole",
      "breakdown": "車 (vehicle / wheel) + 廻 (stride / turn)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "車",
          "icon": "🚗",
          "name": "Vehicle",
          "meaning": "vehicle / wheel",
          "jaMeaning": "train / vehicle",
          "zhMeaning": "car / vehicle",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "廻",
          "icon": "🔄",
          "name": "Revolve / Turn",
          "meaning": "stride / turn",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 293,
    "kanji": "涅槃",
    "jp_reading": "nehan",
    "zh_pinyin": "nièpán",
    "meaning_en": "nirvana / spiritual liberation",
    "relation": "true_friend",
    "fun_fact": "The classical phonetic transcription of Sanskrit Nirvana, signifying the ultimate quenching of all worldly suffering and illusion.",
    "clues": [
      "Years of quiet practice sought the stillness of _____.",
      "Years of quiet practice sought the stillness of _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "氵/水",
      "icon": "💧",
      "name": "Water",
      "position": "whole",
      "breakdown": "氵/水 (water / liquid) + 槃 (wood / dish)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "氵/水",
          "icon": "💧",
          "name": "Water",
          "meaning": "water / liquid",
          "jaMeaning": "water / steam",
          "zhMeaning": "water / liquid",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "槃",
          "icon": "🏺",
          "name": "Tray / Nirvana",
          "meaning": "wood / dish",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 294,
    "kanji": "墓地",
    "jp_reading": "bochi",
    "zh_pinyin": "mùdì",
    "meaning_en": "cemetery / graveyard grounds",
    "relation": "true_friend",
    "fun_fact": "Used identically to designate memorial grave plots where ancestors are venerated during annual remembrance festivals.",
    "clues": [
      "Stone markers stood shaded by old pines throughout the _____.",
      "Stone markers stood shaded by old pines throughout the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "土",
      "icon": "🌍",
      "name": "Earth",
      "position": "whole",
      "breakdown": "土 (earth / ground) + 土 (soil / ground) + 也 (land / earth)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "earth / ground",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "土",
          "icon": "🌍",
          "name": "Earth",
          "meaning": "soil / ground",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "也",
          "icon": "🗺️",
          "name": "Extend",
          "meaning": "land / earth",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 295,
    "kanji": "遺言",
    "jp_reading": "yuigon",
    "zh_pinyin": "yíyán",
    "meaning_en": "last will and testament / final words",
    "relation": "true_friend",
    "fun_fact": "Literally bequeathed words; carries full legal status as a testamentary document and emotional resonance as dying wishes.",
    "clues": [
      "The envelope remained sealed until the reading of the _____.",
      "The envelope remained sealed until the reading of the _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "whole",
      "breakdown": "辶 (path / movement) + 言 (speech / words)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "path / movement",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "言",
          "icon": "💬",
          "name": "Speech",
          "meaning": "speech / words",
          "jaMeaning": "words / speech",
          "zhMeaning": "words / speak",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 296,
    "kanji": "遺産",
    "jp_reading": "isan",
    "zh_pinyin": "yíchǎn",
    "meaning_en": "inheritance / legacy / estate",
    "relation": "true_friend",
    "fun_fact": "Applied identically to financial property inherited from deceased family as well as UNESCO World Heritage sites (sekai isan).",
    "clues": [
      "Preservation committees work to protect cultural _____.",
      "Preservation committees work to protect cultural _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "辶",
      "icon": "🛤️",
      "name": "Path / Walk",
      "position": "whole",
      "breakdown": "辶 (path / movement) + 生 (life / birth)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "辶",
          "icon": "🛤️",
          "name": "Path / Walk",
          "meaning": "path / movement",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "生",
          "icon": "🌱",
          "name": "Life / Birth",
          "meaning": "life / birth",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 297,
    "kanji": "祖先",
    "jp_reading": "sosen",
    "zh_pinyin": "zǔxiān",
    "meaning_en": "ancestors / forebears",
    "relation": "true_friend",
    "fun_fact": "Deeply respected in East Asian filial piety, honoring preceding generations through seasonal offerings and prayers.",
    "clues": [
      "Old family scrolls recorded names of _____ going back centuries.",
      "Old family scrolls recorded names of _____ going back centuries."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "礻",
      "icon": "⛩️",
      "name": "Altar (示)",
      "position": "left",
      "breakdown": "礻 (altar / ritual) + 且 (ancestral tablet) + 儿 (person / legs)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "礻",
          "icon": "⛩️",
          "name": "Altar (示)",
          "meaning": "altar / ritual",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "且",
          "icon": "🪦",
          "name": "Tablet",
          "meaning": "ancestral tablet",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "儿",
          "icon": "🧒",
          "name": "Person / Legs",
          "meaning": "person / legs",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 298,
    "kanji": "子孫",
    "jp_reading": "shison",
    "zh_pinyin": "zǐsūn",
    "meaning_en": "descendants / posterity / offspring",
    "relation": "true_friend",
    "fun_fact": "Combining children (shi/zǐ) and grandchildren (son/sūn), representing unbroken familial lineage into the future.",
    "clues": [
      "He planted oak trees for his _____ to enjoy decades later.",
      "He planted oak trees for his _____ to enjoy decades later."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "子",
      "icon": "👶",
      "name": "Child",
      "position": "whole",
      "breakdown": "子 (child / offspring) + 子 (child / offspring) + 系 (descendant / lineage)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "系",
          "icon": "🧬",
          "name": "Lineage",
          "meaning": "descendant / lineage",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 299,
    "kanji": "親戚",
    "jp_reading": "shinseki",
    "zh_pinyin": "qīnqi",
    "meaning_en": "relatives / extended kinfolk",
    "relation": "true_friend",
    "fun_fact": "The universal social term across both cultures for aunts, uncles, cousins, and in-laws who gather during New Year holidays.",
    "clues": [
      "Extra chairs were pulled up when all the _____ arrived.",
      "Extra chairs were pulled up when all the _____ arrived."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亲",
      "icon": "👨‍👩‍👧",
      "name": "Kin / Close",
      "position": "left",
      "breakdown": "亲 (parent / close) + 見 (look after / kin) + 戌 (clan / kin) + 尗 (extended family)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亲",
          "icon": "👨‍👩‍👧",
          "name": "Kin / Close",
          "meaning": "parent / close",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "見",
          "icon": "👁️",
          "name": "See / Watch",
          "meaning": "look after / kin",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "戌",
          "icon": "🛡️",
          "name": "Guard / Kin",
          "meaning": "clan / kin",
          "position": "wrap-tl"
        },
        {
          "charIndex": 1,
          "glyph": "尗",
          "icon": "👪",
          "name": "Relative",
          "meaning": "extended family",
          "position": "inner-br"
        }
      ]
    }
  },
  {
    "id": 300,
    "kanji": "伯父",
    "jp_reading": "oji",
    "zh_pinyin": "bófù",
    "meaning_en": "uncle / parent's elder brother",
    "relation": "true_friend",
    "fun_fact": "Specifically designates the elder brother of one's father or mother according to classical Confucian kinship taxonomy.",
    "clues": [
      "We always looked forward to summer visits from my _____.",
      "We always looked forward to summer visits from my _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻",
      "icon": "🧍",
      "name": "Person",
      "position": "left",
      "breakdown": "亻 (person) + 白 (senior / eldest) + 父 (father / elder)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "白",
          "icon": "👴",
          "name": "Elder / Senior",
          "meaning": "senior / eldest",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "父",
          "icon": "👨",
          "name": "Father",
          "meaning": "father / elder",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 301,
    "kanji": "伯母",
    "jp_reading": "oba",
    "zh_pinyin": "bómǔ",
    "meaning_en": "aunt / parent's elder sister",
    "relation": "true_friend",
    "fun_fact": "The precise female counterpart to oji/bofu, designating one's parent's older sister in legal and family documentation.",
    "clues": [
      "Postcards from abroad arrived regularly from my _____.",
      "Postcards from abroad arrived regularly from my _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "亻",
      "icon": "🧍",
      "name": "Person",
      "position": "left",
      "breakdown": "亻 (person) + 白 (senior / eldest) + 父 (father / elder)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "亻",
          "icon": "🧍",
          "name": "Person",
          "meaning": "person",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "白",
          "icon": "👴",
          "name": "Elder / Senior",
          "meaning": "senior / eldest",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "父",
          "icon": "👨",
          "name": "Father",
          "meaning": "father / elder",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 302,
    "kanji": "叔父",
    "jp_reading": "oji",
    "zh_pinyin": "shūfù",
    "meaning_en": "uncle / parent's younger brother",
    "relation": "true_friend",
    "fun_fact": "Contrasts with bofu by specifically denoting the younger brother of one's mother or father.",
    "clues": [
      "My _____ taught me how to skip stones across the lake.",
      "My _____ taught me how to skip stones across the lake."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "尗",
      "icon": "🌱",
      "name": "Junior / Pulse",
      "position": "left",
      "breakdown": "尗 (younger) + 又 (younger uncle) + 父 (father / elder)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "尗",
          "icon": "🌱",
          "name": "Junior / Pulse",
          "meaning": "younger",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "又",
          "icon": "👨",
          "name": "Hand / Uncle",
          "meaning": "younger uncle",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "父",
          "icon": "👨",
          "name": "Father",
          "meaning": "father / elder",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 303,
    "kanji": "叔母",
    "jp_reading": "oba",
    "zh_pinyin": "shūmǔ",
    "meaning_en": "aunt / parent's younger sister",
    "relation": "true_friend",
    "fun_fact": "Distinguishes the younger sister of one's mother or father from elder aunts in traditional family tree records.",
    "clues": [
      "We stopped by my _____’s house on the way back from school.",
      "We stopped by my _____’s house on the way back from school."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "尗",
      "icon": "🌱",
      "name": "Junior / Pulse",
      "position": "left",
      "breakdown": "尗 (younger) + 又 (younger uncle) + 父 (father / elder)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "尗",
          "icon": "🌱",
          "name": "Junior / Pulse",
          "meaning": "younger",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "又",
          "icon": "👨",
          "name": "Hand / Uncle",
          "meaning": "younger uncle",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "父",
          "icon": "👨",
          "name": "Father",
          "meaning": "father / elder",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 304,
    "kanji": "従兄弟",
    "jp_reading": "itoko",
    "zh_pinyin": "cóngxiōngdì",
    "meaning_en": "male cousins",
    "relation": "true_friend",
    "fun_fact": "Combines filial collateral branch (cóng) with elder and younger brothers to specify male cousins.",
    "clues": [
      "All the _____ teamed up for a backyard match at the reunion.",
      "All the _____ teamed up for a backyard match at the reunion."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "彳",
      "icon": "🚶",
      "name": "Step",
      "position": "left",
      "breakdown": "彳 (walk / follow) + 疋 (follow / cousin) + 口 (mouth / speaking) + 儿 (person / legs) + 弓 (bow / lineage)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "彳",
          "icon": "🚶",
          "name": "Step",
          "meaning": "walk / follow",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "疋",
          "icon": "👣",
          "name": "Foot / Track",
          "meaning": "follow / cousin",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "口",
          "icon": "👄",
          "name": "Mouth",
          "meaning": "mouth / speaking",
          "position": "top"
        },
        {
          "charIndex": 1,
          "glyph": "儿",
          "icon": "🧒",
          "name": "Person / Legs",
          "meaning": "person / legs",
          "position": "bottom"
        },
        {
          "charIndex": 2,
          "glyph": "弓",
          "icon": "🏹",
          "name": "Bow",
          "meaning": "bow / lineage",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 305,
    "kanji": "従姉妹",
    "jp_reading": "itoko",
    "zh_pinyin": "cóngjiěmèi",
    "meaning_en": "female cousins",
    "relation": "true_friend",
    "fun_fact": "The parallel female compound used for daughters of one's aunts and uncles across both family systems.",
    "clues": [
      "The _____ stayed up late trading stories during the holiday.",
      "The _____ stayed up late trading stories during the holiday."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "彳",
      "icon": "🚶",
      "name": "Step",
      "position": "left",
      "breakdown": "彳 (walk / follow) + 疋 (follow / cousin) + 女 (woman / sister) + 市 (phonetic / elder) + 女 (woman / sister) + 未 (younger / not yet)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "彳",
          "icon": "🚶",
          "name": "Step",
          "meaning": "walk / follow",
          "position": "left"
        },
        {
          "charIndex": 0,
          "glyph": "疋",
          "icon": "👣",
          "name": "Foot / Track",
          "meaning": "follow / cousin",
          "position": "right"
        },
        {
          "charIndex": 1,
          "glyph": "女",
          "icon": "👩",
          "name": "Woman",
          "meaning": "woman / sister",
          "position": "left"
        },
        {
          "charIndex": 1,
          "glyph": "市",
          "icon": "🏙️",
          "name": "Market",
          "meaning": "phonetic / elder",
          "position": "right"
        },
        {
          "charIndex": 2,
          "glyph": "女",
          "icon": "👩",
          "name": "Woman",
          "meaning": "woman / sister",
          "position": "left"
        },
        {
          "charIndex": 2,
          "glyph": "未",
          "icon": "🌱",
          "name": "Not Yet",
          "meaning": "younger / not yet",
          "position": "right"
        }
      ]
    }
  },
  {
    "id": 306,
    "kanji": "義父",
    "jp_reading": "gifu",
    "zh_pinyin": "yìfù",
    "meaning_en": "father-in-law / adoptive father",
    "relation": "true_friend",
    "fun_fact": "Using the righteousness/duty character (gi/yì), indicating kinship established through legal marriage or adoption rather than blood.",
    "clues": [
      "He helped his _____ fix the garden fence after the wedding.",
      "He helped his _____ fix the garden fence after the wedding."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "羊",
      "icon": "⚖️",
      "name": "Righteous / Duty",
      "position": "top",
      "breakdown": "羊 (duty / bond) + 我 (righteous / bond) + 父 (father / elder)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "羊",
          "icon": "⚖️",
          "name": "Righteous / Duty",
          "meaning": "duty / bond",
          "jaMeaning": "in-law / adoptive",
          "zhMeaning": "adoptive / sworn",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "我",
          "icon": "🤝",
          "name": "Self / Pledge",
          "meaning": "righteous / bond",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "父",
          "icon": "👨",
          "name": "Father",
          "meaning": "father / elder",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 307,
    "kanji": "義母",
    "jp_reading": "gibo",
    "zh_pinyin": "yìmǔ",
    "meaning_en": "mother-in-law / adoptive mother",
    "relation": "true_friend",
    "fun_fact": "The maternal parallel for legally recognized mothers through matrimony or official adoption procedures.",
    "clues": [
      "She exchanged handwritten recipes with her _____.",
      "She exchanged handwritten recipes with her _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "羊",
      "icon": "⚖️",
      "name": "Righteous / Duty",
      "position": "top",
      "breakdown": "羊 (duty / bond) + 我 (righteous / bond) + 父 (father / elder)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "羊",
          "icon": "⚖️",
          "name": "Righteous / Duty",
          "meaning": "duty / bond",
          "jaMeaning": "in-law / adoptive",
          "zhMeaning": "adoptive / sworn",
          "position": "top"
        },
        {
          "charIndex": 0,
          "glyph": "我",
          "icon": "🤝",
          "name": "Self / Pledge",
          "meaning": "righteous / bond",
          "position": "bottom"
        },
        {
          "charIndex": 1,
          "glyph": "父",
          "icon": "👨",
          "name": "Father",
          "meaning": "father / elder",
          "position": "whole"
        }
      ]
    }
  },
  {
    "id": 308,
    "kanji": "養子",
    "jp_reading": "yōshi",
    "zh_pinyin": "yǎngxǐ",
    "meaning_en": "adopted child / foster son",
    "relation": "true_friend",
    "fun_fact": "Practiced widely in Japanese merchant families (muko-yoshi) and Chinese lineages to preserve house names and businesses.",
    "clues": [
      "Official papers finalized the welcome for their _____.",
      "Official papers finalized the welcome for their _____."
    ],
    "radical": {
      "charIndex": 0,
      "glyph": "飠/食",
      "icon": "🍜",
      "name": "Food",
      "position": "whole",
      "breakdown": "飠/食 (food / meal) + 子 (child / offspring)",
      "parts": [
        {
          "charIndex": 0,
          "glyph": "飠/食",
          "icon": "🍜",
          "name": "Food",
          "meaning": "food / meal",
          "jaMeaning": "food / meal",
          "zhMeaning": "food / flatbread",
          "position": "whole"
        },
        {
          "charIndex": 1,
          "glyph": "子",
          "icon": "👶",
          "name": "Child",
          "meaning": "child / offspring",
          "position": "whole"
        }
      ]
    }
  }
];
