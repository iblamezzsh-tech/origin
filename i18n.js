// Site copy in Russian, English and Uzbek. Keys match the data-i18n
// attributes in index.html. Uzbek uses U+02BB (ʻ) in oʻ and gʻ and
// U+02BC (ʼ) for the tutuq belgisi.
window.ORIGIN_I18N = {
  en: {
    title: "Origin · A closed group of people who build things",
    description: "Origin is a closed group of people who build things.",
    language: "Language",
    tagline: "A closed group of people who build things.",

    principles: "Principles",
    principle1: "We stay small on purpose.",
    principle2: "Doing counts more than talking.",
    principle3: "We know each other for years.",
    principle4: "Ideas get made.",

    who: "Who fits here.",
    curiosity: "Curiosity",
    curiosityText: "You keep looking into a question when nobody asked you to.",
    independence: "Your own view",
    independenceText: "You reach your own conclusions and can explain them.",
    execution: "Getting things done",
    executionText: "What you plan ends up existing.",
    integrity: "Honesty",
    integrityText: "You keep your word when it costs you something.",
    humility: "Knowing your limits",
    humilityText: "You know what you don't understand. When you're wrong, you change your mind.",
    criteria:
      "Degrees, university rankings, certificates and money play no part in who we take.",

    how: "How it works.",
    conversations: "Conversations.",
    conversationsText:
      "A few of us meet in private and talk about what each person is working through. We expect honesty. What's said here stays here.",
    projects: "Projects.",
    projectsText:
      "When our interests overlap, we build together. We judge a project by what exists at the end.",
    development: "Learning from each other.",
    developmentText:
      "People who know your work give you direct feedback, share what they know and help. These ties should last longer than any one project.",

    application: "Apply.",
    note: "Write simply. Specific examples count for more than claims.",
    identity: "Name and age",
    name: "Name",
    age: "Age",
    current: "What are you building, learning or seriously thinking about right now?",
    followThrough: "Tell us about something you started and finished.",
    disagreement: "What do most people around you believe that you disagree with?",
    collaboration: "What would you want to work on with a few strong people?",
    other: "Anything else (optional)",

    submit: "Send application",
    submitting: "Sending",
    required: "Required.",
    invalidAge: "Enter a valid age.",
    answerRequired: "An answer is required.",
    attention: (n) => (n === 1 ? "One answer needs attention." : `${n} answers need attention.`),
    sendFailed: "Your application was not sent. Your answers are still here. Try again.",
    received: "We have your application.",
    receivedText: "We'll read all of it.",

    footer: "Origin · Uzbekistan",
  },

  ru: {
    title: "Origin · Закрытый круг людей, которые что-то создают",
    description: "Origin — закрытый круг людей, которые что-то создают.",
    language: "Язык",
    tagline: "Закрытый круг людей, которые что-то создают.",

    principles: "Принципы",
    principle1: "Нас мало, и мы так решили.",
    principle2: "Делать важнее, чем говорить.",
    principle3: "Мы общаемся годами.",
    principle4: "Идеи доходят до дела.",

    who: "Кому здесь место.",
    curiosity: "Любопытство",
    curiosityText: "Вы разбираетесь в вопросе дальше, даже если вас об этом не просили.",
    independence: "Своё мнение",
    independenceText: "Вы сами приходите к выводам и можете их объяснить.",
    execution: "Умение делать",
    executionText: "То, что вы задумали, в итоге появляется.",
    integrity: "Честность",
    integrityText: "Вы держите слово, даже когда вам это невыгодно.",
    humility: "Понимание своих границ",
    humilityText: "Вы знаете, чего не понимаете. Если ошиблись, меняете мнение.",
    criteria:
      "Дипломы, рейтинги вузов, сертификаты и деньги при отборе ничего не значат.",

    how: "Как это устроено.",
    conversations: "Разговоры.",
    conversationsText:
      "Мы собираемся узким кругом и обсуждаем, над чем каждый сейчас думает. Ждём честности. Сказанное здесь остаётся здесь.",
    projects: "Проекты.",
    projectsText:
      "Когда интересы совпадают, мы делаем что-то вместе. Проект оцениваем по тому, что получилось в конце.",
    development: "Учимся друг у друга.",
    developmentText:
      "Люди, которые знают вашу работу, прямо говорят, что думают, делятся знаниями и помогают. Эти связи должны длиться дольше любого проекта.",

    application: "Заявка.",
    note: "Пишите просто. Конкретные примеры значат больше, чем общие слова.",
    identity: "Имя и возраст",
    name: "Имя",
    age: "Возраст",
    current: "Что вы сейчас делаете, изучаете или всерьёз обдумываете?",
    followThrough: "Расскажите о деле, которое вы начали и довели до конца.",
    disagreement: "Во что верит большинство людей вокруг вас, а вы с этим не согласны?",
    collaboration: "Над чем вы хотели бы поработать с несколькими сильными людьми?",
    other: "Что-то ещё (необязательно)",

    submit: "Отправить заявку",
    submitting: "Отправляем",
    required: "Заполните поле.",
    invalidAge: "Проверьте возраст.",
    answerRequired: "Нужен ответ.",
    attention: (n) => {
      if (n === 1) return "Один ответ требует внимания.";
      const form = new Intl.PluralRules("ru").select(n);
      if (form === "one") return `${n} ответ требует внимания.`;
      if (form === "few") return `${n} ответа требуют внимания.`;
      return `${n} ответов требуют внимания.`;
    },
    sendFailed: "Заявка не отправлена. Ваши ответы остались на месте. Попробуйте ещё раз.",
    received: "Заявка у нас.",
    receivedText: "Мы прочитаем её целиком.",

    footer: "Origin · Узбекистан",
  },

  uz: {
    title: "Origin · Biror narsa yaratayotgan odamlarning yopiq davrasi",
    description: "Origin — biror narsa yaratayotgan odamlarning yopiq davrasi.",
    language: "Til",
    tagline: "Biror narsa yaratayotgan odamlarning yopiq davrasi.",

    principles: "Tamoyillar",
    principle1: "Ataylab kamchilikmiz.",
    principle2: "Gapdan koʻra ish muhim.",
    principle3: "Bir-birimizni yillab bilamiz.",
    principle4: "Gʻoyalar ishga aylanadi.",

    who: "Bu yerga kim toʻgʻri keladi.",
    curiosity: "Qiziquvchanlik",
    curiosityText: "Hech kim soʻramasa ham, savolni chuqurroq oʻrganasiz.",
    independence: "Oʻz fikringiz",
    independenceText: "Xulosani oʻzingiz chiqarasiz va uni tushuntirib bera olasiz.",
    execution: "Ishni bitirish",
    executionText: "Rejalashtirgan narsangiz oxir-oqibat paydo boʻladi.",
    integrity: "Halollik",
    integrityText: "Oʻzingizga zarar boʻlsa ham, soʻzingizda turasiz.",
    humility: "Chegarangizni bilish",
    humilityText: "Nimani tushunmasligingizni bilasiz. Adashgan boʻlsangiz, fikringizni oʻzgartirasiz.",
    criteria:
      "Kimni olishimizga diplom, universitet reytingi, sertifikat va pul taʼsir qilmaydi.",

    how: "Qanday ishlaymiz.",
    conversations: "Suhbatlar.",
    conversationsText:
      "Bir necha kishi alohida yigʻilib, har kim hozir nima ustida bosh qotirayotganini gaplashamiz. Ochiq gapirishni kutamiz. Bu yerda aytilgan gap shu yerda qoladi.",
    projects: "Loyihalar.",
    projectsText:
      "Qiziqishlarimiz bir joydan chiqsa, birga ishlaymiz. Loyihani oxirida nima chiqqaniga qarab baholaymiz.",
    development: "Bir-birimizdan oʻrganamiz.",
    developmentText:
      "Ishingizni biladigan odamlar fikrini toʻgʻri aytadi, bilganini boʻlishadi va yordam beradi. Bu aloqalar har qanday loyihadan uzoqroq davom etishi kerak.",

    application: "Ariza.",
    note: "Oddiy yozing. Aniq misollar quruq gapdan koʻra muhimroq.",
    identity: "Ism va yosh",
    name: "Ism",
    age: "Yosh",
    current: "Hozir nima qilyapsiz, nimani oʻrganyapsiz yoki nima haqida jiddiy oʻylayapsiz?",
    followThrough: "Oʻzingiz boshlab, oxiriga yetkazgan bir ish haqida yozing.",
    disagreement: "Atrofingizdagi koʻpchilik ishonadigan, lekin siz qoʻshilmaydigan fikr qaysi?",
    collaboration: "Bir nechta kuchli odam bilan nima ustida ishlashni xohlardingiz?",
    other: "Yana biror gap (ixtiyoriy)",

    submit: "Arizani yuborish",
    submitting: "Yuborilmoqda",
    required: "Toʻldirish shart.",
    invalidAge: "Yoshni tekshiring.",
    answerRequired: "Javob yozish shart.",
    attention: (n) => (n === 1 ? "Bitta javobni tekshiring." : `${n} ta javobni tekshiring.`),
    sendFailed: "Arizangiz yuborilmadi. Javoblaringiz joyida turibdi. Qayta urinib koʻring.",
    received: "Arizangiz bizga yetib keldi.",
    receivedText: "Uni toʻliq oʻqib chiqamiz.",

    footer: "Origin · Oʻzbekiston",
  },
};
