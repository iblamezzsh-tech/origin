// Site configuration. Scene copy, spacing, and MEMBER_COUNT live here.
window.ORIGIN_CONFIG = {
  formEndpoint: "https://hook.eu1.make.com/im3y8ubjhy47ps6cb4ydhlb2n84ypqsb",
  formFormat: "json",

  // Occupied seats in the O. Exactly this many arcs are drawn full white.
  MEMBER_COUNT: 1,
  SEAT_COUNT: 10,

  spacing: {
    header: 64,
    gutter: "clamp(20px, 5vw, 72px)",
    sceneLength: 2.4,
    textBand: 0.4,
  },

  scenes: [
    {
      id: "nega",
      kicker: "Nega?",
      lines: ["Hamma bir xil yo'ldan ketyapti.", "Sen-chi?"],
    },
    {
      id: "nima",
      kicker: "Origin nima?",
      lines: ["Origin: birga bitta haqiqiy mahsulot quradigan yopiq jamoa."],
    },
    {
      id: "kimlar",
      kicker: "Kimlar uchun?",
      lines: ["Nimadir qurayotgan yoki qurmoqchi bo'lganlar uchun. Ko'pi bilan 10 kishi."],
    },
    {
      id: "qanday",
      kicker: "Qanday ishlaymiz?",
      lines: ["G'oya tanlaymiz.", "Kerakligini tekshiramiz.", "Quramiz."],
    },
    {
      id: "keyin",
      kicker: "Keyin nima?",
      lines: ["Venture dasturlar va investorlarga chiqamiz.", "Maqsad: Origin kompaniyasi."],
    },
    {
      id: "kerak",
      kicker: "Kim kerak?",
      lines: ["Diplom emas. Fikrlashing va qila olishing muhim."],
    },
    {
      id: "ariza",
      kicker: "Ariza",
      lines: ["Jamoaga nima olib kelasan?"],
    },
    {
      id: "yakun",
      kicker: "Yakun",
      lines: ["Arizang yetib keldi. Mos kelsa, suhbatga chaqiramiz."],
    },
  ],
};
