# Кажи виц — Style, UI, and design

## Brand and language

- The working name is **Кажи виц**, displayed in Cyrillic. Exact casing and domain availability remain open. The domain should use **.mk**. **Да пукнеш**, **Ќе се скинеш**, **Ај уште еден**, **Виц на ден**, and **Виц у ракав** were explored as alternatives.
- Start with a lettering-based logo. The owner will decide whether to add a small mark.
- Write the interface in Macedonian Cyrillic. Emojis and English internet language such as **cringe**, **based**, and **lmao** are welcome where they sound natural. The voice is informal, Gen Z, and can use slang or swearing in buttons and messages. Preserve dialect in the jokes.
- Use a modern dark interface with the feel of a colorful card game. Use saturated accents selectively on cards, pills, emojis, and icons. The owner will provide design references and skills after the technology discussion. Palette, typography, and detailed layouts are open.

## Card and reveal

- Put the face-down daily card front and center with a direct flip action. Category color is an optional cue. Do not expose tier on the face-down card. Make the card operable by keyboard and provide a readable label for any information conveyed by color.
- Keep the flip quick, offer a skip, and provide a reduced-motion version. Show the full joke on reveal. Show dark or NSFW labels after the flip. A repeat count can appear as a restrained **×2** badge.
- Put optional stars and reactions below the joke. Follow with the confirmed submission invitation **„Знаеш појак? Кажи го.“** Use an in-page invitation and open the form when someone chooses it.
- Start with a silent reveal. On a few jokes that depend on delivery, try an optional **„Слушни го“** recording. A short original laugh can follow the spoken punchline. For a silent reader, an enabled sound can play on a deliberate **😂** tap. Reading speed cannot reliably trigger the laugh. Recording coverage and laugh clips are experiments.

## Copy to try

| Surface | Copy or direction |
| --- | --- |
| Daily flip | **„Преврти ме“** is a working option. **„Смеј се“**, **„Скини ме“**, and **„Дознај виц“** were also discussed. |
| Archive tab | **„Штек“** is the working label. |
| Share preview | **„Ти пратија виц. Ај отвори го.“** is a proposed teaser. Keep the joke and punchline out of the preview. |
| Submit invitation | **„Знаеш појак? Кажи го.“** is confirmed. |
| Variant invitation | **„Кажи ја твојата верзија“** is a possible addition for relevant dialect jokes. |

## First implementation

- Product Lab AI inspired the fine dividing lines, split layout, and pill navigation. GSAP inspired the deep dark surfaces, vivid lime controls, and the eased flip. The playing-card artwork and lettering are original to Кажи виц.
- Use a 4-point scale for spacing, typography, and standard component sizes. Thin rules and optical adjustments can sit outside the scale. Use Onest for display text and Manrope for interface text with Cyrillic support.
- The reveal uses a short GSAP flip and respects reduced-motion preferences.
