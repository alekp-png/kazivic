export const categories = [
  "Фора",
  "Дијалект",
  "Класика",
  "Црн хумор",
  "18+",
] as const

export type Joke = {
  slug: string
  category: (typeof categories)[number]
  lines: readonly string[]
  warning?: "Црн хумор" | "18+"
  collectible?: { title: string; artwork: string }
}

export const developmentJoke: Joke = {
  slug: "recycle-bin-test",
  category: "Дијалект",
  lines: [
    "Баки, што праи циган кога пали компјутер?",
    "- Буричка у Recycle Bin.",
  ],
}

export const marathonJoke: Joke = {
  slug: "marathon",
  category: "Фора",
  lines: ["Што праи дебела женска на маратон?", "- Ги јаде на старт!"],
  collectible: {
    title: "Дебела Жена\nна Маратон",
    artwork: "/marathon-card.webp",
  },
}

export const jokes: readonly Joke[] = [
  marathonJoke,
  {
    slug: "mars",
    category: "Фора",
    lines: ["Зошто нема журки на Марс?", "Пошо нема атмосфера."],
  },
  {
    slug: "ohridski-bog",
    category: "Дијалект",
    lines: ["Како се вика охридскиот врхивен бог?", "Амтотие."],
  },
  {
    slug: "batman-robin",
    category: "Класика",
    lines: [
      "Што му рекол Бетмен на Робин пред да влезат у кола?",
      "Влагај у кола, брат.",
    ],
  },
  {
    slug: "pelisterka",
    category: "Дијалект",
    lines: ["Битолчанка што живее во Кисела Вода?", "Пелистерка."],
  },
  {
    slug: "polzhav",
    category: "Фора",
    lines: ["Зошто Французин јаде полжав?", "Пошо не сака брза храна."],
  },
  {
    slug: "biblioteka",
    category: "Класика",
    lines: [
      "Влегува полицаец во библиотека и библиотекарката му вика:",
      "– Почна да врне, а?",
    ],
  },
  {
    slug: "ezh",
    category: "Фора",
    lines: ["Разлика меѓу машки и женски еж?", "Машки еж има игла плус."],
  },
  {
    slug: "dedo-mraz",
    category: "Фора",
    lines: [
      "Зошто во Кина не веруваат во Дедо Мраз?",
      "Пошо они ги прават играчките.",
    ],
  },
  {
    slug: "kokoshka",
    category: "Фора",
    lines: ["Зошто кокошката нема цициња?", "Пошо машкото нема раце."],
  },
  {
    slug: "koncert",
    category: "Црн хумор",
    warning: "Црн хумор",
    lines: [
      "Мирко Попов одржал концерт за деца без родители.",
      "Дошле родителите, си ги собрале децата.",
    ],
  },
  {
    slug: "dami",
    category: "Фора",
    warning: "18+",
    lines: ["— Ќе идам утре со едни дами.", "— Кои дами?", "— Да ми го пушиш."],
  },
  {
    slug: "potpis",
    category: "Фора",
    lines: ["Потпис, дата, пијам вода.", "Кажувај го брзо."],
  },
  {
    slug: "koga",
    category: "Фора",
    lines: ["— Кога?", "— Што кога?", "— Кога те прашав?"],
  },
]
