export const categories = ["Фора", "Дијалект", "Класика", "Црн хумор", "18+"] as const

export type Joke = {
  slug: string
  title: string
  category: (typeof categories)[number]
  lines: readonly string[]
  warning?: "Црн хумор" | "18+"
}

export const jokes: readonly Joke[] = [
  { slug: "mars", title: "Журка на Марс", category: "Фора", lines: ["Зошто нема журки на Марс?", "Пошо нема атмосфера."] },
  { slug: "ohridski-bog", title: "Охридски бог", category: "Дијалект", lines: ["Како се вика охридскиот врхивен бог?", "Амтотие."] },
  { slug: "batman-robin", title: "Бетмен и Робин", category: "Класика", lines: ["Што му рекол Бетмен на Робин пред да влезат у кола?", "Влагај у кола, брат."] },
  { slug: "pelisterka", title: "Битолчанка во Кисела Вода", category: "Дијалект", lines: ["Битолчанка што живее во Кисела Вода?", "Пелистерка."] },
  { slug: "polzhav", title: "Брза храна", category: "Фора", lines: ["Зошто Французин јаде полжав?", "Пошо не сака брза храна."] },
  { slug: "biblioteka", title: "Во библиотека", category: "Класика", lines: ["Влегува полицаец во библиотека и библиотекарката му вика:", "– Почна да врне, а?"] },
  { slug: "ezh", title: "Игла плус", category: "Фора", lines: ["Разлика меѓу машки и женски еж?", "Машки еж има игла плус."] },
  { slug: "dedo-mraz", title: "Дедо Мраз", category: "Фора", lines: ["Зошто во Кина не веруваат во Дедо Мраз?", "Пошо они ги прават играчките."] },
  { slug: "kokoshka", title: "Кокошката", category: "Фора", lines: ["Зошто кокошката нема цициња?", "Пошо машкото нема раце."] },
  { slug: "koncert", title: "Концерт", category: "Црн хумор", warning: "Црн хумор", lines: ["Мирко Попов одржал концерт за деца без родители.", "Дошле родителите, си ги собрале децата."] },
  { slug: "dami", title: "Дами", category: "Фора", warning: "18+", lines: ["— Ќе идам утре со едни дами.", "— Кои дами?", "— Да ми го пушиш."] },
  { slug: "potpis", title: "Потпис", category: "Фора", lines: ["Потпис, дата, пијам вода.", "Кажувај го брзо."] },
  { slug: "koga", title: "Кога?", category: "Фора", lines: ["— Кога?", "— Што кога?", "— Кога те прашав?"] },
]
